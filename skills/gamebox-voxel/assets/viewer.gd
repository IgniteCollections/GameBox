extends Node3D

var slices = preload("res://slices.gd").new()
var camera = Camera3D.new()
var center: Vector3
var extent: float
var yaw = 0.55
var pitch = 0.4
var elapsed = 0.0
var expanded = false
var player: AnimationPlayer
var clip = 0

func _ready():
    var model = load("res://Model.glb").instantiate()
    add_child(model)
    slices.mount(model)
    var bounds: AABB
    for mesh in slices.originals:
        var box = mesh.global_transform * mesh.get_aabb()
        bounds = bounds.merge(box) if bounds.has_volume() else box
    center = bounds.get_center()
    extent = bounds.size.length()
    camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    camera.far = maxf(100.0, extent * 8.0)
    add_child(camera)
    var light = DirectionalLight3D.new()
    light.rotation_degrees = Vector3(-45, 30, 0)
    add_child(light)
    player = model.find_child("AnimationPlayer", true, false)
    if player and not player.get_animation_list().is_empty():
        player.animation_finished.connect(func(_name): play_clip())
        play_clip()
    if "check" in OS.get_cmdline_user_args():
        var ok = slices.occupied > 0 and slices.count >= slices.levels and extent > 0
        slices.show_stack(false)
        slices.show_stack(true)
        slices.update(0.0)
        get_tree().quit(0 if ok else 1)

func play_clip():
    var names = player.get_animation_list()
    player.play(names[clip % names.size()])

func _input(event):
    if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
        yaw -= event.relative.x * 0.01
        pitch = clampf(pitch + event.relative.y * 0.01, -1.5, 1.5)
    if event is InputEventKey and event.pressed:
        match event.keycode:
            KEY_BRACKETLEFT: slices.cut = maxi(0, slices.cut - 1)
            KEY_BRACKETRIGHT: slices.cut = mini(slices.top, slices.cut + 1)
            KEY_V: slices.show_stack(not slices.stacked)
            KEY_G: expanded = not expanded
            KEY_SPACE:
                if player and not player.get_animation_list().is_empty():
                    clip += 1
                    play_clip()

func _process(delta):
    elapsed += delta
    var groups = floor(slices.top / 8.0)
    slices.spread = extent / maxf(1.0, groups) if expanded and slices.stacked else 0.0
    slices.update(elapsed)
    var gap = groups * slices.spread
    var focus = center + Vector3.UP * gap * 0.5
    camera.size = extent * 1.15 + gap
    var direction = Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
    camera.look_at_from_position(focus + direction * (extent * 2.0 + 1.0), focus)
