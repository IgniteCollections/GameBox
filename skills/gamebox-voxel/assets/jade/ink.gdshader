shader_type canvas_item;
render_mode unshaded;
void fragment(){
 vec2 px=TEXTURE_PIXEL_SIZE;
 vec4 src=texture(TEXTURE,UV);
 float a=max(max(texture(TEXTURE,UV+vec2(px.x,0)).a,texture(TEXTURE,UV-vec2(px.x,0)).a),
 max(texture(TEXTURE,UV+vec2(0,px.y)).a,texture(TEXTURE,UV-vec2(0,px.y)).a));
 COLOR=mix(vec4(.04,.065,.125,a*.91),src,src.a);
}
