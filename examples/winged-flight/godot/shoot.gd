extends SceneTree

const ANGLES = {
	"ref": Vector2(-0.536, 0.105),
	"front": Vector2.ZERO,
	"side": Vector2(-PI / 2, 0),
	"back": Vector2(PI, 0),
	"high": Vector2(2.42, 0.48),
	"top": Vector2(0, PI / 2),
	"low": Vector2(0.85, -0.42),
}

func _initialize():
	capture.call_deferred()

func capture():
	var scene = load("res://Stage.tscn").instantiate()
	root.add_child(scene)
	scene.set_process(false)
	print("Bones ", scene.overlay.sk.get_bone_count(), " duration ", scene.player.current_animation_length)
	var folder = ProjectSettings.globalize_path("res://../local/frames").simplify_path()
	if DirAccess.make_dir_recursive_absolute(folder) != OK:
		push_error("Cannot create " + folder)
		quit(1)
		return
	for mode in OS.get_cmdline_user_args():
		if not ANGLES.has(mode) and mode not in ["orbit", "rig"]:
			push_error("Unknown view " + mode)
			quit(1)
			return
		scene.overlay.visible = mode == "rig"
		var angle = ANGLES.get(mode, ANGLES.ref)
		for i in (192 if mode == "orbit" else 48):
			scene.yaw = angle.x
			scene.tilt = angle.y
			if mode == "orbit":
				scene.yaw -= TAU * i / 192.0
				scene.tilt += 1.35 * pow(sin(PI * i / 192.0), 6)
			scene.pose(i / 25.0)
			await RenderingServer.frame_post_draw
			var path = folder.path_join("%s%03d.png" % [mode, i])
			if root.get_texture().get_image().save_png(path) != OK:
				push_error("Cannot save " + path)
				quit(1)
				return
	quit()
