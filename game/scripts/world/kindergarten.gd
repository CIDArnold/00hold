extends Node2D
## 幼儿园场景：摘要日制度的可玩演示。
##
## 玩法：走进教室，出现当天的事件与 2 个选项，按 1/2 选择；
## 三个事件过后放学，屏幕打出今天的摘要，按 E 回家（回到主场景）。
## 规则全部在 core/kindergarten_day.gd，本脚本只负责显示与转发输入。

const TILE := 16
const ROOM := Rect2i(5, 3, 10, 8)   # 教室范围
const DESKS: Array[Vector2i] = [Vector2i(7, 6), Vector2i(9, 6), Vector2i(11, 6), Vector2i(7, 8), Vector2i(9, 8), Vector2i(11, 8)]

## 图集列号（与 tiles_index.txt 一致）
const T := {"grass": 0, "dirt": 1, "cement": 2, "weedy": 3, "soil_dry": 4, "soil_wet": 5,
			"wood": 6, "wall": 7, "roof": 8, "water0": 9, "water1": 10, "tree": 11,
			"fence": 12, "well": 13, "crop0": 14, "crop1": 15, "crop2": 16}

var world: Dictionary = {}
var day: KindergartenDay

var _pending_event: KindergartenDay.Event = null
var _facing := Vector2.DOWN
var _leaving := false

@onready var _ground: TileMapLayer = $Ground
@onready var _player: CharacterBody2D = $Player
@onready var _sprite: Sprite2D = $Player/Sprite
@onready var _top: Label = $HUD/TopBar
@onready var _choice: Label = $HUD/Choice
@onready var _bottom: Label = $HUD/BottomBar


func _ready() -> void:
	world = GameSave.new_empty_world(8)
	# 先读档再建幼儿园：否则放学回家存档时会把农田和存钱罐一起清空
	var _loaded: bool = GameSave.load_game(world, "user://save_1.json")
	var calendar: GameCalendar = world["calendar"]
	world["kindergarten"] = KindergartenDay.new(calendar)
	day = world["kindergarten"]
	_build_room()
	_update_hud()
	_show_choice("到院里找小伙伴们吧。走到小板凳（木色格子）前按 E 开始今天的事")


func _build_room() -> void:
	for y in 14:
		for x in 20:
			var cell := Vector2i(x, y)
			var tile: int = T["grass"]
			if ROOM.has_point(cell):
				tile = T["wall"] if (cell.x == ROOM.position.x or cell.x == ROOM.end.x - 1
					or cell.y == ROOM.position.y or cell.y == ROOM.end.y - 1) else T["wood"]
			elif DESKS.has(cell):
				tile = T["wood"]
			elif y == 12:
				tile = T["dirt"]
			_ground.set_cell(cell, 0, Vector2i(tile, 0))


func _physics_process(_delta: float) -> void:
	var direction := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	_player.velocity = direction * 90.0
	var _slid: bool = _player.move_and_slide()
	if direction != Vector2.ZERO:
		_facing = direction.normalized()
		_sprite.frame = (int(Time.get_ticks_msec() / 140.0) % 3) + _row_for(_facing) * 3


func _row_for(direction: Vector2) -> int:
	if absf(direction.x) > absf(direction.y):
		return 2 if direction.x > 0 else 1
	return 0 if direction.y > 0 else 3


func _unhandled_input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if key == null or not key.pressed or key.echo:
		return
	match key.keycode:
		KEY_E:
			if _leaving:
				_go_home()
			else:
				_try_event()
		KEY_1:
			_pick(0)
		KEY_2:
			_pick(1)
		_:
			return


func _at_desk() -> bool:
	var cell := _ground.local_to_map(_ground.to_local(_player.global_position))
	var front := cell + Vector2i(_facing.normalized().round())
	return DESKS.has(front) or DESKS.has(cell)


func _try_event() -> void:
	if _pending_event != null:
		return
	if not _at_desk():
		_show_choice("走到小板凳前按 E（老师让你坐好）")
		return
	var event: KindergartenDay.Event = day.next_event()
	if event == null:
		_finish_day()
		return
	_pending_event = event
	var options: String = "【%s】\n" % _who_name(event.who)
	for index in event.choices.size():
		var raw: Variant = event.choices[index]
		var choice: Dictionary = raw
		var text: Variant = choice.get("label", "")
		options += "  %d. %s\n" % [index + 1, str(text)]
	_show_choice(options + "（按 1 / 2 选择）")


func _pick(index: int) -> void:
	if _pending_event == null:
		return
	var line: String = day.resolve(index)
	_pending_event = null
	if day.in_session():
		_show_choice(line + "\n（继续走到小板凳前按 E）")
	else:
		_finish_day()
	_update_hud()


func _finish_day() -> void:
	_leaving = true
	_show_choice("放学了。今天：%s\n\n按 E 回家" % day.summary_text())


func _go_home() -> void:
	# 存档：幼儿园进度与好感度都在 world 里；日历推进一天
	var calendar: GameCalendar = world["calendar"]
	calendar.sleep_to_next_day()
	var _saved: bool = GameSave.save_game(world, "user://save_1.json")
	var _switched: Error = get_tree().change_scene_to_file("res://scenes/world/Main.tscn")


func _who_name(who: StringName) -> String:
	match who:
		&"shuanzhu": return "栓柱"
		&"yamei": return "丫美"
		&"xiuju": return "秀秀"
	return "幼儿园"


func _update_hud() -> void:
	var calendar: GameCalendar = world["calendar"]
	_top.text = "第%d年 %s %d日  幼儿园" % [calendar.year, calendar.season_name(), calendar.day]
	var bonds_text: String = "栓柱 %d / 丫美 %d / 秀秀 %d" % [
		_int_bond(&"shuanzhu"), _int_bond(&"yamei"), _int_bond(&"xiuju")]
	_bottom.text = bonds_text + "   E 互动   1/2 选择"


func _int_bond(who: StringName) -> int:
	var raw: Variant = day.bonds.get(who, 0)
	var value: int = raw
	return value


func _show_choice(text: String) -> void:
	_choice.text = text
