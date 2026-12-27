shader_type spatial;
render_mode unshaded, cull_back;
uniform sampler2D cloth : source_color, filter_nearest, repeat_disable;
uniform sampler2D flow:filter_nearest,repeat_disable;
uniform float blade=0.0;
uniform float phase=0.0;
uniform float strength=1.0;
varying vec3 wpos;
void vertex(){
 wpos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
 vec3 n_obj=texture(flow,UV).rgb*2.-1.;
 vec3 n=normalize(mat3(VIEW_MATRIX)*MODEL_NORMAL_MATRIX*n_obj);
 vec3 albedo=texture(cloth,UV).rgb;
 vec3 light=normalize(vec3(-0.45,0.7,0.60));
 float nl=dot(n,light);
 float bands=0.56+0.17*step(-0.32,nl)+0.22*step(0.1,nl)+0.31*step(0.6,nl);
 vec3 shaded=albedo*bands*mix(vec3(.74,.89,1.08),vec3(1.09,1.0,.87),smoothstep(-.65,.65,nl));
 float gold=step(.45,albedo.r-albedo.b)*step(.28,albedo.g);
 float spec=pow(max(0.,dot(n,normalize(vec3(.5,.78,.36)))),10.);
 shaded+=spec*(vec3(.06,.045,.026)+gold*vec3(.43,.27,.07));
 shaded+=vec3(.115,.067,.034)*step(.86,dot(n,normalize(vec3(.87,.38,-.25))))*smoothstep(.36,1.9,wpos.y);
 float sweep=1.0-smoothstep(.0,.125,abs(wpos.y-mod(phase*1.7,3.4)+.6));
 shaded+=blade*(sweep*vec3(.61,1.0,.91)+vec3(.04,.12,.11));
 ALBEDO=mix(albedo,shaded,strength);
}
