shader_type spatial;
render_mode unshaded, cull_disabled;
uniform sampler2D atlas:source_color,filter_nearest,repeat_disable;
uniform sampler2D zones:filter_nearest,repeat_disable;
uniform float part;
uniform bool blade;
uniform float phase;
uniform float spread;
uniform float cut=155.;
varying flat float tier;
void vertex(){
 tier=round(UV2.x);
 // Preserve a common height index across joints even when their pivots differ.
 vec3 axis=normalize(MODEL_MATRIX[1].xyz);
 float dot_eye=dot(axis,INV_VIEW_MATRIX[2].xyz);
 vec3 across=normalize(vec3(MODELVIEW_MATRIX[0].z,0.,MODELVIEW_MATRIX[2].z)+vec3(1.e-7,0.,0.));
 float lean=max(.10-abs(dot_eye),0.);
 VERTEX.y-=dot(VERTEX,across)*lean*(dot_eye<0.?-1.:1.);
 VERTEX+=inverse(mat3(MODEL_MATRIX))*vec3(0.,floor(tier/8.)*spread,0.);
}
void fragment(){
 if(tier>cut+.25)discard;
 ivec2 pix=ivec2(UV*vec2(textureSize(atlas,0)));
 vec4 zone=texelFetch(zones,pix,0);
 if(zone.a<.5||abs(zone.r*255.-part)>.48)discard;
 vec3 col=texelFetch(atlas,pix,0).rgb;
 float band=mod(tier,4.);
 float shade=.85+.045*band;
 if(band<.5)shade-=.108;
 vec3 key=normalize(vec3(-.44,.88,.65));
 float x=texelFetch(zones,pix+ivec2(-1,0),0).a-texelFetch(zones,pix+ivec2(1,0),0).a;
 float z=texelFetch(zones,pix+ivec2(0,1),0).a-texelFetch(zones,pix+ivec2(0,-1),0).a;
 vec3 n=normalize(MODEL_NORMAL_MATRIX*vec3(x,.6,z));
 float light=dot(normalize(mat3(VIEW_MATRIX)*n),key);
 vec3 ink=mix(vec3(.73,.85,1.),vec3(1.19,1.09,.98),smoothstep(-.6,.7,light));
 ALBEDO=col*ink*shade*.99;
 if(blade)ALBEDO+=vec3(.07,.21,.21)*(.6+.4*sin(phase*5.+tier*.23));
}
