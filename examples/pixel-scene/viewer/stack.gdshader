shader_type spatial;
render_mode unshaded, cull_disabled;
uniform sampler2D atlas : source_color, filter_nearest, repeat_disable;
uniform float gap;
uniform float group_size;
void vertex() {
    VERTEX.y += floor(UV2.x / group_size) * gap;
}
void fragment() {
    vec4 pixel = texture(atlas, UV);
    if (pixel.a < 0.5) discard;
    ALBEDO = pixel.rgb;
}
