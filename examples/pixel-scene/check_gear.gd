extends SceneTree

# Run from GameBox with --path pointing to a Spiffy Godot export project.
func _initialize():
    create_timer(15.0).timeout.connect(func(): quit(1))
    call_deferred("verify")

func verify():
    var args = OS.get_cmdline_user_args()
    if args.size() != 6 or args[2] == args[4] or args[3] == args[5]:
        push_error("Expected rig.tscn slot_node loadout_A texture_A loadout_B texture_B")
        quit(1)
        return
    var packed = load(args[0])
    if not packed:
        quit(1)
        return
    var rig = packed.instantiate()
    root.add_child(rig)
    var slot = rig.find_child(args[1], true, false)
    if not slot is Sprite2D or not rig.has_method("apply_loadout"):
        push_error("Check the Spiffy rig scene and slot node name")
        quit(1)
        return
    for i in [2, 4, 2]:
        rig.apply_loadout(args[i])
        await process_frame
        var actual = slot.texture.resource_path if slot.texture else ""
        if rig.active_loadout != args[i] or not slot.is_visible_in_tree() or actual != args[i+1]:
            push_error("Loadout %s expected %s, got %s" % [args[i], args[i+1], actual])
            quit(1)
            return
    print("PASS ", args[1], " ", args[2], " -> ", args[4], " -> ", args[2])
    quit()
