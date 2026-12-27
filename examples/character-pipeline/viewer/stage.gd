extends SceneTree

var folder: String
var camera = Camera3D.new()

func _initialize():
	render.call_deferred()

func save(path):
	await RenderingServer.frame_post_draw
	if root.get_texture().get_image().save_png(folder.path_join(path)) != OK:
		push_error(path)
		quit(1)

func box(pos, dimensions, tint, glow = false):
	var node = MeshInstance3D.new()
	node.mesh = BoxMesh.new()
	node.mesh.size = dimensions
	node.position = pos
	var mat = StandardMaterial3D.new()
	mat.albedo_color = Color(tint)
	mat.emission_enabled = glow
	mat.emission = Color(tint)
	node.material_override = mat
	root.add_child(node)

func sprite(tex, unit):
	var node = Sprite3D.new()
	node.texture = tex
	node.pixel_size = unit
	node.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	node.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	root.add_child(node)
	return node

func render():
	folder = OS.get_cmdline_user_args()[0]
	for sub in ["hd", "stack"]:
		if DirAccess.make_dir_recursive_absolute(folder.path_join(sub)) != OK:
			quit(1)
			return
	var info = JSON.parse_string(FileAccess.get_file_as_string(folder.path_join("report.json")))
	var index = JSON.parse_string(FileAccess.get_file_as_string(folder.path_join("sprites/index.json")))
	var env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("1a2735")
	camera.environment = env
	root.add_child(camera)
	var sheet = ImageTexture.create_from_image(Image.load_from_file(folder.path_join("slices.png")))
	var s = info.slices
	var unit = 3.0 / s.height
	var cards = []
	for k in int(s.count)*3:
		var i = floori(k/3.0)
		var card = sprite(sheet, unit)
		card.region_enabled = true
		card.region_rect = Rect2((i % int(s.columns))*s.width, floor(i/s.columns)*s.height, s.width, s.height)
		card.rotation.x = PI/2
		cards.append(card)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 1.85
	for i in 80:
		var angle = TAU*i/80
		var spread = pow(sin(angle), 4)
		for j in cards.size():
			cards[j].position.y = unit*((j+0.5)/3-s.count/2) + spread*0.065*(floor(j*8/cards.size())-3.5)
		camera.position = Vector3(3*sin(angle), 2.7+spread, 3*cos(angle))
		camera.look_at(Vector3.ZERO)
		await save("stack/turn%04d.png" % i)
	for card in cards:
		card.queue_free()
	root.size = Vector2i(480,270)
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.fov = 32
	env.background_color = Color("6595a6")
	env.fog_enabled = true
	env.fog_density = 0.028
	env.fog_light_color = Color("b5cbd1")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("63778a")
	var sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48,32,0)
	sun.light_energy = 0.32
	sun.shadow_enabled = true
	root.add_child(sun)
	box(Vector3(0,-0.28,0),Vector3(80,0.05,80),"387184")
	for x in range(-12,13):
		for z in range(-1,2):
			box(Vector3(x*0.75+0.19*abs(z),-0.11,z*0.52),Vector3(0.74,0.22,0.51),"69818a" if (x+z)%2 else "728b92")
		if x%2 == 0:
			var p = Vector3(x*0.75,0,-0.72)
			box(p,Vector3(0.12,0.95,0.12),"283341")
			box(p+Vector3.UP*0.54,Vector3(0.18,0.2,0.18),"ffb45e",true)
			box(p+Vector3.UP*0.65,Vector3(0.26,0.055,0.26),"302831")
			var lamp = OmniLight3D.new()
			lamp.light_color = Color("ff942e")
			lamp.light_energy = 0.65
			lamp.omni_range = 1.35
			lamp.position = p+Vector3(0,0.55,0.16)
			root.add_child(lamp)
	box(Vector3(0,0.29,-0.72),Vector3(18,0.065,0.07),"352f36")
	var shadow = MeshInstance3D.new()
	shadow.mesh = CylinderMesh.new()
	shadow.mesh.height = 0.004
	shadow.scale = Vector3(0.58,1,0.27)
	shadow.material_override = StandardMaterial3D.new()
	shadow.material_override.albedo_color = Color("31434e")
	root.add_child(shadow)
	for clip in info.clips:
		var tier = index[clip.name].tiers[-1]
		var tex = ImageTexture.create_from_image(Image.load_from_file(folder.path_join("sprites/"+tier.file)))
		var hero = sprite(tex,1.0/tier.size)
		hero.hframes = int(tier.columns)
		hero.vframes = int(tier.rows)
		hero.position.y = (tier.pivot[1]-tier.cell/2)/tier.size
		hero.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
		var effects = []
		for event in index[clip.name].effects:
			var fx = sprite(ImageTexture.create_from_image(Image.load_from_file(folder.path_join(event.file))),1.0/event.ppu)
			fx.hframes = int(event.columns)
			fx.vframes = int(event.rows)
			fx.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
			fx.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED
			fx.position = Vector3(event.at[0],event.at[1],event.at[2])
			effects.append(fx)
		for i in int(clip.frames):
			for k in effects.size():
				var event = index[clip.name].effects[k]
				var n = floori((i/clip.fps-event.start)*event.fps + 0.00001)
				effects[k].visible = n >= 0 and n < event.count
				if effects[k].visible:
					effects[k].frame = n
			hero.frame = i
			var yaw = 0.28*sin(TAU*i/clip.frames)
			camera.position = Vector3(2.8*sin(yaw),1.12,2.8*cos(yaw))
			camera.look_at(Vector3(0,hero.position.y,0))
			await save("hd/%s%04d.png" % [clip.name,i])
		for fx in effects:
			fx.queue_free()
		hero.queue_free()
	quit()
