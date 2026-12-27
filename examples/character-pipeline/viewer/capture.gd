extends SceneTree

const VIEWS = {
	"front": Vector2.ZERO, "threeQuarter": Vector2(-45, 12),
	"side": Vector2(-90, 0), "rearQuarter": Vector2(-135, 12),
	"back": Vector2(180, 0), "left": Vector2(90, 0),
	"top": Vector2(0, 90), "bottom": Vector2(0, -90)
}

func _initialize():
	capture.call_deferred()

func save_frame(path):
	await RenderingServer.frame_post_draw
	var error = root.get_texture().get_image().save_png(path)
	if error != OK:
		push_error(path)
		quit(1)

func capture():
	var folder = OS.get_cmdline_user_args()[0]
	var report = JSON.parse_string(FileAccess.get_file_as_string(folder.path_join("report.json")))
	for subfolder in ["views", "frames", "transparent"]:
		if DirAccess.make_dir_recursive_absolute(folder.path_join(subfolder)) != OK:
			quit(1)
			return
	root.size = Vector2i(320, 320)
	var doc = GLTFDocument.new()
	var state = GLTFState.new()
	if doc.append_from_file(folder.path_join("character.glb"), state) != OK:
		quit(1)
		return
	var model = doc.generate_scene(state)
	root.add_child(model)
	var player = model.find_child("AnimationPlayer", true, false)
	var sk = model.find_children("*","Skeleton3D",true,false)[0]
	if sk.get_bone_count() != report.joints or not player:
		push_error("Unexpected skeleton or animation player")
		quit(1)
		return
	player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	var camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 1.65
	camera.position.z = 5
	var env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("20283b")
	camera.environment = env
	root.add_child(camera)
	var bounds = AABB()
	for mesh in model.find_children("*","MeshInstance3D",true,false):
		bounds = mesh.get_aabb() if not bounds.has_volume() else bounds.merge(mesh.get_aabb())
	var center = bounds.get_center()
	for view in report.views:
		var angles = VIEWS[view]
		model.basis = Basis(Vector3.RIGHT, deg_to_rad(angles.y)) * Basis(Vector3.UP, deg_to_rad(angles.x))
		model.position = -(model.basis * center)
		await save_frame(folder.path_join("views/" + view + ".png"))
	model.basis = Basis(Vector3.RIGHT, 0.12) * Basis(Vector3.UP, -0.45)
	model.position = -(model.basis * center)
	for clip in report.clips:
		if not player.has_animation(clip.name):
			push_error("Missing clip " + clip.name)
			quit(1)
			return
		sk.reset_bone_poses()
		player.play(clip.name)
		for i in int(clip.frames):
			player.seek(clip.duration*i/(clip.frames if clip.loop else clip.frames-1),true)
			await save_frame(folder.path_join("frames/%s%04d.png" % [clip.name,i]))
	if OS.get_cmdline_user_args().size() > 1:
		root.transparent_bg = true
		camera.size = 2
		model.basis = Basis.IDENTITY
		model.position = Vector3.DOWN * (1.5 * report.slices.count / report.slices.height)
		for clip in report.clips:
			sk.reset_bone_poses()
			player.play(clip.name)
			for i in int(clip.frames):
				player.seek(clip.duration*i/(clip.frames if clip.loop else clip.frames-1),true)
				await save_frame(folder.path_join("transparent/%s%04d.png" % [clip.name,i]))
	print("Captured ", report.views.size(), " views and ", report.clips.size(), " clips")
	quit()
