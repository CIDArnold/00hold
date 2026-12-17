extends Node2D
## 赶集场景：村口集市（支线，集日开门）。
##
## 入口：主场景水泥路东头栅栏旁按 M（只有集日能进，见 core/fair.gd）。
## 玩法：走到货郎摊前按 E 把背篓里的萝卜卖掉（Market.sell_all）；
## 走到王婶前按 E 唠一句；走到南边土路按 E 回家。
## 规则全部在 core/，本脚本只负责显示与转发输入。

const TILE := 16
## 广场范围（格子）
const PLAZA := Rect2i(4, 3, 12, 6)
## 货郎摊所在格（两格木桌）与 NPC 站位
const STALL: Array[Vector2i] = [Vector2i(7, 4), Vector2i(8, 4)]
const SELLER_CELL := Vector2i(8, 3)
const AUNT_CELL := Vector2i(11, 4)
## 南边出口（土路）所在范围
const EXIT_RECT := Rect2i(9, 10, 2, 2)
const SPAWN := Vector2i(9, 8)

## 图集列号（与 tiles_index.txt 一致）
const T := {"grass": 0, "dirt": 1, "cement": 2, "weedy": 3, "soil_dry": 4, "soil_wet": 5,
			"wood": 6, "wall": 7, "roof": 8, "water0": 9, "water1": 10, "tree": 11,
			"fence": 12, "well": 13, "crop0": 14, "crop1": 15, "crop2": 16}

var world: Dictionary = {}
var _leaving := false

@onready var _ground: TileMapLayer = $Ground
@onready var _player: CharacterBody2D = $Player
@onready var _top: Label = $HUD/TopBar
@onready var _choice: Label = $HUD/Choice
@onready var _bottom: Label = $HUD/BottomBar


func _ready() -> void:
	world = GameSave.new_empty_world(8)
	var crops: CropDatabase = world["crops"]
	if crops == null or not crops.load_from_file():
		push_error("作物配置表加载失败")
		_top.text = "配置表加载失败，请反馈给开发者"
		set_process(false)
		set_physics_process(false)
		return
	world["market"] = Market.new(crops)
	var _loaded: bool = GameSave.load_game(world, "user://save_1.json")
	_build_plaza()
	_update_hud()
	_show_choice("集上人真多。走到货郎摊（木桌）前按 E 卖萝卜，或者找王婶唠两句")


func _build_plaza() -> void:
	for y in 12:
		for x in 20:
			var cell := Vector2i(x, y)
			var tile: int = T["grass"]
			if PLAZA.has_point(cell):
				tile = T["dirt"]
			elif EXIT_RECT.has_point(cell):
				tile = T["dirt"]
			elif cell.x == 2 and y >= 3 and y <= 8:
				tile = T["tree"]
			elif cell.x == 17 and y >= 3 and y <= 8:
				tile = T["tree"]
			_ground.set_cell(cell, 0, Vector2i(tile, 0))
	for cell: Vector2i in STALL:
		_ground.set_cell(cell, 0, Vector2i(T["wood"], 0))


func _physics_process(_delta: float) -> void:
	var direction := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	_player.velocity = direction * 90.0
	var _slid: bool = _player.move_and_slide()
	var sprite: Sprite2D = $Player/Sprite
	if direction != Vector2.ZERO:
		sprite.frame = (int(Time.get_ticks_msec() / 140.0) % 3)


func _unhandled_input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if key == null or not key.pressed or key.echo:
		return
	match key.keycode:
		KEY_E:
			if _leaving:
				_go_home()
			else:
				_interact()
		KEY_Q:
			_go_home()
		_:
			return


func _player_cell() -> Vector2i:
	return _ground.local_to_map(_ground.to_local(_player.global_position))


func _interact() -> void:
	var cell := _player_cell()
	if (cell - SELLER_CELL).length() <= 2.0:
		_sell()
	elif (cell - AUNT_CELL).length() <= 1.5:
		_talk_aunt()
	elif EXIT_RECT.has_point(cell):
		_go_home()
	else:
		_show_choice("走到货郎摊（木桌）前卖货，或者走到南边土路按 E 回家")


func _sell() -> void:
	var market: Market = world["market"]
	var bag: Backpack = world["backpack"]
	var bank: PiggyBank = world["bank"]
	var sold: int = market.sell_all(&"radish", bag, bank)
	if sold > 0:
		var saved: bool = GameSave.save_game(world, "user://save_1.json")
		_show_choice("货郎称了称：%d 个萝卜，给你 %d 角。%s" % [
			sold, sold * market.price_of(&"radish"), "（已存档）" if saved else "（存档失败）"])
	else:
		_show_choice("货郎翻了翻筐：筐里没有能卖的萝卜。")
	_update_hud()


func _talk_aunt() -> void:
	var bank: PiggyBank = world["bank"]
	if bank.balance > 0:
		_show_choice("王婶：这萝卜水灵！攒了 %d 角啦？存着，别乱花。" % bank.balance)
	else:
		_show_choice("王婶：种地急不得，浇够了水，四天就能拔萝卜。")


func _go_home() -> void:
	var _saved: bool = GameSave.save_game(world, "user://save_1.json")
	var _switched: Error = get_tree().change_scene_to_file("res://scenes/world/Main.tscn")


func _update_hud() -> void:
	var calendar: GameCalendar = world["calendar"]
	var bank: PiggyBank = world["bank"]
	var bag: Backpack = world["backpack"]
	_top.text = "第%d年 %s %d日（集）  存钱罐：%d 角  萝卜×%d" % [
		calendar.year, calendar.season_name(), calendar.day, bank.balance, bag.count_of(&"radish")]
	_bottom.text = "E 卖货/搭话/回家   Q 回村"


func _show_choice(text: String) -> void:
	_choice.text = text
