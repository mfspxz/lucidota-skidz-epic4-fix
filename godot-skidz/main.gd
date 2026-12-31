extends Node2D
# SkidZ Godot cohesive world: ALL imported art (art/all/), his road/sidewalk
# textures tiled continuous, grounded building rows + shadows, Pokemon-like
# 4-dir animated movement, moving NPCs + bus/taxi traffic. Zero SVG.
const WORLD := Vector2(4096, 2560)
const TILE := 64.0
var tex := {}
var player: Sprite2D
var shadow_p: Polygon2D
var cam: Camera2D
var hud: Label
var toast: Label
var pos := Vector2(2048, 1500)
var facing := "down"
var frame_t := 0.0
var moving := false
var complaints := 0
var npcs: Array = []
var vehicles: Array = []
var solids: Array = []
var demo := false
var demo_t := 0.0
var shots_taken := 0
var rng := RandomNumberGenerator.new()
const H_ROADS := [[320.0, 128.0, "CORDOVA"], [1152.0, 256.0, "EAST HASTINGS"], [1984.0, 128.0, "PENDER"]]
const V_ROADS := [[448.0, 128.0, "ABBOTT"], [1920.0, 256.0, "MAIN ST"], [3200.0, 128.0, "GORE"]]

func T(p: String) -> Texture2D:
	if not tex.has(p):
		var full := "res://art/all/" + p
		if not ResourceLoader.exists(full) and p.ends_with(".png"):
			full = full.trim_suffix(".png") + ".jpg"
		tex[p] = load(full)
	return tex[p]

func _ready() -> void:
	rng.seed = 6969
	demo = "--demo" in OS.get_cmdline_user_args() or "--shot" in OS.get_cmdline_user_args()
	_build_ground()
	_build_buildings()
	_build_parks_furniture()
	_build_npcs()
	_build_vehicles()
	shadow_p = _ellipse(pos + Vector2(0, 52), Vector2(34, 10))
	player = Sprite2D.new()
	player.texture = T("sprites/player_down_0.png")
	player.scale = Vector2.ONE * 1.5
	add_child(player)
	cam = Camera2D.new()
	cam.zoom = Vector2.ONE * 1.45
	cam.position_smoothing_enabled = true
	cam.position_smoothing_speed = 6.0
	cam.limit_left = 0; cam.limit_top = 0
	cam.limit_right = int(WORLD.x); cam.limit_bottom = int(WORLD.y)
	add_child(cam); cam.make_current()
	var layer := CanvasLayer.new(); add_child(layer)
	hud = Label.new(); hud.position = Vector2(16, 10)
	hud.add_theme_font_size_override("font_size", 24)
	hud.add_theme_color_override("font_shadow_color", Color.BLACK)
	hud.add_theme_constant_override("shadow_offset_x", 2)
	hud.add_theme_constant_override("shadow_offset_y", 2)
	hud.text = "SKIDZ ON THE BLOCK — Main & Hastings · WASD move · E complain at Boots · complaints: 0"
	layer.add_child(hud)
	toast = Label.new(); toast.position = Vector2(16, 668)
	toast.add_theme_font_size_override("font_size", 24)
	toast.modulate = Color(1, 0.85, 0.3)
	layer.add_child(toast)

func _tile_rect(path: String, r: Rect2, z: int) -> void:
	var t := T(path)
	if t == null: return
	var x := r.position.x
	while x < r.position.x + r.size.x:
		var y := r.position.y
		while y < r.position.y + r.size.y:
			var s := Sprite2D.new()
			s.texture = t; s.centered = false; s.position = Vector2(x, y); s.z_index = z
			add_child(s)
			y += TILE
		x += TILE

func _rect(r: Rect2, c: Color, z: int) -> Polygon2D:
	var p := Polygon2D.new(); p.color = c; p.z_index = z
	p.polygon = PackedVector2Array([r.position, r.position + Vector2(r.size.x, 0),
		r.position + r.size, r.position + Vector2(0, r.size.y)])
	add_child(p); return p

func _ellipse(at: Vector2, rad: Vector2) -> Polygon2D:
	var pts := PackedVector2Array()
	for i in range(20):
		var a := TAU * i / 20.0
		pts.append(Vector2(cos(a) * rad.x, sin(a) * rad.y))
	var p := Polygon2D.new(); p.polygon = pts; p.position = at
	p.color = Color(0, 0, 0, 0.35); p.z_index = 1
	add_child(p); return p

func _build_ground() -> void:
	_tile_rect("tiles/sidewalk.png", Rect2(0, 0, WORLD.x, WORLD.y), -10)
	for r in H_ROADS:
		_tile_rect("tiles/asphalt.png", Rect2(0, r[0], WORLD.x, r[1]), -9)
		_rect(Rect2(0, r[0] - 6, WORLD.x, 6), Color(0.75, 0.75, 0.72), -8)
		_rect(Rect2(0, r[0] + r[1], WORLD.x, 6), Color(0.75, 0.75, 0.72), -8)
		var cx := 32.0
		while cx < WORLD.x:
			_rect(Rect2(cx, r[0] + r[1] / 2 - 3, 44, 6), Color(0.95, 0.8, 0.25), -8)
			cx += 128.0
		_sign(r[2], Vector2(2190, r[0] - 26))
	for r in V_ROADS:
		_tile_rect("tiles/asphalt.png", Rect2(r[0], 0, r[1], WORLD.y), -9)
		_rect(Rect2(r[0] - 6, 0, 6, WORLD.y), Color(0.75, 0.75, 0.72), -8)
		_rect(Rect2(r[0] + r[1], 0, 6, WORLD.y), Color(0.75, 0.75, 0.72), -8)
		var cy := 32.0
		while cy < WORLD.y:
			_rect(Rect2(r[0] + r[1] / 2 - 3, cy, 6, 44), Color(0.95, 0.8, 0.25), -8)
			cy += 128.0
		_sign(r[2], Vector2(r[0] + 8, 1126))
	for i in range(6):
		_rect(Rect2(1940 + i * 40, 1164, 24, 60), Color(0.92, 0.92, 0.9, 0.85), -8)
		_rect(Rect2(1940 + i * 40, 1336, 24, 60), Color(0.92, 0.92, 0.9, 0.85), -8)
		_rect(Rect2(1800, 1170 + i * 40, 60, 24), Color(0.92, 0.92, 0.9, 0.85), -8)
		_rect(Rect2(2190, 1170 + i * 40, 60, 24), Color(0.92, 0.92, 0.9, 0.85), -8)
	_tile_rect("tiles/alley.png", Rect2(0, 768, WORLD.x, 64), -9)
	_tile_rect("tiles/alley.png", Rect2(0, 1728, WORLD.x, 64), -9)
	var shops := ["tiles/shop_bar.png", "tiles/shop_bodega.png", "tiles/shop_hotel.png", "tiles/shop_pharmacy.png"]
	var sx := 128.0; var si := 0
	while sx < WORLD.x - 128:
		if sx < 1850 or sx > 2250:
			_tile_rect(shops[si % 4], Rect2(sx, 1088, 128, 64), -8)
			_tile_rect(shops[(si + 2) % 4], Rect2(sx, 1408, 128, 64), -8)
			si += 1
		sx += 256.0

func _sign(t: String, at: Vector2) -> void:
	_rect(Rect2(at.x - 4, at.y - 4, t.length() * 13 + 16, 30), Color(0.05, 0.35, 0.2), 3)
	var l := Label.new(); l.text = t; l.position = at; l.z_index = 4
	l.add_theme_font_size_override("font_size", 20); l.modulate = Color.WHITE
	add_child(l)

func _building_files() -> Array:
	var out: Array = []
	var d := DirAccess.open("res://art/all/buildings")
	if d:
		for f in d.get_files():
			if f.ends_with(".png") or f.ends_with(".jpg"): out.append(f)
	out.sort()
	return out

func _facade(file: String, base_x: float, base_y: float, w: float, h: float) -> void:
	var t := T("buildings/" + file)
	if t == null: return
	_rect(Rect2(base_x + 10, base_y - 14, w, 18), Color(0, 0, 0, 0.4), 2)
	var s := Sprite2D.new(); s.texture = t
	var ts := t.get_size()
	var region_h := minf(ts.y, ts.x * (h / w))
	s.region_enabled = true
	s.region_rect = Rect2(0, ts.y - region_h, ts.x, region_h)
	s.scale = Vector2(w / ts.x, h / region_h)
	s.centered = false
	s.position = Vector2(base_x, base_y - h)
	s.z_index = int(base_y)
	add_child(s)
	_rect(Rect2(base_x, base_y - 4, w, 4), Color(0.2, 0.2, 0.22), int(base_y) + 1)
	solids.append(Rect2(base_x, base_y - h, w, h))

func _row(files: Array, idx: Array, x0: float, x1: float, base_y: float, h: float) -> void:
	var x := x0
	while x < x1 - 180:
		var w: float = [192.0, 256.0, 320.0][idx[0] % 3]
		if x + w > x1: w = x1 - x
		_facade(files[idx[0] % files.size()], x, base_y, w, h + float((idx[0] * 37) % 96))
		idx[0] += 1
		x += w

func _build_buildings() -> void:
	var files := _building_files()
	if files.is_empty(): return
	var idx := [0]
	_row(files, idx, 0, 1920, 1088, 448)
	_row(files, idx, 2176, 4096, 1088, 448)
	_row(files, idx, 0, 1408, 1792, 384)
	_row(files, idx, 2688, 4096, 1792, 384)
	_row(files, idx, 0, 1920, 320, 320)
	_row(files, idx, 2176, 4096, 320, 320)
	_row(files, idx, 0, 1920, 1984, 320)
	_row(files, idx, 2176, 4096, 1984, 320)
	_facade("carnegie-wide.png", 2176, 1088, 448, 420)
	_facade("balmoral.png", 1600, 1088, 320, 512)
	_facade("astoria.png", 1280, 1088, 320, 448)
	_facade("rickshaw.png", 2688, 1792, 320, 448)

func _build_parks_furniture() -> void:
	for spec in [[2240.0, 1472.0, "parks/pigeon.png"], [1408.0, 1472.0, "parks/oppenheimer.png"]]:
		_tile_rect("tiles/pigeon_grass.png", Rect2(spec[0], spec[1], 448, 320), -8)
		var t := T(spec[2])
		if t:
			var s := Sprite2D.new(); s.texture = t; s.centered = false
			s.position = Vector2(spec[0] + 64, spec[1] + 32)
			s.scale = Vector2.ONE * (320.0 / t.get_size().x)
			s.z_index = int(spec[1]) + 200
			add_child(s)
	var furn := ["lamp", "bench", "dumpster", "hydrant", "newsbox", "cone", "cart", "vending", "barricade", "pole"]
	var fx := 160.0; var fi := 0
	while fx < WORLD.x - 80:
		if fx < 1880 or fx > 2220:
			for fy in [1104.0, 1440.0]:
				var t := T("furniture/%s.png" % furn[fi % furn.size()])
				if t:
					_ellipse(Vector2(fx + 16, fy + 44), Vector2(22, 6))
					var s := Sprite2D.new(); s.texture = t; s.centered = false
					s.position = Vector2(fx, fy - t.get_size().y * 0.55 + 44)
					s.scale = Vector2.ONE * 0.55; s.z_index = int(fy) + 50
					add_child(s)
				fi += 1
		fx += 320.0
	_ellipse(Vector2(2260, 1130), Vector2(36, 10))
	var boots := Sprite2D.new(); boots.texture = T("sprites/grandma_down_0.png")
	boots.position = Vector2(2260, 1080); boots.scale = Vector2.ONE * 1.5
	boots.z_index = 1130; add_child(boots)
	_sign("BOOTS COMPLAINTS DEPT — E, she BEGS you", Vector2(2180, 990))

func _build_npcs() -> void:
	var kinds := ["grandma", "cop", "down", "rock", "side"]
	var tints := [Color.WHITE, Color(1, 0.85, 0.85), Color(0.85, 0.9, 1), Color(0.9, 1, 0.88), Color(1, 0.95, 0.8)]
	for i in range(28):
		var kind: String = kinds[i % kinds.size()]
		var s := Sprite2D.new()
		s.texture = T("sprites/%s_down_0.png" % kind)
		s.scale = Vector2.ONE * 1.35; s.modulate = tints[i % tints.size()]
		add_child(s)
		var lane_y: float = [1120.0, 1440.0, 480.0, 2160.0][i % 4]
		var start := Vector2(rng.randf_range(120, 3980), lane_y)
		var sh := _ellipse(start + Vector2(0, 50), Vector2(30, 9))
		npcs.append({s = s, sh = sh, kind = kind, p = start,
			dir = 1.0 if i % 2 == 0 else -1.0, speed = rng.randf_range(55, 115),
			phase = rng.randf() * TAU})

func _build_vehicles() -> void:
	var specs := [
		["sprites/bus_R5.png", Vector2(-400, 1210), Vector2(190, 0), 0.85],
		["sprites/bus_20.png", Vector2(4400, 1330), Vector2(-170, 0), 0.85],
		["sprites/car_taxi.png", Vector2(800, 1330), Vector2(-230, 0), 0.8],
		["sprites/car_sedan.png", Vector2(3000, 1210), Vector2(240, 0), 0.8],
		["sprites/bike.png", Vector2(1200, 1440), Vector2(150, 0), 0.7],
	]
	for sp in specs:
		var t := T(sp[0])
		if t == null: continue
		var s := Sprite2D.new(); s.texture = t; s.position = sp[1]
		s.scale = Vector2.ONE * sp[3]
		if sp[2].x < 0: s.flip_h = true
		s.z_index = int(sp[1].y) + 60
		add_child(s)
		vehicles.append({s = s, v = sp[2]})

func _process(delta: float) -> void:
	var v := Vector2.ZERO
	if demo:
		demo_t += delta
		var seg := int(demo_t / 2.2) % 4
		v = [Vector2.RIGHT, Vector2.UP, Vector2.LEFT, Vector2.DOWN][seg]
		if demo_t > 1.0 and shots_taken < 4 and demo_t > 1.0 + shots_taken * 2.2:
			_capture(shots_taken); shots_taken += 1
		if demo_t > 10.5:
			_capture(4)
			print("DEMO DONE pos=", pos, " complaints=", complaints)
			get_tree().quit()
	else:
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): v.x -= 1
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): v.x += 1
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): v.y -= 1
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): v.y += 1
		if absf(v.x) > 0 and absf(v.y) > 0: v.y = 0
	moving = v != Vector2.ZERO
	if moving:
		facing = "right" if v.x > 0 else "left" if v.x < 0 else "down" if v.y > 0 else "up"
		var next := pos + v * 280.0 * delta
		next.x = clampf(next.x, 48, WORLD.x - 48)
		next.y = clampf(next.y, 80, WORLD.y - 48)
		var blocked := false
		for r in solids:
			if r.grow(-6).has_point(next + Vector2(0, 40)): blocked = true; break
		if not blocked: pos = next
		frame_t += delta
	var fr := int(frame_t * 6.0) % 2 if moving else 0
	player.texture = T("sprites/player_%s_%d.png" % [facing, fr])
	player.position = pos + Vector2(0, -6.0 * absf(sin(frame_t * 12.0)) if moving else 0)
	player.z_index = int(pos.y) + 60
	shadow_p.position = pos + Vector2(0, 52)
	cam.position = pos
	for n in npcs:
		n.p.x += n.dir * n.speed * delta
		if n.p.x > 4040: n.dir = -1.0
		if n.p.x < 60: n.dir = 1.0
		n.phase += delta * 8.0
		var dir_name := "right" if n.dir > 0 else "left"
		n.s.texture = T("sprites/%s_%s_0.png" % [n.kind, dir_name])
		n.s.position = n.p + Vector2(0, -4.0 * absf(sin(n.phase)))
		n.s.z_index = int(n.p.y) + 60
		n.sh.position = n.p + Vector2(0, 50)
	for veh in vehicles:
		veh.s.position += veh.v * delta
		if veh.s.position.x > 4600: veh.s.position.x = -500
		if veh.s.position.x < -600: veh.s.position.x = 4500
	if (Input.is_key_pressed(KEY_E) or (demo and demo_t > 5.0 and demo_t < 5.2)) \
			and pos.distance_to(Vector2(2260, 1100)) < 420:
		if toast.text == "":
			complaints += 1
			toast.text = "STAMPED CD-%04d RECEIVED — Boots: PLEASE, another!" % complaints
			hud.text = "SKIDZ ON THE BLOCK — Main & Hastings · WASD move · E complain · complaints: %d" % complaints
	elif not Input.is_key_pressed(KEY_E) and not demo:
		toast.text = ""

func _capture(i: int) -> void:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://../receipts/godot-cohesive"))
	img.save_png("res://../receipts/godot-cohesive/frame-%d.png" % i)
	print("FRAME ", i, " ", img.get_size(), " pos=", pos)
