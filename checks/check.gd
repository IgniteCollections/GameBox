extends SceneTree

var show := "--show" in OS.get_cmdline_user_args()
var effects: Array[AnimatedSprite2D] = []
var gear: Array[AnimatedSprite2D] = []
var failures := 0
var clicks := 0
var finished := 0

func _initialize() -> void:
	run.call_deferred()

func check(ok: bool, label: String) -> void:
	if not ok:
		failures += 1
		push_error(label)
	else:
		print("PASS ", label)

func atlas(texture: Texture2D, rect: Rect2) -> AtlasTexture:
	var tile := AtlasTexture.new()
	tile.atlas = texture
	tile.region = rect
	return tile

func play(frames: SpriteFrames, loop: bool) -> AnimatedSprite2D:
	var sprite := AnimatedSprite2D.new()
	frames.set_animation_loop(&"default", loop)
	sprite.sprite_frames = frames
	sprite.animation_finished.connect(done)
	sprite.animation_looped.connect(done, CONNECT_ONE_SHOT)
	root.add_child(sprite)
	sprite.play()
	return sprite

func done() -> void:
	finished += 1

func test_fx(key: String) -> void:
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://" + key + ".json"))
	var info = data.meta.pixelfx
	var texture = load("res://" + key + ".png")
	var frames := SpriteFrames.new()
	frames.set_animation_speed(&"default", info.fps)
	for item in data.frames:
		var r = item.frame
		var region = Rect2(r.x, r.y, r.w, r.h)
		if not Rect2(Vector2.ZERO, texture.get_size()).encloses(region) or item.duration <= 0:
			check(false, key + " invalid frame")
			return
		frames.add_frame(&"default", atlas(texture, region), item.duration * info.fps / 1000.0)
	var sprite = play(frames, info.loop)
	effects.append(sprite)
	sprite.position = Vector2([145, 420, 760, 1030][effects.size() - 1], 555)
	sprite.scale = Vector2.ONE * (1.0 if key == "small-explosion" else 2.0)
	sprite.centered = false
	sprite.offset = -Vector2(info.pivot[0], info.pivot[1])
	check(frames.get_frame_count(&"default") == info.frames, key + " %d frames" % info.frames)

func test_fantasy() -> void:
	var hud = load("res://Classic Dark Fantasy RPG UI Kit/godot_theme/demo_hud.tscn").instantiate()
	root.add_child(hud)
	check(hud.find_children("*", "Control").size() > 5, "Fantasy HUD")
	if show:
		hud.set_anchors_preset(Control.PRESET_TOP_LEFT)
		hud.size = Vector2(1920, 1080)
		hud.scale = Vector2.ONE * 0.61
		await RenderingServer.frame_post_draw
		check(root.get_texture().get_image().save_png("res://fantasy.png") == OK, "fantasy capture")
	hud.free()

func test_ui() -> void:
	var btn := Button.new()
	btn.theme = load("res://addons/Themey/themes/clashy/clashy.tres")
	btn.theme_type_variation = &"SuccessButton"
	btn.text = "OK"
	btn.pressed.connect(func(): clicks += 1)
	root.add_child(btn)
	btn.size = Vector2(260, 90)
	for key in ["pixel", "dialogue", "blue", "settings", "heart"]:
		var tex = load("res://" + key + ".png") if key not in ["settings", "heart"] else load("res://" + key + ".svg")
		btn.icon = tex
		btn.expand_icon = true
		for down in [true, false]:
			var click := InputEventMouseButton.new()
			click.button_index = MOUSE_BUTTON_LEFT
			click.position = Vector2(30, 30)
			click.pressed = down
			root.push_input(click, true)
		check(tex.get_width() > 0 and tex.get_height() > 0, key + " " + str(tex.get_size()))
	check(clicks == 5 and btn.theme.has_stylebox("normal", "SuccessButton"), "Clashy clicks")
	btn.release_focus()
	btn.position = Vector2(28, 22)
	btn.size = Vector2(190, 70)
	btn.icon = load("res://heart.svg")
	btn.text = "Potion"
	for i in 2:
		var box := NinePatchRect.new()
		box.texture = load("res://pixel.png" if i == 0 else "res://dialogue.png")
		for side in 4:
			box.set_patch_margin(side, 8)
		box.position = Vector2(248 + i * 236, 22)
		box.size = Vector2(215, 70)
		root.add_child(box)
		check(box.get_minimum_size() == Vector2(16,16), "9-slice " + str(i))
	var nav := TextureButton.new()
	nav.texture_normal = load("res://blue.png")
	nav.position = Vector2(728, 13)
	root.add_child(nav)
	var icon := TextureRect.new()
	icon.texture = load("res://settings.svg")
	icon.position = nav.position + Vector2(109, 34)
	icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(icon)
func test_rig() -> void:
	for action in ["jump", "move_left", "move_right"]:
		InputMap.add_action(action)
	var actor = load("res://player/player.tscn").instantiate()
	actor.get_node("Camera2D").enabled = false
	root.add_child(actor)
	actor.set_physics_process(false)
	actor.get_node("AnimationTree").active = false
	var anim = actor.get_node("AnimationPlayer")
	var hand = actor.find_child("LeftHand")
	var socket := Marker2D.new()
	hand.add_child(socket)
	socket.position.x = 10
	anim.play("run")
	anim.advance(0)
	var start = socket.global_position
	anim.advance(0.15)
	check(actor.find_children("*", "Polygon2D").size() == 7 and socket.global_position.distance_to(start) > 0.1, "Skeleton2D run + hand attachment")
	actor.position = Vector2(990, 315)
	actor.scale = Vector2.ONE * 4

func caption(at: Vector2, text: String, color := Color("b5c5da")) -> void:
	var label := Label.new()
	label.text = text
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.position = at - Vector2(90, 0)
	label.size.x = 180
	label.modulate = color
	root.add_child(label)

func run() -> void:
	RenderingServer.set_default_clear_color(Color("121828"))
	root.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	await test_fantasy()
	test_ui()
	test_rig()
	caption(Vector2(355, 44), "Kenney", Color("624329"))
	caption(Vector2(591, 44), "UI Lite", Color("624329"))
	caption(Vector2(1080, 44), "EXE + Tabler")
	var labels := ["LPC    /    7 layers", "Idle", "Run", "Attack", "Skeleton2D"]
	for i in labels.size():
		caption(Vector2([145, 355, 540, 725, 990][i], 337), labels[i])
	for i in 4:
		caption(Vector2([145, 420, 760, 1030][i], 602), ["Hit spark", "Fireball", "Explosion", "Sword slash"][i])
	for key in ["hit-spark", "fireball", "small-explosion", "sword-slash"]:
		test_fx(key)
	for key in ["body", "legs", "feet", "torso", "armor", "head", "helmet"]:
		var texture = load("res://" + key + ".png")
		check(texture.get_size() == Vector2(576, 256), "LPC " + key)
		var frames := SpriteFrames.new()
		frames.set_animation_speed(&"default", 10)
		for i in range(1, 9):
			frames.add_frame(&"default", atlas(texture, Rect2(i * 64, 128, 64, 64)))
		var layer := play(frames, true)
		layer.position = Vector2(145, 224)
		layer.scale = Vector2.ONE * 3
		gear.append(layer)
	for action in ["idle", "run", "attack"]:
		var frames := SpriteFrames.new()
		frames.set_animation_speed(&"default", 10)
		var folder = "res://knight/war " + action + "/"
		for file in DirAccess.get_files_at(folder):
			if file.ends_with(".png") and (file.begins_with("war-idle-") or file.begins_with("war-run") or file.begins_with("war-attack-a")):
				frames.add_frame(&"default", load(folder + file))
		check(frames.get_frame_count(&"default") == (9 if action == "run" else 8), "Knight " + action)
		var knight := play(frames, action != "attack")
		knight.position = Vector2(355 + ["idle","run","attack"].find(action) * 185, 316)
		knight.centered = false
		var align_feet := func():
			var size := frames.get_frame_texture(&"default", knight.frame).get_size()
			knight.offset = Vector2(-size.x / 2.0, -size.y)
		knight.frame_changed.connect(align_feet)
		align_feet.call()
		knight.scale = Vector2.ONE * 4
	for i in 400:
		await process_frame
		if i == 13:
			gear.back().visible = false
		if i == 18:
			gear.back().visible = true
			check(gear.all(func(s): return s.frame == gear.front().frame), "LPC equipment sync")
		if i == 5 and show:
			await RenderingServer.frame_post_draw
			check(root.get_texture().get_image().save_png("res://preview.png") == OK, "preview")
		if finished == 14:
			break
	check(finished == 14, "playback completed or looped: %d/14" % finished)
	print("GameBox failures: ", failures)
	quit(1 if failures else 0)
