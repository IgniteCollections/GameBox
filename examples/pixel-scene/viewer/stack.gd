extends Node3D

var materials = []
var group_size = 6
var levels_per_unit
var max_group = 0

func build(world, folder):
    levels_per_unit = world.H
    var tile = int(world.T)
    group_size = world.get("group_size", 6)
    if tile <= 0 or world.S <= 0 or world.H <= 0 or group_size <= 0 or world.maps.is_empty():
        return false
    for part in world.maps:
        var tex = load(folder.path_join(part.image))
        if not tex or tex.get_width() % tile or tex.get_height() % tile:
            return false
        var cols = tex.get_width() / tile
        if part.rects.is_empty() or part.rects.size() > cols * (tex.get_height() / tile):
            return false
        var surface = SurfaceTool.new()
        surface.begin(Mesh.PRIMITIVE_TRIANGLES)
        for i in part.rects.size():
            var r = part.rects[i]
            max_group = maxf(max_group, absf(floor(r[1] / group_size)))
            var origin = Vector2(i % cols, floori(float(i) / cols)) * tile
            for corner in [0, 1, 2, 0, 2, 3]:
                var x = tile if corner in [1, 2] else 0
                var z = tile if corner >= 2 else 0
                surface.set_uv((origin + Vector2(x, z)) / Vector2(tex.get_size()))
                surface.set_uv2(Vector2(r[1], 0))
                surface.add_vertex(Vector3((r[0]+x-0.5)/world.S, r[1]/world.H, (r[2]+z-0.5)/world.S))
        var mat = ShaderMaterial.new()
        mat.shader = preload("res://stack.gdshader")
        mat.set_shader_parameter("atlas", tex)
        mat.set_shader_parameter("group_size", float(group_size))
        materials.append(mat)
        # Five copies of the same horizontal sprite seal seams at shallow angles.
        var batch = MultiMesh.new()
        batch.transform_format = MultiMesh.TRANSFORM_3D
        batch.mesh = surface.commit()
        batch.instance_count = 5
        for j in 5:
            var y = (j - 2.0) / (5 * world.H)
            batch.set_instance_transform(j, Transform3D(Basis.IDENTITY, Vector3.UP * y))
        var item = MultiMeshInstance3D.new()
        item.multimesh = batch
        item.material_override = mat
        item.extra_cull_margin = (max_group + 1) * group_size / world.H
        item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        add_child(item)
    return true

func separate(gap):
    for mat in materials:
        mat.set_shader_parameter("gap", gap)
