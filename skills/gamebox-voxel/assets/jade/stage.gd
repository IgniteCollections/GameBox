extends Node3D

var edge=MeshInstance3D.new()
var stroke=ImmediateMesh.new()
var weapon:Node3D
var wash=StandardMaterial3D.new()
var camera=Camera3D.new()
var hero
var player:AnimationPlayer
var viewport=SubViewport.new()
var yaw=-0.53
var pitch=0.16
var zoom=2.85
var moving=true
var paused=false
var elapsed=0.0
var clip="stand"
var clips=["stand","run","slash","spell"]
var shaders=[]
var batch=false

var pen:TextureRect
var lit=true
var stand=Node3D.new()

func cylinder(radius:float,y:float,high:float,tint:String,segments=48):
 var piece=MeshInstance3D.new()
 var m=CylinderMesh.new()
 m.radial_segments=segments
 m.rings=1
 m.top_radius=radius
 m.bottom_radius=radius
 m.height=high
 piece.mesh=m
 var mat=StandardMaterial3D.new()
 mat.albedo_color=Color(tint)
 mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 piece.material_override=mat
 stand.add_child(piece)
 piece.position.y=y
 return piece

func _ready():
 var back=ColorRect.new()
 back.size=Vector2(480,320)
 back.material=ShaderMaterial.new()
 back.material.shader=load("res://mist.gdshader")
 back.material.set_shader_parameter("lake",load("res://lake.png"))
 add_child(back)
 viewport.transparent_bg=true
 viewport.own_world_3d=true
 viewport.size=Vector2i(480,320)
 viewport.render_target_update_mode=SubViewport.UPDATE_ALWAYS
 add_child(viewport)
 pen=TextureRect.new()
 pen.texture=viewport.get_texture()
 pen.size=Vector2(480,320)
 pen.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
 pen.material=ShaderMaterial.new()
 pen.material.shader=load("res://ink.gdshader")
 add_child(pen)
 viewport.add_child(camera)
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.keep_aspect=Camera3D.KEEP_HEIGHT
 viewport.add_child(stand)
 cylinder(1.44,-.145,.12,"12212d")
 cylinder(1.45,-.094,.018,"ad6a37")
 cylinder(1.49,-.066,.045,"174147")
 cylinder(1.50,-.037,.017,"d6a354")
 cylinder(1.49,-.022,.02,"19333c")
 cylinder(1.43,-.012,.013,"367074")
 cylinder(1.34,-.005,.005,"d4ad65")
 cylinder(1.326,-.002,.002,"254951")
 cylinder(1.15,.001,.001,"3b6766")
 cylinder(1.139,.002,.001,"234049")
 cylinder(.60,.004,.002,"112d35").scale.z=.56
 cylinder(.41,.006,.002,"0a202b").scale.z=.48
 for i in 48:
  var a=TAU*i/48
  var k=cylinder(.016 if i%6 else .047,.003,.003,"edc77c",4)
  k.position.x=1.24*cos(a)
  k.position.z=1.24*sin(a)
  k.rotation.y=-a
 hero=load("res://Jade.glb").instantiate()
 viewport.add_child(hero)
 player=hero.find_child("AnimationPlayer",true,false)
 player.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
 print(player.get_animation_list())
 for part in hero.find_children("*","MeshInstance3D",true,false):
  var mat=ShaderMaterial.new()
  mat.shader=load("res://silk.gdshader")
  mat.set_shader_parameter("cloth",load("res://brocade.png"))
  mat.set_shader_parameter("flow",load("res://flow.png"))
  if "Jian" in part.name:mat.set_shader_parameter("blade",1.0)
  part.material_override=mat
  shaders.append(mat)
 weapon=hero.find_child("Jian",true,false)
 viewport.add_child(edge)
 edge.mesh=stroke
 wash.vertex_color_use_as_albedo=true
 wash.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 wash.cull_mode=BaseMaterial3D.CULL_DISABLED
 wash.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
 print("Meshes ",shaders.size())
 batch=OS.get_cmdline_user_args().size()>0
 if batch:record.call_deferred()

func display():
 camera.size=zoom
 if pitch>.75 and zoom<3.65:camera.size+=.78*smoothstep(.75,1.15,pitch)
 var focus=Vector3(0,1.33 if clip=="slash" else (1.22 if clip=="spell" else 1.04),0)
 camera.position=focus+Vector3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))*6
 camera.look_at(focus)
 if player.current_animation!=clip:player.play(clip)
 var moment=fmod(elapsed,player.current_animation_length)
 stroke.clear_surfaces()
 if clip=="slash" and moment>.43 and moment<1.25:
  stroke.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP,wash)
  var fade=smoothstep(.43,.50,moment)*(1.-smoothstep(1.,1.25,moment))
  for j in 17:
   var ratio=j/16.0
   player.seek(maxf(.425,moment-(1.-ratio)*.155),true)
   var tip=weapon.global_transform
   stroke.surface_set_color(Color(.015,.7,.62,ratio*.11*fade))
   stroke.surface_add_vertex(tip*(Vector3(-.48,-.48,.73)*30.))
   stroke.surface_set_color(Color(.23,1.,.84,ratio*.84*fade))
   stroke.surface_add_vertex(tip*(Vector3(-.48,-.48,.73)*94.))
  stroke.surface_end()
 player.seek(moment,true)
 if clip=="run":
  var min_y=99.0
  for leg in ["LegR","LegL"]:
   var joint=hero.find_child(leg,true,false)
   var sole=joint.global_transform
   for foot_z in [-7,13]:
    min_y=minf(min_y,(sole*Vector3(0,-57,foot_z)).y)
  hero.position.y-=min_y
 else:hero.position.y=0.

 for mat in shaders:
  mat.set_shader_parameter("phase",elapsed)
  mat.set_shader_parameter("strength",1.0 if lit else 0.0)

func _process(dt):
 if batch:return
 if not paused:
  elapsed+=dt
  if moving:yaw+=dt*.53
 display()

func _input(e):
 if batch:return
 if e is InputEventMouseMotion and (e.button_mask & MOUSE_BUTTON_MASK_LEFT):
  moving=false
  yaw-=e.relative.x*.014
  pitch=clampf(pitch+e.relative.y*.012,-.2,1.50)
 if e is InputEventMouseButton and e.pressed:
  if e.button_index==4:zoom=maxf(1.25,zoom-.17)
  if e.button_index==5:zoom=minf(5,zoom+.17)
 if e is InputEventKey and e.pressed and not e.echo:
  if e.keycode>=KEY_1 and e.keycode<=KEY_4:
   clip=clips[e.keycode-KEY_1]
   elapsed=0
   zoom=3.45 if clip=="spell" or clip=="slash" else 2.85
  if e.keycode==KEY_SPACE:paused=not paused
  if e.keycode==KEY_R:moving=not moving
  if e.keycode==KEY_L:lit=not lit
  if e.keycode==KEY_B:stand.visible=not stand.visible

func record():
 var arg=OS.get_cmdline_user_args()[0]
 var out=ProjectSettings.globalize_path("res://../renders/")
 for k in (["stand","run","slash","spell"] if arg=="all" else [arg]):
  clip="stand" if k=="views" else k
  var total={"stand":144,"run":36,"slash":42,"spell":58,"views":8}[k]
  for i in total:
   var f=i/float(total)
   elapsed=f*{"stand":7.2,"run":1.44,"slash":1.75,"spell":2.4,"views":0.0}[k]
   yaw=-.55+TAU*f if k=="stand" else (-.81 if k=="run" else -.54)
   pitch=.18+.16*sin(TAU*f) if k=="stand" else .19
   zoom=3.45 if k=="spell" or k=="slash" else 2.85
   if k=="views":
    yaw=[0,-.75,-1.57,-2.36,PI,1.1,-.38,-.7][i]
    pitch=[.09,.19,.15,.24,.14,.22,1.15,.4][i]
   if pitch>.7:zoom=3.65
   display()
   await RenderingServer.frame_post_draw
   var image=get_viewport().get_texture().get_image()
   image.resize(480,320,Image.INTERPOLATE_NEAREST)
   image.save_png(out+k+("%03d"%i)+".png")
 print("Finished ",arg)
 get_tree().quit()
