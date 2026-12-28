extends Node3D

var stage = preload("res://stack.gd").new()
var actor = preload("res://actor.gd").new()
var camera = Camera3D.new()
var focus
var yaw
var pitch
var zoom
var expanded = false
var gap = 0.0
var paused = false
var batch = false
var orbit = false
var close_up = false

func _ready():
    # A failed resource load or script error must not silently pass a batch check.
    var args = OS.get_cmdline_user_args()
    var path = args[1] if args.size() > 1 else "res://sample/scene.json"
    batch = not args.is_empty() and args[0] in ["check", "capture"]
    if batch: get_tree().create_timer(20.0).timeout.connect(func(): get_tree().quit(1))
    var config = load(path).data
    var folder = path.get_base_dir()
    var world_path = folder.path_join(config.world).simplify_path()
    add_child(stage)
    add_child(actor)
    add_child(camera)
    if not stage.build(load(world_path).data, world_path.get_base_dir()) or not actor.configure(config.actor, folder):
        push_error("Invalid sprite stack or actor")
        get_tree().quit(1)
        return
    RenderingServer.set_default_clear_color(Color(config.background))
    var c = config.camera
    focus = Vector3(c.focus[0], c.focus[1], c.focus[2])
    yaw = deg_to_rad(c.yaw)
    pitch = deg_to_rad(c.pitch)
    zoom = c.size
    camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    update_view(0.0)
    if batch:
        if args[0] == "check": verify()
        else: capture.call_deferred(args)

func update_view(dt):
    var step = stage.group_size / stage.levels_per_unit
    gap = move_toward(gap, step if expanded else 0.0, dt * step)
    stage.separate(gap)
    var height = actor.vframes
    var center = actor.foot + Vector3.UP * actor.pixel_size * actor.texture.get_height() / height * 0.4 if close_up else focus
    var extra = stage.max_group * gap
    camera.size = (actor.pixel_size * actor.texture.get_height() / height * 1.8 if close_up else zoom) + extra
    center.y += extra * 0.45
    var view = Vector3(sin(yaw)*cos(pitch), sin(pitch), cos(yaw)*cos(pitch))
    camera.look_at_from_position(center + view * 50, center)
    actor.global_basis = camera.global_basis
    actor.position = actor.foot + Vector3.UP * floor(actor.foot.y / step) * gap
    actor.sample_pose(yaw)

func _process(dt):
    if batch: return
    if not paused: actor.elapsed += dt
    if orbit: yaw -= dt
    update_view(dt)

func _input(e):
    if batch: return
    if e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_LEFT:
        orbit = false
        yaw -= e.relative.x * 0.008
        pitch = clampf(pitch + e.relative.y * 0.006, 0.29, 1.35)
    if e is InputEventMouseButton and e.pressed:
        if e.button_index == MOUSE_BUTTON_WHEEL_UP: zoom = maxf(1, zoom / 1.1)
        if e.button_index == MOUSE_BUTTON_WHEEL_DOWN: zoom = minf(80, zoom * 1.1)
    if e is InputEventKey and e.pressed and not e.echo:
        match e.keycode:
            KEY_V: expanded = not expanded
            KEY_T: orbit = not orbit
            KEY_F: close_up = not close_up
            KEY_SPACE: paused = not paused
            KEY_TAB: actor.play((actor.clip + 1) % actor.clips.size())
            KEY_R: actor.play(actor.clip)
            KEY_LEFT: actor.heading -= PI / 4
            KEY_RIGHT: actor.heading += PI / 4

func verify():
    for i in actor.clips.size():
        actor.play(i)
        var motion = actor.clips[i]
        var start = 0.0
        for k in motion.frames.size():
            var length = motion.duration / motion.frames.size()
            if motion.has("durations_ms"): length = motion.durations_ms[k] / 1000.0
            actor.elapsed = start + length * 0.5
            start += length
            for d in 8:
                for delta in [-22.49, 0.0, 22.49, 22.51]:
                    actor.sample_pose(actor.heading - deg_to_rad(d*45.0 + delta))
                    var expected = (d + int(delta > 22.5)) % 8
                    if actor.frame != int(motion.frames[k]) * 8 + expected:
                        get_tree().quit(1)
                        return
        actor.elapsed = motion.duration
        actor.sample_pose(actor.heading)
        if actor.frame != int(motion.frames[0 if motion.loop else -1]) * 8:
            get_tree().quit(1)
            return
    print("PASS stacks=", stage.materials.size(), " clips=", actor.clips.size(), " directions=8 effects=", actor.effects.size())
    get_tree().quit()

func capture(args):
    if args.size() >= 4:
        var index = actor.clips.map(func(c): return c.name).find(args[2])
        if index < 0 or not args[3].is_valid_float():
            get_tree().quit(1)
            return
        actor.play(index)
        actor.elapsed = float(args[3])
    var folder = ProjectSettings.globalize_path("res://../local-shots/")
    DirAccess.make_dir_recursive_absolute(folder)
    for i in 10:
        expanded = i == 1
        close_up = i >= 2
        if close_up: actor.heading = yaw + (i-2)*PI/4
        update_view(2.0)
        await RenderingServer.frame_post_draw
        if get_viewport().get_texture().get_image().save_png(folder+"view%d.png"%i) != OK:
            get_tree().quit(1)
            return
    get_tree().quit()
