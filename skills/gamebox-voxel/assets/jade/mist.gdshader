shader_type canvas_item;
uniform sampler2D lake : source_color,filter_nearest;
void fragment(){
 vec2 uv=UV;
 vec3 src=texture(lake,vec2(.18+uv.x*.65,.035+uv.y*.95)).rgb;
 float i=dot(src,vec3(.26,.56,.18));
 vec3 sky=mix(vec3(.048,.145,.207),vec3(.95,.78,.51),smoothstep(-.17,.86,uv.y));
 sky+=vec3(.29,.19,.065)*max(0.,1.-length((uv-vec2(.63,.35))*vec2(1.5,1.))*2.);
 vec2 q=(uv-vec2(.635,.32))*vec2(1.5,1.);
 sky=mix(sky,vec3(1.,.917,.69),1.-step(.194,length(q)));
 vec3 mist=mix(vec3(.04,.14,.195),sky,smoothstep(.10,.93,i));
 mist=mix(mist,vec3(.035,.111,.14),smoothstep(.64,1.08,uv.y)*.93);
 float v=clamp(1.2-length((uv-.5)*vec2(1.4,1.))*.75,.42,1.);
 COLOR=vec4(floor(mist*v*42.)/42.,1.);
}
