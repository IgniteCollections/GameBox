extends RefCounted

# One transparent XZ sprite per nonempty (part, height), batched by rigid joint.
# The zones texture supplies exact part ids. A joint may share a layer with others.
var originals=[]
var sprites=[]
var mats=[]
var levels=0
var count=0
var occupied=0
var stacked=true
var spread=0.
var cut=155
var top=0
var regions=[]

func mount(hero, blade_name=""):
 var info=JSON.parse_string(FileAccess.get_file_as_string("res://parts.json"))
 var colors=load("res://layers.png")
 var masks=load("res://zones.png")
 var data=masks.get_image()
 if data.is_compressed():data.decompress()
 data.convert(Image.FORMAT_RGBA8)
 var ids=data.get_data()
 var width=data.get_width()
 var height=data.get_height()
 var tile=int(info.tile)
 var cols=int(info.cols)
 assert(width==tile*cols and colors.get_size()==masks.get_size())
 var slices=[]
 for part in info.parts:slices.append([])
 for y in int(info.H):
  var tx=y%cols*tile
  var ty=floori(float(y)/cols)*tile
  var bounds={}
  for z in tile:
   var address=((ty+z)*width+tx)*4
   for x in tile:
    var k=ids[address+x*4]
    if k==0 or ids[address+x*4+3]==0:continue
    occupied+=1
    if not bounds.has(k):bounds[k]=Rect2i(x,z,0,0)
    bounds[k]=bounds[k].expand(Vector2i(x,z))
  if not bounds.is_empty():
   levels+=1
   top=y
  var whole=Rect2i()
  for id in bounds:
   var rect=bounds[id]
   rect.size+=Vector2i.ONE
   whole=rect if whole.size.x==0 else whole.merge(rect)
   slices[id-1].append([y,rect,Vector2i(tx,ty)])
   count+=1
  whole=whole.grow(4).intersection(Rect2i(0,0,tile,tile))
  whole.position+=Vector2i(tx,ty)
  regions.append(Rect2(whole))
 cut=top
 for part in info.parts:
  var joint=hero.find_child(part.name,true,false)
  var original=joint.get_child(0)
  for child in joint.get_children():
   if child is MeshInstance3D:original=child
  assert(original is MeshInstance3D)
  originals.append(original)
  var pivot=Vector3(part.pivot[0],part.pivot[1],part.pivot[2])
  var surface=SurfaceTool.new()
  surface.begin(Mesh.PRIMITIVE_TRIANGLES)
  for item in slices[int(part.id)-1]:
   var y=item[0]
   var rect=item[1]
   for corner in [0,1,2,0,2,3]:
    var x=rect.end.x if corner==1 or corner==2 else rect.position.x
    var z=rect.end.y if corner>=2 else rect.position.y
    var pixel=Vector2(x,z)+Vector2(item[2])
    surface.set_uv(pixel/Vector2(width,height))
    surface.set_uv2(Vector2(y,0))
    surface.set_normal(Vector3.UP)
    surface.add_vertex(Vector3(x-info.ox-.5,y,info.oz-z+.5)-pivot)
  var geometry=surface.commit()
  var mat=ShaderMaterial.new()
  mat.shader=preload("res://slices.gdshader")
  mat.set_shader_parameter("atlas",colors)
  mat.set_shader_parameter("zones",masks)
  mat.set_shader_parameter("part",float(part.id))
  mat.set_shader_parameter("blade",part.name==blade_name)
  mats.append(mat)
  # Re-sample the same image at fractional offsets to seal subpixel seams on shallow views.
  var stack=MultiMesh.new()
  stack.transform_format=MultiMesh.TRANSFORM_3D
  stack.mesh=geometry
  stack.instance_count=5
  for i in 5:stack.set_instance_transform(i,Transform3D(Basis.IDENTITY,Vector3.UP*((i-2)/5.)))
  var inst=MultiMeshInstance3D.new()
  inst.name=part.name+"Layers"
  inst.multimesh=stack
  inst.material_override=mat
  inst.extra_cull_margin=8
  joint.add_child(inst)
  sprites.append(inst)
 show_stack(true)
 print("SLICE DATA ",levels," occupied heights / ",info.H," slots | ",count," sprites | ",occupied," pixels | ",mats.size()," joints")
func show_stack(active):
 stacked=active
 for item in originals:item.visible=not active
 for item in sprites:item.visible=active
func update(time):
 for mat in mats:
  mat.set_shader_parameter("phase",time)
  mat.set_shader_parameter("spread",spread)
  mat.set_shader_parameter("cut",float(cut))
