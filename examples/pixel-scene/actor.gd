extends SceneTree
# Each column is one vertical strip of aligned poses. No implicit mirroring.
const ORDER = ["front", "front_right", "right", "back_right", "back", "back_left", "left", "front_left"]

func merge(strips, height):
    var size = strips[0].get_size()
    if height <= 0 or size.y % height != 0: return null
    var atlas = Image.create(size.x * 8, size.y, false, Image.FORMAT_RGBA8)
    for d in 8:
        var strip = strips[d]
        if strip.get_size() != size: return null
        strip.convert(Image.FORMAT_RGBA8)
        for y in range(0, size.y, height):
            if strip.get_region(Rect2i(0,y,size.x,height)).is_invisible():
                push_error("Empty frame in %s at row %d" % [ORDER[d], y/height])
                return null
        atlas.blit_rect(strip, Rect2i(Vector2i.ZERO, size), Vector2i(d*size.x, 0))
    return atlas

func _init():
    quit(1)
    var args = OS.get_cmdline_user_args()
    var strips = []
    if args == PackedStringArray(["check"]):
        var original = Image.load_from_file("viewer/sample/eight.png")
        original.convert(Image.FORMAT_RGBA8)
        var size = Vector2i(original.get_width() / 8, original.get_height())
        for d in 8:
            strips.append(original.get_region(Rect2i(d*size.x,0,size.x,size.y)))
        var spec = JSON.parse_string(FileAccess.get_file_as_string("viewer/sample/scene.json"))
        var result = merge(strips, int(spec.actor.cell[1]))
        if result == null or result.get_data() != original.get_data(): return
        print("PASS RGBA round trip: 8 directions x 25 poses")
        quit(0)
        return
    if args.size() != 3 or FileAccess.file_exists(args[2]):
        push_error("Expected strip-folder cell-height new-output.png")
        return
    for name in ORDER:
        var path = args[0].path_join(name+".png")
        if not FileAccess.file_exists(path):
            push_error("Missing "+path)
            return
        strips.append(Image.load_from_file(path))
    var atlas = merge(strips, int(args[1]))
    if atlas == null or atlas.save_png(args[2]) != OK:
        push_error("Check strip sizes, frame height and destination")
        return
    print("Packed ", atlas.get_size())
    quit(0)
