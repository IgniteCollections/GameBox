extends SceneTree

# Recover aligned per-height PNGs and a recipe from packed tiles.
func _init():
    quit(1)
    var args = OS.get_cmdline_user_args()
    if args.size() != 2 or DirAccess.dir_exists_absolute(args[1]):
        push_error("Expected world.json and a new directory")
        return
    var world = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
    var t = int(world.T)
    var recipe = {"S": world.S, "H": world.H, "group_size": world.get("group_size",6), "objects":[]}
    var count = 0
    for i in world.maps.size():
        var part = world.maps[i]
        var source = Image.load_from_file(args[0].get_base_dir().path_join(part.image))
        var cols = source.get_width()/t
        var groups = {}
        var origin = Vector3i(part.rects[0][0],part.rects[0][1],part.rects[0][2])
        var end = origin
        for j in part.rects.size():
            var r = part.rects[j]
            var p = Vector3i(r[0],r[1],r[2])
            origin = origin.min(p)
            end = end.max(p)
            if not groups.has(p.y): groups[p.y] = []
            groups[p.y].append(j)
        var name = "part%02d"%i
        var folder = args[1].path_join(name)
        if DirAccess.make_dir_recursive_absolute(folder) != OK: return
        recipe.objects.append({"folder":name,"origin":[origin.x,origin.y,origin.z]})
        for y in groups:
            var image = Image.create(end.x-origin.x+t,end.z-origin.z+t,false,source.get_format())
            for j in groups[y]:
                var r = part.rects[j]
                var rect = Rect2i((j%cols)*t,(j/cols)*t,t,t)
                image.blit_rect(source,rect,Vector2i(r[0]-origin.x,r[2]-origin.z))
            if image.save_png(folder.path_join("Y%03d.png"%(y-origin.y))) != OK: return
            count += 1
    var file = FileAccess.open(args[1].path_join("recipe.json"),FileAccess.WRITE)
    file.store_string(JSON.stringify(recipe,"  "))
    print("Unpacked ",count," layers")
    quit(0)
