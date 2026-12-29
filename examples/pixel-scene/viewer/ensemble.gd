extends SceneTree
# Deterministic integration rehearsal. All paths below the plan are relative to it.
const Actor = preload("res://actor.gd")
var stage = preload("res://stack.gd").new()
var camera = Camera3D.new()
var actors = {}
var slots = {}
var cues = []
var seen = {}
var yaw

func _initialize():
    create_timer(60).timeout.connect(func(): quit(1))
    run.call_deferred()

func setup_slot(actor, spec, folder):
    var layer = Sprite3D.new()
    actor.add_child(layer)
    layer.hframes = actor.hframes
    layer.vframes = actor.vframes
    layer.offset = actor.offset
    layer.texture_filter = actor.texture_filter
    layer.pixel_size = actor.pixel_size
    layer.render_priority = 2
    var grips = load(folder.path_join(spec.grips)).data
    var textures = {}
    var cell = Vector2i(actor.texture.get_size()) / Vector2i(actor.hframes, actor.vframes)
    for key in spec.items:
        var tex = load(folder.path_join(spec.items[key]))
        if not tex or tex.get_size() != actor.texture.get_size(): return false
        textures[key] = tex
        var image = tex.get_image()
        if image.is_compressed(): image.decompress()
        for clip in actor.clips:
            for row in clip.frames:
                for d in actor.hframes:
                    var index = int(row)*actor.hframes+d
                    if index >= grips.size() or grips[index].get("hand") != spec.hand:
                        push_error("Missing or wrong grip %s/%d/%d" % [key,row,d])
                        return false
                    var rect = Rect2i(Vector2i(d,int(row))*cell, cell)
                    var box = image.get_region(rect).get_used_rect()
                    if not box.has_area() or box.position.x == 0 or box.position.y == 0 or box.end.x == cell.x or box.end.y == cell.y:
                        push_error("Empty or edge-touching slot %s/%d/%d" % [key,row,d])
                        return false
    if spec.changes.size() < 3 or spec.changes[0][0] != 0: return false
    var last = -1
    for change in spec.changes:
        if change[0] <= last or not textures.has(change[1]): return false
        last = change[0]
    slots[actor] = {"layer":layer,"textures":textures,"changes":spec.changes,"history":[]}
    return true

func setup(plan, folder):
    root.add_child(stage)
    root.add_child(camera)
    var world = folder.path_join(plan.world).simplify_path()
    if not stage.build(load(world).data, world.get_base_dir()): return false
    var c = plan.camera
    var focus = Vector3(c.focus[0], c.focus[1], c.focus[2])
    yaw = deg_to_rad(c.yaw)
    var pitch = deg_to_rad(c.pitch)
    camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    camera.size = c.size
    camera.look_at_from_position(focus + 50*Vector3(sin(yaw)*cos(pitch), sin(pitch), cos(yaw)*cos(pitch)), focus)
    for id in plan.actors:
        var spec = plan.actors[id]
        var path = folder.path_join(spec.scene).simplify_path()
        var actor = Actor.new()
        root.add_child(actor)
        actors[id] = actor
        var data = load(path).data
        if path.get_base_dir().path_join(data.world).simplify_path() != world: return false
        if not actor.configure(data.actor, path.get_base_dir()): return false
        actor.global_basis = camera.global_basis
        actor.position = Vector3(spec.foot[0],spec.foot[1],spec.foot[2])
        actor.heading = deg_to_rad(spec.heading)
        if spec.has("slot") and not setup_slot(actor, spec.slot, folder): return false
        if spec.actions.is_empty() or spec.actions[0][0] != 0: return false
        var last = -1
        var latest_start = -1
        for action in spec.actions:
            if action.size()!=3 or action[0]<=latest_start or not plan.actors.has(action[2]): return false
            var index = actor.clips.map(func(m): return m.name).find(action[1])
            if index < 0 or action[0] <= last or action[0] >= plan.duration: return false
            last = action[0]
            action.append(index)
            for entry in actor.effects:
                if entry[0] != actor.clips[index]: continue
                var fx = entry[1]
                if fx.loop or fx.start < 0 or fx.start >= entry[0].duration: return false
                latest_start = maxf(latest_start, action[0]+fx.start)
                var sprite = entry[2].duplicate()
                root.add_child(sprite)
                sprite.global_basis = camera.global_basis
                sprite.flip_h = Actor.sector(actor.heading-yaw)>4 and fx.get("mirror",true)
                var dx = fx.cell[0]*0.5 - fx.pivot[0]
                sprite.offset = Vector2(-dx if sprite.flip_h else dx, fx.pivot[1]-fx.cell[1]*0.5)
                cues.append([action[0]+fx.start, action[2], fx, sprite])
        for entry in actor.effects: entry[2].visible = false
        actor.effects.clear()
    return actors.size() >= 2 and plan.fps > 0 and plan.duration > 0

func sample(plan, time):
    for id in actors:
        var actor = actors[id]
        for action in plan.actors[id].actions:
            if action[0] > time: break
            actor.clip = action[3]
            actor.elapsed = time-action[0]
        actor.sample_pose(yaw)
        if not slots.has(actor): continue
        var slot = slots[actor]
        var item
        for change in slot.changes:
            if change[0] > time: break
            item = change[1]
        if slot.layer.texture != slot.textures[item]:
            slot.layer.texture = slot.textures[item]
            slot.history.append(item)
        slot.layer.frame = actor.frame
    for i in cues.size():
        var cue = cues[i]
        var tick = floori((time-cue[0])*cue[2].fps+0.00001)
        var sprite = cue[3]
        sprite.visible = tick>=0 and tick<cue[2].frames
        if sprite.visible:
            sprite.position = actors[cue[1]].position
            sprite.frame = tick
            seen[i] = true

func run():
    var args = OS.get_cmdline_user_args()
    if args.size()!=2 or args[0] not in ["check","capture"]:
        push_error("Expected check|capture res://path/to/plan.json")
        quit(1)
        return
    var plan = load(args[1]).data
    if not setup(plan, args[1].get_base_dir()):
        push_error("Invalid ensemble plan or assets")
        quit(1)
        return
    var out = ProjectSettings.globalize_path("res://../local-shots/ensemble/")
    var count = ceili(plan.fps*plan.duration)
    var shots = {}
    if args[0]=="capture":
        for index in plan.shots:
            if index != int(index) or index < 0 or index >= count:
                push_error("Capture index out of range")
                quit(1)
                return
            shots[int(index)] = true
        if shots.is_empty() or DirAccess.make_dir_recursive_absolute(out) != OK:
            quit(1)
            return
    for i in count:
        sample(plan, i/float(plan.fps))
        if shots.has(i):
            await RenderingServer.frame_post_draw
            if root.get_texture().get_image().save_png(out+"%04d.png"%i) != OK:
                quit(1)
                return
    for slot in slots.values():
        var history = slot.history
        if history.size()!=slot.changes.size() or history[0]!=history[-1] or history[0]==history[1]:
            push_error("Expected an observed A -> B -> A cycle")
            quit(1)
            return
        print("Equipment: ",history)
    for i in cues.size():
        if not seen.has(i) or cues[i][0]+cues[i][2].frames/cues[i][2].fps > plan.duration+0.00001:
            push_error("Unobserved or truncated effect: "+cues[i][2].id)
            quit(1)
            return
    print("PASS actors=",actors.size()," ticks=",count," slots=",slots.size()," one-shots=",seen.size())
    quit(0)
