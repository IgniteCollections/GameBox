extends Node3D
# Geometry is batched by lighting mode, with vertex colors for the miniature.
const Y=Vector3.UP
const X=Vector3.RIGHT
const Z=Vector3.BACK
const INK="253441"
const PINE="205758"
const GOLD="e7ae5a"
const RED="a63b29"
const WOOD="642f27"
const STONE="aaaf9d"
const IVORY="e9d9b3"
var rgb=PackedColorArray()
var pos=PackedVector3Array()
var normals=PackedVector3Array()
var rng=RandomNumberGenerator.new()
var lights=[]
var blocks=[]
var trees=[]
var sea=ShaderMaterial.new()
func randf2(a,b):return rng.randf_range(a,b)
func pick(list):return list[rng.randi_range(0,list.size()-1)]
func tri(a,b,c,tint,center):
 var n=(b-a).cross(c-a).normalized()
 if n.length_squared()<.01:return
 if n.dot(a-center)<0:
  n=-n
  var t=c
  c=b
  b=t
 for p in [a,c,b]:
  pos.append(p)
  normals.append(n)
  rgb.append(Color(tint))
func quad(a,b,c,d,col,center):
 tri(a,b,c,col,center)
 tri(c,d,a,col,center)
func bake(label,glow=false):
 var mesh=ArrayMesh.new()
 var arrays=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=pos
 arrays[Mesh.ARRAY_COLOR]=rgb
 arrays[Mesh.ARRAY_NORMAL]=normals
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 var m=StandardMaterial3D.new()
 m.vertex_color_use_as_albedo=true
 m.vertex_color_is_srgb=true
 m.roughness=1
 if glow:m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 var inst=MeshInstance3D.new()
 inst.name=label
 inst.mesh=mesh
 inst.material_override=m
 add_child(inst)
 pos=PackedVector3Array()
 rgb=PackedColorArray()
 normals=PackedVector3Array()
 return inst
func box(p,size,color,yaw=0.):
 var x=X.rotated(Y,yaw)*size.x*.5
 var z=Z.rotated(Y,yaw)*size.z*.5
 var y=Y*size.y*.5
 for v in [[x,y,z],[y,z,x],[z,x,y]]:
  for s in [-1,1]:
   var q=p+v[0]*s
   var a=v[1]
   var b=v[2]
   quad(q-a-b,q+a-b,q+a+b,q-a+b,color,p)
func beam(a,b,r,col,end=-1.,sides=8):
 var dir=(b-a).normalized()
 var u=dir.cross(X if abs(dir.x)<.9 else Y).normalized()
 var m=(a+b)*.5
 for i in sides:
  var v=u.rotated(dir,TAU*i/sides)
  var w=u.rotated(dir,TAU*(i+1)/sides)
  var e=end if end>=0 else r
  quad(a+v*r,a+w*r,b+w*e,b+v*e,col,m)
  tri(a,a+v*r,a+w*r,col,m)
  tri(b,b+v*e,b+w*e,col,m)
func rock(p,size,col,n=7):
 var rings=[]
 var bias=randf2(0,2)
 for j in 4:
  var ring=[]
  for i in n:
   var a=TAU*i/n+bias+j*.14
   var r=[.52,1.,.85,.4][j]*randf2(.84,1.13)
   ring.append(p+Vector3(cos(a)*r,[-.82,-.24,.4,.84][j]+randf2(-.12,.12),sin(a)*r)*size)
  rings.append(ring)
 for i in n:
  var k=(i+1)%n
  for j in 3:quad(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],col,p)
  tri(p+Y*size.y,rings[3][i],rings[3][k],col,p)
  tri(p-Y*size.y,rings[0][i],rings[0][k],col,p)
func lamp(p,s=1.):
 beam(p,p+Y*.24*s,.32*s,INK,.23*s,6)
 beam(p+Y*.22*s,p+Y*1.18*s,.14*s,STONE,.105*s,6)
 box(p+Y*1.01*s,Vector3(.54,.1,.54)*s,INK)
 for x in [-1,1]:
  for z in [-1,1]:box(p+Vector3(.18*x,1.25,.18*z)*s,Vector3(.053,.52,.053)*s,WOOD)
 beam(p+Y*1.5*s,p+Y*1.78*s,.48*s,PINE,.085*s,4)
 beam(p+Y*1.78*s,p+Y*1.95*s,.08*s,GOLD,.01*s)
 lights.append([p+Y*1.27*s,Vector3(.36,.42,.36)*s,"ffcc68"])
func tree(p,h,red=true):
 blocks.append([Vector2(p.x,p.z),.54])
 var joint=p+Vector3(-.24,.4,.05)*h
 beam(p-Y*.12,joint,h*.082,"482f2e",h*.055)
 var top=joint+Vector3(.26,.42,.02)*h
 beam(joint,top,h*.058,"442e2b",h*.027)
 for i in 8:
  var a=i*2.4
  var dir=Vector3(cos(a),0,sin(a))
  var start=joint.lerp(top,i/9.)
  var mid=start+dir*h*(.19-.012*i)+Y*h*.035
  var end=mid+dir*h*.086+Y*h*.15
  beam(start,mid,.037*h,"482d27",.023*h,6)
  beam(mid,end,.025*h,WOOD,.012*h,6)
  for j in 4:
   var c=pick(["a92e19","c6391d","e8541e","ef6925","f8932b"] if red else ["174141","245847","347055","42795a"])
   var q=end+Vector3(randf2(-.14,.14),randf2(-.065,.072),randf2(-.13,.13))*h
   rock(q,Vector3(.19,.089,.17)*h,c)
   if j==0:rock(q+Y*h*.068,Vector3(.12,.043,.11)*h,"ffaf39" if red else "779b53")
 rock(top+Y*h*.09,Vector3(.29,.14,.23)*h,"ee6728" if red else "367556")
func island(center,radius,depth):
 var n=60
 for i in n:
  var a=TAU*i/n
  var b=TAU*(i+1)/n
  var a1=Vector3(cos(a)*radius,0,sin(a)*depth)
  var a2=Vector3(cos(b)*radius,0,sin(b)*depth)
  var p=center+a1
  tri(center,p,center+a2,"8da254",center-Y)
  quad(p,center+a2,center+a2-Y*1.5,p-Y*1.5,"466669",center-Y)
  var h=randf2(.42,.83)
  rock(p-Y*.58,Vector3(.68,h,.65)*minf(1,radius/5.),pick(["354f57","627268","6c8076","415f62","899076"]))
  if i%3!=1:
   rock(center+a1*.967,Vector3(.61,.15,.63),pick(["b5b951","687f3a","78974e","a5b556"]))
 for i in int(radius*18):
  var a=randf2(0,TAU)
  var r=randf2(.1,.91)
  rock(center+Vector3(cos(a)*radius*r,-.035,sin(a)*depth*r),Vector3(.61,.055,.38),pick(["758c45","b5b552","99a84d"]),5)
func path(a,b,w):
 var dir=b-a
 var n=ceili(dir.length()/.48)
 var angle=atan2(dir.x,dir.z)
 for i in n:
  var q=a+dir*((i+.5)/n)
  for j in [-1,1]:
   box(q+X.rotated(Y,angle)*(j*w*.25)+Y*randf2(.005,.015),Vector3(w*.49,.055,dir.length()/n-.016),pick(["c1ae8e","c6baa1","a3a692","b9b59e","cec09f"]),angle+randf2(-.02,.02))
func roof_point(p,w,d,t,u,side):
 var x=lerpf(w,w-d+.18,t)
 var z=lerpf(d,.05,t)
 var h=1.45*t*t+.28*t+.63*pow(abs(u),4.)*pow(1.-t,2.)
 if side%2==0:return p+Vector3(x*u,h,z*(1-side))
 return p+Vector3(x*(2-side),h,z*u)
func roof(p,w,d):
 for side in 4:
  var steps=roundi((w if side%2==0 else d)*10)
  for i in steps:
   var u=i*2./steps-1.
   var v=(i+1)*2./steps-1.
   var tile=pick(["1b424b","22505a","274951","275a5b","193845"])
   for j in 5:
    var a=roof_point(p,w,d,j*.2,u,side)
    var b=roof_point(p,w,d,j*.2,v,side)
    var c=roof_point(p,w,d,(j+1)*.2,v,side)
    var e=roof_point(p,w,d,(j+1)*.2,u,side)
    quad(a,b,c,e,tile,(a+b+c+e)*.25-Y)
    quad(a-Y*.07,b-Y*.07,c-Y*.07,e-Y*.07,WOOD,(a+b+c+e)*.25+Y)
    if side%2==0 or j<4:beam(a,e,.039,"3c7372",.036,5)
    if i==0 or i==steps-1:
     var r=a if i==0 else b
     var s=e if i==0 else c
     beam(r+Y*.08,s+Y*.08,.105,INK)
     beam(r+Y*.17,s+Y*.17,.036,GOLD)
    if j==0:
     beam(a-Y*.11,b-Y*.11,.12,RED)
     beam(a-Y*.02,b-Y*.02,.055,GOLD)
     beam(a-Y*.2,b-Y*.2,.035,"efbc68")
     beam(a,a+Y*.07,.06,"43837b",.06,6)
 for sx in [-1,1]:
  for sz in [-1,1]:
   var pt=p+Vector3(sx*w,.67,sz*d)
   var tip=pt+Vector3(sx*.19,.36,sz*.2)
   beam(pt,tip,.145,INK,.055)
   beam(tip,tip+Y*.17,.075,GOLD,.015)
   var q=pt-Vector3(sx*.38,.54,sz*.38)
   beam(q,q-Y*.4,.025,WOOD)
   beam(q-Y*.38,q-Y*.98,.23,"cc3016",.225,10)
   for y in [.37,.98]:beam(q-Y*y,q-Y*(y+.075),.17,GOLD)
   beam(q-Y*1.04,q-Y*1.38,.035,"de3a1b",.065)
   lights.append([q-Y*.66,Vector3(.41,.41,.41),"fc6227"])
 var ridge=p+Y*1.77
 box(ridge,Vector3((w-d+.48)*2,.27,.29),INK)
 box(ridge+Y*.15,Vector3((w-d+.54)*2,.055,.32),GOLD)
 for sx in [-1,1]:
  var a=ridge+X*sx*(w-d+.37)
  beam(a,a+Vector3(.31*sx,.49,0),.15,PINE,.04)
  beam(a+Y*.13,a+Vector3(.31*sx,.55,0),.061,GOLD,.02)
func rail(p,lenx,angle):
 var line=X.rotated(Y,angle)
 var n=ceili(lenx/.76)
 for i in n+1:
  var q=p+line*lenx*(i/float(n)-.5)
  box(q+Y*.34,Vector3(.1,.75,.1),RED,angle)
  box(q+Y*.71,Vector3(.13,.08,.13),GOLD,angle)
 for y in [.17,.55]:
  box(p+Y*y,Vector3(lenx,.1,.1),RED,angle)
 box(p+Y*.61,Vector3(lenx+.1,.055,.12),WOOD,angle)
func pavilion(p):
 box(p+Y*.19,Vector3(6.2,.42,4.85),"868572")
 box(p+Y*.43,Vector3(6.38,.13,5),IVORY)
 for i in 4:box(p+Vector3(0,.055+i*.063,3.33-.24*i),Vector3(2.2,.11+.126*i,.35),IVORY)
 for level in 2:
  var q=p+Y*(.51+level*3.07)
  var w=2.35-level*.61
  var d=1.66-level*.5
  var h=2.39-level*.24
  box(q+Y*h*.48,Vector3(w*2,h,d*2),WOOD)
  if level==1:
   box(q+Y*.08,Vector3(4.86,.21,3.6),RED)
   for s in [-1,1]:
    rail(q+Z*1.75*s+Y*.17,4.8,0)
    rail(q+X*2.4*s+Y*.17,3.45,PI/2)
  for side in 4:
   var angle=side*PI/2.
   var dir=X.rotated(Y,angle)
   var out=Z.rotated(Y,angle)
   var lenx=w if side%2==0 else d
   var mid=q+out*(d if side%2==0 else w)
   var count=3 if side%2==0 else 2
   for j in count:
    var wi=lenx*2/count
    var a=mid+dir*(wi*(j+.5)-lenx)
    var door=level==0 and side==0 and j==1
    var wy=1.24 if !door else 1.07
    lights.append([a+out*.015+Y*wy,Vector3(wi-.14,1.28 if !door else 1.75,.05),"ffd583" if door else "efad59",angle])
    for k in range(-3,4):
     box(a+out*.067+dir*k*wi*.115+Y*wy,Vector3(.036,1.84 if door else 1.34,.06),WOOD,angle)
    for y in [-.62,-.42,.38,.62]:
     box(a+out*.08+Y*(wy+y),Vector3(wi,.055,.065),RED,angle)
    box(a+out*.09+Y*.32,Vector3(wi-.13,.51,.08),RED,angle)
   for j in count+1:
    var a=mid+dir*(lenx*(2.*j/count-1))+out*.11
    beam(a,a+Y*h,.119,RED,.119,10)
    for y in [.12,h-.38,h-.12]:beam(a+Y*y,a+Y*(y+.085),.145,GOLD)
    box(a+Y*(h-.17),Vector3(.52,.145,.5),PINE,angle)
    box(a+Y*(h-.31),Vector3(.34,.13,.36),RED,angle)
   box(mid+Y*(h-.025),Vector3(lenx*2+.7,.19,.55),RED,angle)
   box(mid+Y*(h-.15),Vector3(lenx*2+.73,.047,.59),GOLD,angle)
  roof(q+Y*h,w+1.26,d+1.14)
 for s in [-1,1]:
  rail(p+Vector3(s*2.1,.52,2.32),1.79,0)
  rail(p+Vector3(s*3,.52,0),4.6,PI/2)
  for z in [-2.16,2.16]:
   var a=p+Vector3(s*2.76,.47,z)
   beam(a,a+Y*2.44,.12,RED)
   beam(a,a+Y*.22,.18,INK)
   for y in [.25,2.,2.3]:beam(a+Y*y,a+Y*(y+.07),.14,GOLD)
 var spire=p+Y*7.51
 box(p+Vector3(0,2.58,2.11),Vector3(1.38,.51,.12),GOLD)
 box(p+Vector3(0,2.58,2.18),Vector3(1.3,.44,.04),INK)
 var title=Label3D.new()
 var typeface=SystemFont.new()
 typeface.font_names=PackedStringArray(["KaiTi","Microsoft YaHei UI","Noto Sans CJK SC"])
 title.font=typeface
 title.font_size=64
 title.pixel_size=.0056
 title.outline_size=0
 title.modulate=Color("ffd780")
 title.text="栖霞阁"
 title.position=p+Vector3(0,2.58,2.215)
 add_child(title)
 trees.append([title,title.position,.24])
 beam(spire,spire+Y*.72,.16,GOLD,.015)
 rock(spire+Y*.27,Vector3(.19,.19,.19),GOLD)
func bridge_height(x):
 return .055+.56*sin(PI*clampf((x-4.55)/4.2,0,1))
func bridge():
 for i in 21:
  var x=4.65+i*.2
  box(Vector3(x,bridge_height(x)-.075,1.6),Vector3(.194,.15,1.85),pick(["9b5436","bc7041","ad5d37"]))
 for s in [-1,1]:
  var z=1.6+s*.875
  for i in 8:
   var x=4.55+i*.6
   var p=Vector3(x,bridge_height(x),z)
   beam(p-Y*.27,p+Y*.69,.072,RED)
   beam(p+Y*.69,p+Y*.78,.089,GOLD,.055)
   if i<7:
    var q=Vector3(x+.6,bridge_height(x+.6),z)
    for h in [-.18,.21,.59]:beam(p+Y*h,q+Y*h,.093 if h<0 else .051,WOOD if h<0 else RED)
   if i in [2,5]:beam(p-Y*1.85,p,.11,WOOD)
func build():
 rng.seed=87135
 var plane=MeshInstance3D.new()
 var surface=PlaneMesh.new()
 surface.size=Vector2(240,240)
 plane.mesh=surface
 plane.position.y=-1.01
 sea.shader=load("res://lake.gdshader")
 plane.material_override=sea
 add_child(plane)
 island(Vector3(-1.5,0,0),7.55,6.86)
 island(Vector3(10,0,1.6),3.05,3.)
 var loop=[Vector3(4.7,0,1.6),Vector3(2.45,0,1.6),Vector3(.2,0,3.55),Vector3(-2,0,3.9),Vector3(-5.92,0,2.52),Vector3(-6.94,0,-.24),Vector3(-5.7,0,-3.74),Vector3(-3.45,0,-5.13),Vector3(.8,0,-5.),Vector3(2.55,0,-3.),Vector3(2.45,0,1.6)]
 for i in loop.size()-1:path(loop[i],loop[i+1],1.4)
 path(Vector3(-2,0,3.9),Vector3(-2,0,1.7),1.6)
 path(Vector3(8.62,0,1.6),Vector3(11.25,0,1.6),1.52)
 bridge()
 var shrine=Vector3(10.42,.045,1.6)
 beam(shrine,shrine+Y*.03,1.08,INK,1.08,8)
 beam(shrine+Y*.03,shrine+Y*.04,1.02,GOLD,1.02,8)
 beam(shrine+Y*.04,shrine+Y*.05,.966,PINE,.966,8)
 for i in 8:
  var a=TAU*i/8
  var n=Z.rotated(Y,a)
  for j in 3:
   var c=shrine+Y*.055+n*(.57+j*.115)
   if i & (1<<j):
    for s in [-1,1]:box(c+X.rotated(Y,a)*s*.117,Vector3(.17,.01,.05),GOLD,a)
   else:box(c,Vector3(.4,.01,.05),GOLD,a)
 bake("Stonework")
 for t in [[-7.65,2.5,4.4,true],[-6.85,-4.2,5.1,false],[1.25,-5.66,4.4,true],[4.35,-1.65,3.9,false],[10.8,.3,4.2,true],[-4.6,5.34,1.85,false],[1.8,4.52,2.15,true]]:
  tree(Vector3(t[0],0,t[1]),t[2],t[3])
  trees.append([bake("Maple" if t[3] else "Pine"),Vector3(t[0],t[2]*.78,t[1]),t[2]*.51])
 for l in [[-3.53,2.39],[-.48,2.39],[4.16,.42],[4.16,2.8],[9.16,.53],[9.16,2.7],[-6,-2.45],[-3.26,5.48]]:
  lamp(Vector3(l[0],0,l[1]),.88)
  blocks.append([Vector2(l[0],l[1]),.31])
 for j in 290:
  var a=randf2(0,TAU)
  var r=randf2(5.93,7.29)
  var p=Vector3(-1.5+r*cos(a),.08,.905*r*sin(a))
  if p.x>3.8 and abs(p.z-1.6)<1.25:continue
  if j%4==0:rock(p,Vector3(.35,.28,.31),pick(["567c3f","879e38","aec047"]),6)
  else:
   for k in 3:
    var q=p+Vector3(randf2(-.17,.17),0,randf2(-.17,.17))
    beam(q,q+Vector3(.05,randf2(.15,.4),-.04),.053,pick(["ecb13d","96af51","ffdc87","809a35"]),0,4)
 for j in 220:
  var p=Vector3(randf2(-7,4),.06,randf2(-4,5))
  if (p-Vector3(-1.5,0,0)).length()<6.45:
   box(p,Vector3(.105,.015,.052),pick(["ca4620","f49a2a","ebe091"]),randf2(0,6))
 for j in 30:
  var a=randf2(0,TAU)
  var r=randf2(7.9,9.3)
  var p=Vector3(-1.5+r*cos(a),-.99,r*.94*sin(a))
  if j%3==0:rock(p,Vector3(.62,.64,.61),"526d68")
  else:
   for k in 4:
    var q=p+Vector3(randf2(-.55,.55),randf2(0,.04),randf2(-.55,.55))
    beam(q,q+Y*.018,randf2(.15,.31),pick(["418474","63954f","9ab554"]))
    if k==0:rock(q+Y*.08,Vector3(.15,.12,.13),"fbd3bd",5)
 bake("Autumn")
 pavilion(Vector3(-2,0,-1.5))
 var building=bake("Pavilion")
 for l in lights:box(l[0],l[1],l[2],l[3] if l.size()>3 else 0.)
 var glass=bake("WindowLight",true)
 return [building,glass]
