extends Sprite3D

var clips
var clip = 0
var elapsed = 0.0
var heading
var foot

func configure(data, folder):
    texture = load(folder.path_join(data.image))
    var w = int(data.cell[0])
    var h = int(data.cell[1])
    if not texture or w <= 0 or h <= 0 or texture.get_width() != w * 8 or texture.get_height() % h:
        return false
    hframes = 8
    vframes = texture.get_height() / h
    offset = Vector2(w * 0.5 - data.pivot[0], data.pivot[1] - h * 0.5)
    pixel_size = data.pixel_size
    texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
    cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    foot = Vector3(data.position[0], data.position[1], data.position[2])
    heading = deg_to_rad(data.heading)
    clips = data.clips
    var image = texture.get_image()
    if image.is_compressed(): image.decompress()
    var checked = {}
    for motion in clips:
        if motion.duration <= 0 or motion.frames.is_empty(): return false
        for row in motion.frames:
            if row != int(row) or row < 0 or row >= vframes: return false
            if checked.has(row): continue
            for d in 8:
                if image.get_region(Rect2i(d*w, int(row)*h, w, h)).is_invisible():
                    push_error("Empty pose %d, direction %d" % [row, d])
                    return false
            checked[row] = true
    return not clips.is_empty() and pixel_size > 0

static func sector(relative):
    return posmod(floori(relative / (PI / 4) + 0.5), 8)

func play(index):
    clip = index
    elapsed = 0.0

func sample_pose(yaw):
    var motion = clips[clip]
    var phase = elapsed / motion.duration
    phase = fposmod(phase, 1.0) if motion.loop else clampf(phase, 0.0, 1.0)
    var i = mini(floori(phase * motion.frames.size()), motion.frames.size() - 1)
    frame = int(motion.frames[i]) * 8 + sector(heading - yaw)
