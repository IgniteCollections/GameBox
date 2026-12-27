shader_type spatial;
render_mode unshaded, cull_disabled;
varying vec3 world;
uniform float clock;
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 v=fract(sin(vec4(0.,123.,41.,164.)+dot(i,vec2(123.,41.)))*43214.78);
 return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}
void vertex(){world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
 vec2 p=world.xz;
 float t=clock;
 float d=min(length((p+vec2(1.5,0.))*vec2(1.,1.1))-7.55,length(p-vec2(10.,1.6))-3.);
 float w=noise2(p*vec2(1.4,5.)+vec2(t*.42,0.))-.5;
 float a=noise2(p*.42+w*.17);
 vec3 water=mix(vec3(.075,.265,.314),vec3(.195,.486,.482),a);
 water=mix(vec3(.28,.68,.63),water,smoothstep(-.3,3.1,d+.3*w));
 float shadow=min(length((p+vec2(1.9,0.))*vec2(1.,1.13))-7.65,length(p-vec2(9.65,1.6))-3.12);
 water*=mix(.52,1.,smoothstep(-.35,.5,shadow+.18*w));
 float line=fract((d+w*.14+a*.25-t*.24)*1.48);
 water+=vec3(.42,.34,.23)*step(.94,line)*(1.-smoothstep(.0,2.1,d))*smoothstep(.0,.32,d);
 float y=SCREEN_UV.y;
 float sun=exp(-pow(abs(SCREEN_UV.x-.72)*6.,2.));
 float glint=noise2(p*vec2(.95,8.)-vec2(.8*t,.2*t));
 water+=step(.89-.15*sun,glint)*vec3(.52,.38,.21)*(.34+sun);
 water+=vec3(.07,.08,.04)*step(.37,w);
 water=mix(water,vec3(.82,.84,.72),.78*smoothstep(.56,1.04,1.-y));
 water+=vec3(.22,.105,.035)*sun*pow(1.-y,2.);
 ALBEDO=water;
}
