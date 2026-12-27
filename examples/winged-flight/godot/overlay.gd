extends Node2D
var sk:Skeleton3D
var camera:Camera3D
func _process(_dt):queue_redraw()
func _draw():
	var points=[]
	for i in sk.get_bone_count():
		points.append(camera.unproject_position(sk.to_global(sk.get_bone_global_pose(i).origin)))
	for i in sk.get_bone_count():
		var label=sk.get_bone_name(i)
		var parent=sk.get_bone_parent(i)
		if parent<0 or label.begins_with("Hook") and not label.begins_with("Hook6"):continue
		var web=label.begins_with("Web")
		var color=Color("64fced") if web else Color("ffe097")
		draw_line(points[parent],points[i],Color("151527"),3.5,true)
		draw_line(points[parent],points[i],color,1.4,true)
		draw_circle(points[i],3.8,Color("151527"))
		draw_circle(points[i],2.5,color)
