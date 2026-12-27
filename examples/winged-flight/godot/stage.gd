extends Node3D
var player
var model
var cam=Camera3D.new()
var t=0.
var yaw=-.536
var tilt=.105
var play=true
var orbit=false
var overlay=preload('res://overlay.gd').new()
func _ready():
	model=load("res://Y.glb").instantiate()
	add_child(model)
	player=model.find_child("AnimationPlayer",true,false)
	player.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	print(player.get_animation_list())
	player.play("Flight")
	add_child(cam)
	cam.position.z=10
	cam.projection=Camera3D.PROJECTION_ORTHOGONAL
	cam.size=5.75
	var env=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("212337")
	cam.environment=env
	overlay.sk=model.find_children("*","Skeleton3D",true,false)[0]
	overlay.camera=cam
	add_child(overlay)
	overlay.visible=false
	pose(0.)
func pose(u):
	player.seek(fposmod(u,1.92),true)
	model.basis=Basis(Vector3.RIGHT,tilt)*Basis(Vector3.UP,yaw)
	model.position=model.basis*Vector3(0,-.65,0)
func _process(dt):
	if play:t+=dt
	if orbit:yaw+=dt*.7
	yaw+=dt*Input.get_axis("ui_left","ui_right")*1.6
	tilt=clampf(tilt+dt*Input.get_axis("ui_down","ui_up")*1.6,-PI/2,PI/2)
	pose(t)
func _unhandled_key_input(e):
	if e is InputEventKey and e.pressed:
		match e.keycode:
			KEY_SPACE:play=not play
			KEY_B:overlay.visible=not overlay.visible
			KEY_R:orbit=not orbit
			KEY_F:
				yaw=-.536
				tilt=.105
				orbit=false
			KEY_COMMA,KEY_PERIOD:
				play=false
				t+=(1 if e.keycode==KEY_PERIOD else -1)/25.


func _input(event):
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
		yaw+=event.relative.x*.009
		tilt=clampf(tilt+event.relative.y*.009,-PI/2,PI/2)
	if event is InputEventMouseButton and event.pressed:
		if event.button_index==4:cam.size=maxf(1.,cam.size*.9)
		if event.button_index==5:cam.size=minf(10.,cam.size/.9)
