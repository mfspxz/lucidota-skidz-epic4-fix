extends Node2D
# SkidZ Godot playable: DTES Main/Hastings, Zack PNG art, WASD move, E interact.
var player: Sprite2D
var cam: Camera2D
var hud: Label
var toast: Label
var pos := Vector2(640, 560)
var complaints := 0
var shot := false
const SPOTS := [
	["balmoral", Vector2(220,300), 0.62, "BALMORAL — EAT PUSSY OR DIE, ask nicely, tip properly"],
	["astoria", Vector2(520,290), 0.62, "ASTORIA"],
	["carnegie-wide", Vector2(900,320), 0.75, "CARNEGIE — Main & Hastings"],
	["rickshaw", Vector2(1180,300), 0.62, "RICKSHAW — FAMATION shrine nearby"],
	["oppenheimer", Vector2(360,760), 0.55, "OPPENHEIMER PARK"],
	["pigeon", Vector2(980,780), 0.55, "PIGEON PARK — counsel resides"],
]

func _ready() -> void:
	# streets: Hastings horizontal, Main vertical (real DTES anchors)
	_rect(Rect2(-400,-200,2400,1400), Color(0.16,0.17,0.20))
	_rect(Rect2(-400,430,2400,150), Color(0.10,0.10,0.12)) # Hastings
	_rect(Rect2(730,-200,150,1400), Color(0.10,0.10,0.12)) # Main
	for i in range(24):
		_rect(Rect2(-380+i*100,500,48,6), Color(0.95,0.8,0.25))
		_rect(Rect2(802,-180+i*60,6,32), Color(0.95,0.8,0.25))
	_label("EAST HASTINGS →", Vector2(60,455), 28, Color(1,0.4,0.8))
	_label("MAIN ST ↓", Vector2(745,40), 28, Color(1,0.4,0.8))
	for s in SPOTS:
		var sp := Sprite2D.new()
		sp.texture = load("res://art/%s.png" % s[0])
		sp.position = s[1]; sp.scale = Vector2.ONE * s[2]
		add_child(sp)
		_label(s[3], s[1] + Vector2(-150, 175), 17, Color.WHITE)
	var bus := Sprite2D.new(); bus.texture = load("res://art/bus.png")
	bus.position = Vector2(420,505); bus.scale = Vector2.ONE*0.7; add_child(bus)
	var grandma := Sprite2D.new(); grandma.texture = load("res://art/npc-grandma.png")
	grandma.position = Vector2(860,600); grandma.scale = Vector2.ONE*0.42; add_child(grandma)
	_label("MISS INFORMATION BOOTS\nCOMPLAINTS DEPT — press E, she BEGS you", Vector2(760,690), 18, Color(1,0.55,0.85))
	player = Sprite2D.new(); player.texture = load("res://art/player.png")
	player.scale = Vector2.ONE*0.45; player.z_index = 10; add_child(player)
	cam = Camera2D.new(); add_child(cam); cam.make_current()
	var layer := CanvasLayer.new(); add_child(layer)
	hud = Label.new(); hud.position = Vector2(16,12); hud.add_theme_font_size_override("font_size",26)
	hud.text = "SKIDZ ON THE BLOCK (Godot)  WASD move · E complain · complaints: 0"
	layer.add_child(hud)
	toast = Label.new(); toast.position = Vector2(16,660); toast.add_theme_font_size_override("font_size",24)
	toast.modulate = Color(1,0.85,0.3); layer.add_child(toast)
	if OS.has_feature("editor") or "--shot" in OS.get_cmdline_user_args():
		await get_tree().create_timer(1.2).timeout
		var img := get_viewport().get_texture().get_image()
		img.save_png("res://../receipts/godot-skidz-screenshot.png")
		print("SHOT SAVED ", img.get_size())
		get_tree().quit()

func _rect(r: Rect2, c: Color) -> void:
	var p := Polygon2D.new(); p.color = c
	p.polygon = PackedVector2Array([r.position, r.position+Vector2(r.size.x,0), r.position+r.size, r.position+Vector2(0,r.size.y)])
	add_child(p)

func _label(t: String, at: Vector2, size: int, c: Color) -> void:
	var l := Label.new(); l.text = t; l.position = at; l.modulate = c
	l.add_theme_font_size_override("font_size", size); l.z_index = 5; add_child(l)

func _process(delta: float) -> void:
	var v := Vector2.ZERO
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): v.x -= 1
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): v.x += 1
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): v.y -= 1
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): v.y += 1
	pos += v.normalized() * 320.0 * delta
	player.position = pos
	cam.position = pos
	if Input.is_key_pressed(KEY_E) and pos.distance_to(Vector2(860,600)) < 190:
		if toast.text == "":
			complaints += 1
			toast.text = "STAMPED CD-%04d RECEIVED — Boots: PLEASE, another!" % complaints
			hud.text = "SKIDZ ON THE BLOCK (Godot)  WASD move · E complain · complaints: %d" % complaints
	elif not Input.is_key_pressed(KEY_E):
		toast.text = ""
