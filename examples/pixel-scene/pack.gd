extends SceneTree
# Each folder contains co-registered Y000.png ... Ynnn.png slices.
# Only nonempty tiles are packed. Missing Y numbers preserve their physical gap.
const TILE = 16
const COLS = 64

func _init():
    var args = OS.get_cmdline_user_args()
    if args.size() != 2:
        push_error("Expected recipe.json and a new destination folder")
        quit(1)
        return
    quit(1)
    var recipe = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
    var target = args[1]
    if DirAccess.dir_exists_absolute(target) or FileAccess.file_exists(target):
        push_error("Choose a fresh output directory")
        return
    if recipe.S <= 0 or recipe.H <= 0 or recipe.objects.is_empty():
        push_error("Positive scale and at least one object required")
        return
    if DirAccess.make_dir_recursive_absolute(target) != OK: return
    var maps = []
    for obj in recipe.objects:
        var folder = args[0].get_base_dir().path_join(obj.folder)
        var result = pack(folder, obj.origin, target, maps.size())
        if result.is_empty():
            push_error("Cannot pack " + folder)
            return
        maps.append(result)
    var world = {"S":recipe.S, "H":recipe.H, "T":TILE, "maps":maps, "group_size":recipe.get("group_size",6)}
    var file = FileAccess.open(target.path_join("world.json"), FileAccess.WRITE)
    if not file: return
    file.store_string(JSON.stringify(world))
    print("Packed ", maps.size(), " objects")
    quit(0)

func pack(folder, origin, target, id):
    var rects = []
    var tiles = []
    var seen = {}
    var size = Vector2i.ZERO
    for name in DirAccess.get_files_at(folder):
        if not name.begins_with("Y") or not name.ends_with(".png"): continue
        var label = name.get_basename().substr(1)
        if not label.is_valid_int() or seen.has(int(label)): return {}
        seen[int(label)] = true
        var image = Image.load_from_file(folder.path_join(name))
        if not image: return {}
        if size == Vector2i.ZERO: size = image.get_size()
        if size != image.get_size(): return {}
        image.convert(Image.FORMAT_RGBA8)
        for z in range(0, size.y, TILE):
            for x in range(0, size.x, TILE):
                var region = Rect2i(x, z, mini(TILE,size.x-x), mini(TILE,size.y-z))
                var tile = image.get_region(region)
                if tile.is_invisible(): continue
                rects.append([x+origin[0], int(label)+origin[1], z+origin[2]])
                tiles.append(tile)
    if tiles.is_empty() or tiles.size() > COLS * 256:
        push_error("Empty object or atlas over 4096px high. Split large objects.")
        return {}
    var atlas = Image.create(COLS*TILE, ceili(float(tiles.size())/COLS)*TILE, false, Image.FORMAT_RGBA8)
    for i in tiles.size():
        var point = Vector2i(i%COLS, floori(float(i)/COLS))*TILE
        atlas.blit_rect(tiles[i], Rect2i(Vector2i.ZERO,tiles[i].get_size()),point)
    var filename = "object%d.png"%id
    if atlas.save_png(target.path_join(filename)) != OK: return {}
    return {"image":filename, "rects":rects}
