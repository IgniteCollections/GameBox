extends Node3D

var camera=Camera3D.new()
var land=preload("res://land.gd").new()
var person=Node3D.new()
var hero
var player:AnimationPlayer
var weapon:Node3D
var shaders=[]
var edge=MeshInstance3D.new()
var stroke=ImmediateMesh.new()
var wash=StandardMaterial3D.new()
var buildings=[]
var nav=AStarGrid2D.new()
var route=PackedVector2Array()
var yaw=-.44
var pitch=.53
var zoom=17.2
var focus=Vector3(1.47,1.45,0)
var follow=false
var elapsed=0.
var clock=0.
var clip="stand"
var batch=false
var dest=MeshInstance3D.new()
var leaves=[]
var spell=[]
var action=""
var dash_time=0.
var cooldown=0.
var velocity=Vector2.ZERO
var keys
var drag=0.
var slices=preload("res://slices.gd").new()
var inspect_layers=false
var expanded=false
var saved_camera=[]
var caption=Label.new()
var card=Panel.new()
var cross_section=AtlasTexture.new()
var cut_label=Label.new()
var backdrop=Environment.new()
var auto_frame=true


func _ready():
 var env=Environment.new()
 backdrop=env
 env.background_mode=Environment.BG_COLOR
 env.background_color=Color("cedbd0")
 env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color=Color("e1f4ff")
 env.ambient_light_energy=.48
 env.tonemap_mode=Environment.TONE_MAPPER_LINEAR
 var world=WorldEnvironment.new()
 world.environment=env
 add_child(world)
 var sun=DirectionalLight3D.new()
 sun.rotation_degrees=Vector3(-47,34,0)
 sun.light_color=Color("ffe5bb")
 sun.light_energy=.57
 sun.shadow_enabled=true
 sun.shadow_bias=.055
 sun.directional_shadow_max_distance=80
 sun.shadow_opacity=.88
 add_child(sun)
 add_child(camera)
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.far=120
 add_child(land)
 buildings=land.build()
 add_child(person)
 hero=load("res://Jade.glb").instantiate()
 person.add_child(hero)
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
 slices.mount(hero,"Jian")
 add_child(edge)
 edge.mesh=stroke
 wash.vertex_color_use_as_albedo=true
 wash.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 wash.cull_mode=BaseMaterial3D.CULL_DISABLED
 wash.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
 print("Meshes ",shaders.size())

 nav.region=Rect2i(-40,-30,96,61)
 nav.cell_size=Vector2(.25,.25)
 nav.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
 nav.update()
 for x in range(-40,56):
  for z in range(-30,31):
   nav.set_point_solid(Vector2i(x,z),not walkable(Vector2(x,z)*.25))
 add_child(dest)
 var torus=TorusMesh.new()
 torus.inner_radius=.28
 torus.outer_radius=.32
 dest.mesh=torus
 dest.material_override=light_mat("fff1a9")
 dest.visible=false
 var leaf=BoxMesh.new()
 leaf.size=Vector3(.13,.028,.068)
 for i in 84:
  var l=MeshInstance3D.new()
  l.mesh=leaf
  add_child(l)
  l.material_override=light_mat(["ffaf33","ef6432","fadb64"][i%3])
  leaves.append(l)
 for i in 18:
  var dot=MeshInstance3D.new()
  dot.mesh=leaf
  dot.material_override=light_mat("b8ffed")
  add_child(dot)
  spell.append(dot)
 var ui=CanvasLayer.new()
 add_child(ui)
 keys=Label.new()
 keys.text="WASD  移动    ·    左键寻路 / 拖转    ·    滚轮缩放    ·    F  跟随    ·    J / K  剑术    ·    V  切换网格    ·    T  拆层查看    ·    R  复位    H  隐藏"
 var font=SystemFont.new()
 font.font_names=PackedStringArray(["Microsoft YaHei UI","Noto Sans CJK SC"])
 keys.add_theme_font_override("font",font)
 keys.add_theme_font_size_override("font_size",14)
 keys.add_theme_color_override("font_color",Color("fff3d7"))
 var panel=StyleBoxFlat.new()
 panel.bg_color=Color("112d39c5")
 panel.set_corner_radius_all(8)
 panel.content_margin_left=16
 panel.content_margin_right=16
 panel.content_margin_top=9
 panel.content_margin_bottom=9
 keys.add_theme_stylebox_override("normal",panel)
 keys.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 keys.mouse_filter=Control.MOUSE_FILTER_IGNORE
 keys.position=Vector2(83,664)
 keys.size=Vector2(986,36)
 ui.add_child(keys)
 caption.add_theme_font_override("font",font)
 caption.add_theme_font_size_override("font_size",17)
 caption.add_theme_stylebox_override("normal",panel)
 caption.position=Vector2(24,22)
 caption.mouse_filter=Control.MOUSE_FILTER_IGNORE
 ui.add_child(caption)
 var paper=StyleBoxFlat.new()
 paper.bg_color=Color("213c43")
 paper.set_corner_radius_all(12)
 card.add_theme_stylebox_override("panel",paper)
 card.position=Vector2(865,186)
 card.size=Vector2(260,306)
 card.mouse_filter=Control.MOUSE_FILTER_IGNORE
 ui.add_child(card)
 var diagram=TextureRect.new()
 cross_section.atlas=load("res://layers.png")
 diagram.texture=cross_section
 diagram.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
 diagram.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 diagram.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
 diagram.size=Vector2(246,246)
 diagram.position=Vector2(7,4)
 diagram.mouse_filter=Control.MOUSE_FILTER_IGNORE
 card.add_child(diagram)
 cut_label.add_theme_font_override("font",font)
 cut_label.add_theme_font_size_override("font_size",15)
 cut_label.add_theme_color_override("font_color",Color("f0cd87"))
 cut_label.position=Vector2(12,253)
 cut_label.size=Vector2(236,32)
 cut_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 card.add_child(cut_label)
 reset()
 var args=OS.get_cmdline_user_args()
 batch=not args.is_empty()
 if batch and args[0] in ["views","tour","check","controls","slices","demo"]:
  if args[0]!="controls":keys.hide()
  capture.call_deferred(args[0])
 else:batch=false

func light_mat(tint):
 var mat=StandardMaterial3D.new()
 mat.albedo_color=Color(tint)
 mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 return mat
func reset():
 inspect_layers=false
 expanded=false
 land.visible=true
 slices.show_stack(true)
 slices.cut=slices.top
 slices.spread=0.
 person.position=Vector3(-1.32,.055,3.8)
 person.rotation.y=-.73
 yaw=-.44
 pitch=.53
 zoom=17.2
 focus=Vector3(1.47,1.45,0)
 follow=false
 route.clear()
 dest.hide()
 action=""
 velocity=Vector2.ZERO
 dash_time=0.
 cooldown=0.
 pose(0.)
 update_camera(0.)
func inspect_toggle():
 inspect_layers=not inspect_layers
 land.visible=not inspect_layers
 route.clear()
 dest.hide()
 if inspect_layers:
  auto_frame=true
  saved_camera=[yaw,pitch,zoom,focus,follow]
  follow=false
  expanded=true
  slices.show_stack(true)
  yaw=person.rotation.y-.57
  pitch=.39
  zoom=6.1
 else:
  expanded=false
  slices.cut=slices.top
  slices.spread=0.
  yaw=saved_camera[0]
  pitch=saved_camera[1]
  zoom=saved_camera[2]
  focus=saved_camera[3]
  follow=saved_camera[4]
func cut_layers(amount):
 if inspect_layers:
  slices.show_stack(true)
  slices.cut=clampi(slices.cut+amount,0,slices.top)
func walkable(p):
 var main=((p-Vector2(-1.5,0))/Vector2(6.94,6.2)).length()<=1.
 var across=p.distance_to(Vector2(10,1.6))<2.51
 var bridge=p.x>=4.5 and p.x<=8.8 and abs(p.y-1.6)<.62
 if not(main or across or bridge):return false
 if abs(p.x+2)<3.5 and abs(p.y+1.5)<2.72:
  if not(abs(p.x+2)<1.04 and p.y>.51):return false
 for b in land.blocks:
  if p.distance_to(b[0])<b[1]+.31:return false
 return true
func height(p):
 if p.distance_to(Vector2(10.42,1.6))<1.05:return .109
 if abs(p.x+2)<1.06 and p.y<1.98 and p.y>.4:return .53-.48*clampf((p.y-1.)/.96,0,1)
 if abs(p.y-1.6)<.94:return land.bridge_height(p.x)
 return .055
func visit(p):
 var idx=Vector2i((p*4).round())
 if not nav.is_in_boundsv(idx) or nav.is_point_solid(idx):return false
 var here=Vector2(person.position.x,person.position.z)
 var start=Vector2i((here*4).round())
 if nav.is_point_solid(start):
  for d in [Vector2i.LEFT,Vector2i.RIGHT,Vector2i.UP,Vector2i.DOWN]:
   if not nav.is_point_solid(start+d):
    start+=d
    break
 var steps=nav.get_point_path(start,idx)
 if steps.is_empty():return false
 route=steps
 dest.visible=true
 dest.position=Vector3(route[-1].x,height(route[-1])+.065,route[-1].y)
 return true
func _input(event):
 if batch:return
 if event is InputEventKey and event.pressed:
  if event.keycode==KEY_BRACKETLEFT:cut_layers(-1)
  if event.keycode==KEY_BRACKETRIGHT:cut_layers(1)
  if event.echo:return
  match event.keycode:
   KEY_T:inspect_toggle()
   KEY_V:
    expanded=false
    slices.cut=slices.top
    slices.show_stack(not slices.stacked)
   KEY_G:
    if inspect_layers:
     slices.show_stack(true)
     expanded=not expanded
   KEY_H:keys.visible=not keys.visible
   KEY_F:
    if inspect_layers:return
    follow=not follow
    if follow:zoom=8.4
   KEY_R:reset()
   KEY_J:attack("slash")
   KEY_K:attack("spell")
   KEY_SPACE:
    if cooldown<=0 and action=="":
     dash_time=.16
     cooldown=.7
 if event is InputEventMouseButton:
  if event.pressed:
   if event.button_index==1:drag=0
   if event.button_index in [4,5]:
    if inspect_layers and event.shift_pressed:cut_layers(1 if event.button_index==4 else -1)
    else:
     auto_frame=false
     zoom=clampf(zoom*(.9 if event.button_index==4 else 1.11),.8 if inspect_layers else 2.6,27.)
  elif event.button_index==1 and drag<5 and not inspect_layers:
   var hit=Plane(Vector3.UP,.055).intersects_ray(camera.project_ray_origin(event.position),camera.project_ray_normal(event.position))
   if hit!=null:visit(Vector2(hit.x,hit.z))
 if event is InputEventMouseMotion:
  if event.button_mask&MOUSE_BUTTON_MASK_LEFT:
   drag+=event.relative.length()
   yaw-=event.relative.x*.007
   pitch=clampf(pitch+event.relative.y*.006,.28,1.31)
  if event.button_mask&MOUSE_BUTTON_MASK_RIGHT and not inspect_layers:
   follow=false
   var v=Vector3(event.relative.x,0,event.relative.y/sin(pitch)).rotated(Vector3.UP,yaw)
   focus-=v*zoom/720.
   focus.x=clampf(focus.x,-9,13)
   focus.z=clampf(focus.z,-7,7)
func attack(which):
 if action!="":return
 action=which
 elapsed=0.
func advance(dt,move):
 clock+=dt
 cooldown-=dt
 var p=Vector2(person.position.x,person.position.z)
 if move.length_squared()>.01:
  route.clear()
  dest.hide()
 elif not route.is_empty():
  while not route.is_empty() and p.distance_to(route[0])<.14:route.remove_at(0)
  if not route.is_empty():move=p.direction_to(route[0])
  else:dest.hide()
 if dash_time>0:
  dash_time-=dt
  if move.is_zero_approx():move=Vector2(sin(person.rotation.y),cos(person.rotation.y))
 var speed=12. if dash_time>0 else (4.25 if action=="" else 1.6)
 var next=p+move.normalized()*speed*dt
 if walkable(next):p=next
 elif walkable(Vector2(p.x,next.y)):p.y=next.y
 elif walkable(Vector2(next.x,p.y)):p.x=next.x
 velocity=p-Vector2(person.position.x,person.position.z)
 if velocity.length_squared()>.000001:
  person.rotation.y=lerp_angle(person.rotation.y,atan2(velocity.x,velocity.y),minf(1,dt*19))
 person.position=Vector3(p.x,height(p),p.y)
 pose(dt)
 update_camera(dt)
func pose(dt):
 var next=action if action!="" else ("run" if velocity.length_squared()>.000001 else "stand")
 if clip!=next:
  clip=next
  elapsed=0.
 elapsed+=dt*(1.45 if clip=="run" else 1.)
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
  hero.position.y+=person.position.y-min_y
 else:hero.position.y=0.

 for mat in shaders:
  mat.set_shader_parameter("phase",elapsed)
  mat.set_shader_parameter("strength",1.0)


 if action!="" and elapsed>=player.current_animation_length:
  action=""
  elapsed=0.
 for i in spell.size():
  var s=spell[i]
  s.visible=action=="spell"
  if s.visible:
   var a=i*TAU/18+elapsed*3.5
   var r=.75+elapsed*.61
   s.position=person.position+Vector3(cos(a)*r,.25+fmod(i*.37+elapsed*1.8,2.),sin(a)*r)
   s.rotation=Vector3(0,-a,1.1)
   s.scale=Vector3(1.8,2,1)*sin(PI*moment/player.current_animation_length)
func update_camera(dt):
 slices.spread=move_toward(slices.spread,.154 if expanded else 0.,dt*.31)
 slices.update(clock)
 backdrop.background_color=Color("10282f") if inspect_layers else Color("cedbd0")
 card.visible=inspect_layers and slices.stacked and (keys.visible or (batch and slices.cut<slices.top))
 if card.visible:
  var y=slices.cut
  cross_section.region=slices.regions[y]
  cut_label.text="静态横截面   ·   第 %03d 层" % (y+1)
 if inspect_layers:
  focus=person.position+Vector3.UP*(.007*slices.cut+.5*floor(slices.cut/8.)*slices.spread)
  if batch or auto_frame:zoom=maxf(1.85,1.06+.014*slices.cut+floor(slices.cut/8.)*slices.spread)
 elif follow:
  focus=focus.lerp(person.position+Vector3.UP*1.1,1.-exp(-dt*7.))
 caption.visible=keys.visible
 caption.text=("切片叠层   %d / %d" % [slices.cut+1,slices.top+1]) if slices.stacked else "原版网格"
 if inspect_layers:
  keys.text="左键拖转    ·    滚轮缩放    ·    Shift + 滚轮 或 [  ]  逐层查看    ·    G  展开 / 合拢    ·    V  网格对照    ·    T  返回庭院"
 else:keys.text="WASD  移动    ·    左键寻路 / 拖转    ·    滚轮缩放    ·    F  跟随    ·    J / K  剑术    ·    V  切换网格    ·    T  拆层查看    ·    R  复位    H  隐藏"
 camera.size=zoom
 var view=Vector3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
 camera.position=focus+view*41
 camera.look_at(focus)
 var hidden=false
 for k in 36:
  var q=person.position+Vector3.UP+view*k*.35
  if abs(q.x+2)<3.18 and abs(q.z+1.5)<2.34 and q.y<6.4:hidden=true
 for b in buildings:fade_mesh(b,hidden,dt)
 for item in land.trees:
  if item[0] is Label3D:
   item[0].visible=not hidden
   continue
  var diff=item[1]-person.position-Vector3.UP
  var depth=diff.dot(view)
  fade_mesh(item[0],depth>0 and (diff-view*depth).length()<item[2],dt)
 land.sea.set_shader_parameter("clock",clock)
 for i in leaves.size():
  var l=leaves[i]
  l.visible=not inspect_layers
  var t=fmod(clock*.55+i*1.529,5.)
  l.position=Vector3(fmod(i*1.469,18.)-8+t*.66,5.-t,fmod(i*3.545,11.)-5+sin(t*2+i)*.57)
  l.rotation=Vector3(t*3,i+t*2,t)
  l.scale=Vector3.ONE*minf(1.,minf(t,5.-t)*3)
func fade_mesh(mesh,hide_it,dt):
 var m=mesh.material_override
 var color=m.albedo_color
 color.a=move_toward(color.a,.17 if hide_it else 1.,dt*5.)
 m.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA_HASH if color.a<.999 else BaseMaterial3D.TRANSPARENCY_DISABLED
 m.albedo_color=color
func _process(dt):
 if batch:return
 var v=Input.get_vector("ui_left","ui_right","ui_up","ui_down")
 v+=Vector2(float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A)),float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W)))
 advance(minf(dt,.033),v.rotated(-yaw))
func capture(mode):

 var path=ProjectSettings.globalize_path("res://../shots/")
 DirAccess.make_dir_recursive_absolute(path)
 if mode=="check":
  if slices.count!=657 or slices.levels!=152 or slices.occupied!=173092:
   push_error("Unexpected slice counts")
   get_tree().quit(1)
   return
  for p in [Vector2(-5,3),Vector2(-6.75,-1),Vector2(-2,-5.5),Vector2(3,-2),Vector2(10,1.5),Vector2(-2,.75)]:
   if not visit(p):
    push_error("Invalid destination "+str(p))
    get_tree().quit(1)
    return
   for i in 900:
    advance(.016,Vector2.ZERO)
    if route.is_empty():break
   if not route.is_empty():
    push_error("Blocked en route to "+str(p)+" at "+str(person.position))
    get_tree().quit(1)
    return
  print("PASS courtyard, rear path, bridge, steps")
  get_tree().quit()
  return
 if mode in ["slices","demo"]:
  var still=mode=="slices"
  inspect_toggle()
  for i in (7 if still else 216):
   if still:
    slices.show_stack(i!=0)
    expanded=i in [2,3]
    slices.spread=.154 if expanded else 0.
    slices.cut=83 if i==3 else slices.top
    yaw=person.rotation.y+[-.55,-.55,-.55,-.55,1.53,3.1,-.55][i]
    pitch=.69 if i==3 else .35
    if i==6:
     inspect_toggle()
     follow=true
     zoom=3.85
     focus=person.position+Vector3.UP*1.15
     yaw=-.44
     pitch=.46
    pose(0.)
    update_camera(0.)
   else:
    if i==0:
     expanded=false
     slices.cut=0
    if i<48:slices.cut=roundi(smoothstep(0.,47.,i)*slices.top)
    if i==52:expanded=true
    if i==96:expanded=false
    yaw=person.rotation.y-.58+TAU*smoothstep(42.,137.,i)
    pitch=.34+.26*sin(PI*smoothstep(0.,115.,i))
    if i==136:
     inspect_toggle()
     follow=true
     zoom=4.6
    if i>=136:
     yaw=-.44+.26*smoothstep(136.,215.,i)
     pitch=.46+.24*smoothstep(168.,210.,i)
     focus=person.position+Vector3.UP*1.22
    if i==139:attack("slash")
    if i==174:visit(Vector2(1.2,2.3))
    advance(1./48.,Vector2.ZERO)
    advance(1./48.,Vector2.ZERO)
   await RenderingServer.frame_post_draw
   get_viewport().get_texture().get_image().save_png(path+mode+("%03d"%i)+".png")
  get_tree().quit()
  return
 var total=1 if mode=="controls" else (4 if mode=="views" else 360)
 for i in total:
  if mode=="views" or mode=="controls":
   yaw=[-.44,-.73,.76,-.25][i]
   pitch=[.53,.3,.78,1.23][i]
   zoom=[17.2,6.4,20.5,21.][i]
   focus=[Vector3(1.47,1.45,0),Vector3(-1.3,1.13,3.8),Vector3(.7,1,0),Vector3(1.,.55,0)][i]
  else:
   if i==28:visit(Vector2(3.5,1.5))
   if i==82:attack("slash")
   if i==128:visit(Vector2(10.5,1.5))
   if i>=172 and i<196:person.rotation.y=lerp_angle(person.rotation.y,-.51,.14)
   if i==196:attack("spell")
   if i==262:visit(Vector2(-1.5,3.75))
   var w=smoothstep(5.,85.,i)*(1.-smoothstep(278.,359.,i))
   yaw=-.44+sin(i*TAU/360.)*.66
   zoom=17.2-w*9.65
   pitch=.53-.10*w+.108*w*sin(i*.027)
   focus=focus.lerp(Vector3(1.47,1.45,0).lerp(person.position+Vector3.UP*1.04,w),.18)
  advance(1./48.,Vector2.ZERO)
  advance(1./48.,Vector2.ZERO)
  await RenderingServer.frame_post_draw
  get_viewport().get_texture().get_image().save_png(path+mode+("%03d"%i)+".png")
 get_tree().quit()
