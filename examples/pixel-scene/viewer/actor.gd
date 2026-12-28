extends Sprite3D

var clips
var clip = 0
var elapsed = 0.0
var heading
var foot
var effects = []

func configure(data, folder):
    texture = load(folder.path_join(data.image).simplify_path())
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
        if motion.has("durations_ms"):
            if motion.durations_ms.size() != motion.frames.size(): return false
            var total = 0.0
            for ms in motion.durations_ms:
                if ms <= 0: return false
                total += ms
            if not is_equal_approx(total, motion.duration * 1000): return false
        for fx in motion.get("effects", []):
            var sprite = Sprite3D.new()
            add_child(sprite)
            sprite.texture = load(folder.path_join(fx.image).simplify_path())
            if not sprite.texture or fx.frames <= 0 or fx.fps <= 0 or fx.cell.min() <= 0: return false
            sprite.hframes = int(sprite.texture.get_width() / fx.cell[0])
            sprite.vframes = int(sprite.texture.get_height() / fx.cell[1])
            if sprite.hframes * sprite.vframes < fx.frames: return false
            sprite.pixel_size = fx.get("pixel_size", pixel_size)
            sprite.texture_filter = texture_filter
            sprite.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
            sprite.render_priority = 1
            effects.append([motion, fx, sprite])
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
    var time = fposmod(elapsed, motion.duration) if motion.loop else elapsed
    var phase = clampf(time / motion.duration, 0.0, 1.0)
    var i = mini(floori(phase * motion.frames.size()), motion.frames.size() - 1)
    if motion.has("durations_ms"):
        var remaining = time * 1000.0
        i = 0
        while i+1 < motion.frames.size() and remaining >= motion.durations_ms[i]:
            remaining -= motion.durations_ms[i]
            i += 1
    var direction = sector(heading - yaw)
    frame = int(motion.frames[i]) * 8 + direction
    for entry in effects:
        var fx = entry[1]
        var sprite = entry[2]
        var tick = floori((time - fx.start) * fx.fps)
        sprite.visible = entry[0] == motion and tick >= 0 and (fx.loop or tick < fx.frames)
        if sprite.visible:
            sprite.frame = tick % int(fx.frames)
            sprite.flip_h = direction > 4 and fx.get("mirror", true)
            var dx = fx.cell[0] * 0.5 - fx.pivot[0]
            sprite.offset = Vector2(-dx if sprite.flip_h else dx, fx.pivot[1] - fx.cell[1] * 0.5)
