extends Node2D
## 游戏主场景：把规则层（core/）接到画面上。
##
## 分层约定（见 CONTRIBUTING.md）：本脚本只做三件事——
##   ① 初始化规则对象与地图画面
##   ② 把按键翻译成对规则层的调用
##   ③ 把规则层的状态画出来
## 游戏规则本身全部在 core/，本脚本不保存任何"真相"。

const TILE := 16
const FARM_ORIGIN := Vector2i(7, 7)      # 农田左上角（格子坐标）
const FARM_COLUMNS := 4
const FARM_ROWS := 2
const WORLD_SIZE := Vector2i(20, 15)     # 地图尺寸（格子）
const HOUSE_RECT := Rect2i(2, 2, 5, 4)   # 房子占用的格子
const GATE_KINDERGARTEN := Vector2i(8, 6)  # 院门栅栏（按 K 上幼儿园）
const GATE_FAIR := Vector2i(17, 11)        # 村口栅栏（集日按 M 赶集）
const NEAR_GATE := 3.0                     # 离入口这么近时显示引导提示
const MOVE_SPEED := 90.0
const HOURS_PER_SECOND := 0.15           # 游戏内每小时 = 现实约 6.7 秒
const SAVE_PATH := "user://save_1.json"

enum Tool { HOE, SEED, CAN, HAND }
const TOOL_NAMES := {Tool.HOE: "锄头", Tool.SEED: "萝卜种子", Tool.CAN: "水壶", Tool.HAND: "空手"}

## 图集列号（与 assets/art/tiles_index.txt 一致）
const T := {"grass": 0, "dirt": 1, "cement": 2, "weedy": 3, "soil_dry": 4, "soil_wet": 5,
			"wood": 6, "wall": 7, "roof": 8, "water0": 9, "water1": 10, "tree": 11,
			"fence": 12, "well": 13, "crop0": 14, "crop1": 15, "crop2": 16}
const WATER_ANIM_SECONDS := 0.6           # 水面两帧波纹的切换间隔

var world: Dictionary = {}
var tool: int = Tool.HAND

var _hours_per_second: float = HOURS_PER_SECOND
var _facing := Vector2.DOWN
var _water_phase: int = 0
var _water_clock: float = 0.0
var _water_cells: Array[Vector2i] = []

@onready var _ground: TileMapLayer = $Ground
@onready var _player: CharacterBody2D = $Player
@onready var _sprite: Sprite2D = $Player/Sprite
@onready var _top_bar: Label = $HUD/TopBar
@onready var _bottom_bar: Label = $HUD/BottomBar
@onready var _hint: Label = $HUD/Hint
@onready var _guide: Label = $HUD/Guide


func _ready() -> void:
	world = GameSave.new_empty_world(FARM_COLUMNS * FARM_ROWS)
	var crops: CropDatabase = world["crops"]
	if crops == null or not crops.load_from_file():
		# 配置表坏了：锁死一切输入，只显示错误。宁可不能玩，不能闪退。
		push_error("作物配置表加载失败：%s" % (crops.last_error if crops else "crops 对象缺失"))
		_top_bar.text = "配置表加载失败，请反馈给开发者"
		set_process(false)
		set_physics_process(false)
		return
	world["market"] = Market.new(crops)
	var loaded: bool = GameSave.load_game(world, SAVE_PATH)
	if not loaded:
		var bag: Backpack = world["backpack"]
		var added: int = bag.add_item(&"seed_radish", 5)
		assert(added == 5, "新背包应能放下初始种子")
	_build_map()
	_update_hud()
	_show_hint("爷爷：这块地给你耍。按 1 拿锄头，对着地按 E 翻土")


func _process(delta: float) -> void:
	var calendar: GameCalendar = world["calendar"]
	var days: int = calendar.pass_hours(delta * _hours_per_second)
	for _day in days:
		_advance_all_plots()
	_water_clock += delta
	if _water_clock >= WATER_ANIM_SECONDS:
		_water_clock -= WATER_ANIM_SECONDS
		_water_phase = 1 - _water_phase
		_paint_water()
	_update_hud()
	_update_guide()


func _unhandled_input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if key == null or not key.pressed or key.echo:
		return
	match key.keycode:
		KEY_1: tool = Tool.HOE
		KEY_2: tool = Tool.SEED
		KEY_3: tool = Tool.CAN
		KEY_4: tool = Tool.HAND
		KEY_E: _interact()
		KEY_R: _fair_hint()
		KEY_K: _go_kindergarten()
		KEY_M: _go_fair()
		KEY_T: _sleep()
		_:
			return
	_update_hud()


func _physics_process(_delta: float) -> void:
	var direction := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	_player.velocity = direction * MOVE_SPEED
	var _slid: bool = _player.move_and_slide()
	if direction != Vector2.ZERO:
		_facing = direction.normalized()
		# 走路动画：图集 3 列循环，按朝向选行
		_sprite.frame = (int(Time.get_ticks_msec() / 140.0) % 3) + _row_for(_facing) * 3


func _row_for(direction: Vector2) -> int:
	if absf(direction.x) > absf(direction.y):
		return 2 if direction.x > 0 else 1
	return 0 if direction.y > 0 else 3


func _facing_cell() -> Vector2i:
	var player_cell := _ground.local_to_map(_ground.to_local(_player.global_position))
	var offset := Vector2i(_facing.normalized().round())
	return player_cell + offset if _facing != Vector2.ZERO else player_cell


# ---------- 与农田互动 ----------

func _plot_index_at(cell: Vector2i) -> int:
	var local := cell - FARM_ORIGIN
	if local.x < 0 or local.y < 0 or local.x >= FARM_COLUMNS or local.y >= FARM_ROWS:
		return -1
	return local.y * FARM_COLUMNS + local.x


func _interact() -> void:
	var cell := _facing_cell()
	var index := _plot_index_at(cell)
	if index < 0:
		# 面前不是田地时，告诉玩家该怎么站
		_show_hint("这里不是田地。走到田边，让面前的格子对准田（脚下不算）")
		return
	var plot: FarmPlot = world["plots"][index]
	var calendar: GameCalendar = world["calendar"]
	var bag: Backpack = world["backpack"]
	match tool:
		Tool.HOE:
			if plot.till():
				_show_hint("翻好了地。按 2 换种子，再按 E 播种")
			else:
				_show_hint("这块地现在不能锄（只有长草的荒地能锄）")
		Tool.SEED:
			if plot.plant(&"radish", calendar.season_name(), bag):
				_show_hint("种下了萝卜（还剩 %d 颗）。按 3 换水壶浇水" % bag.count_of(&"seed_radish"))
				return
			if plot.state != FarmPlot.State.TILLED:
				_show_hint("要先锄地：按 1 换锄头，对这块地按 E")
				return
			var crops: CropDatabase = _crops_db()
			var radish: CropDatabase.Crop = crops.get_crop(&"radish") if crops else null
			if radish == null:
				_show_hint("配置表异常：找不到萝卜（请把这条反馈发给开发者）")
				return
			if not radish.grows_in(calendar.season_name()):
				_show_hint("现在不是种萝卜的季节（%s）" % calendar.season_name())
				return
			if bag.count_of(&"seed_radish") <= 0:
				_show_hint("种子用完了")
				return
			_show_hint("种不下去")
		Tool.CAN:
			if plot.water():
				_show_hint("浇了水。浇水后的地每天长一点，按 T 睡觉推进")
			else:
				_show_hint("这块地现在不需要浇水")
		Tool.HAND:
			var harvested: int = plot.harvest(bag)
			if harvested > 0:
				_show_hint("收了 %d 个萝卜！集日到村口东头按 M 去集市卖掉（R 看哪天逢集）" % harvested)
			elif plot.state == FarmPlot.State.READY:
				_show_hint("背包放不下了")
			else:
				_show_hint("还没熟（浇水天数不够）")
	_paint_plot(index)
	_update_hud()


## 按 R：告诉玩家今天能不能赶集、怎么去（卖货已挪到村口集市，见 core/fair.gd）。
func _fair_hint() -> void:
	var calendar: GameCalendar = world["calendar"]
	_show_hint(Fair.hint_text(calendar))
	_update_hud()


## 走到村口栅栏旁按 M：集日才开门，去集市卖货。
func _go_fair() -> void:
	var player_cell := _ground.local_to_map(_ground.to_local(_player.global_position))
	if (player_cell - GATE_FAIR).length() > 2.0:
		_show_hint("要走到水泥路东头（村口栅栏）才能去赶集")
		return
	var calendar: GameCalendar = world["calendar"]
	if not Fair.is_fair_day(calendar):
		_show_hint(Fair.hint_text(calendar))
		return
	var _switched: Error = get_tree().change_scene_to_file("res://scenes/world/MarketFair.tscn")


func _sleep() -> void:
	var calendar: GameCalendar = world["calendar"]
	var plots: Array = world["plots"]
	for plot_index: int in plots.size():
		_advance_plot(plot_index)
	calendar.sleep_to_next_day()
	_update_map()
	var saved: bool = GameSave.save_game(world, SAVE_PATH)
	_show_hint("睡了一觉，%s %d 日（%s）" % [
		calendar.season_name(), calendar.day, "已存档" if saved else "存档失败！"])
	_update_hud()


func _advance_all_plots() -> void:
	var plots: Array = world["plots"]
	for plot_index: int in plots.size():
		_advance_plot(plot_index)


func _advance_plot(index: int) -> void:
	var plot: FarmPlot = world["plots"][index]
	var calendar: GameCalendar = world["calendar"]
	var _outcome: FarmPlot.DayOutcome = plot.advance_day(calendar.season_name())
	_paint_plot(index)


# ---------- 地图 ----------

func _build_map() -> void:
	_water_cells.clear()
	for y in WORLD_SIZE.y:
		for x in WORLD_SIZE.x:
			var cell := Vector2i(x, y)
			var tile: int = T["grass"]
			if HOUSE_RECT.has_point(cell):
				tile = T["roof"] if cell.y == HOUSE_RECT.position.y else T["wall"]
			elif y == 11:
				tile = T["cement"]  # 村里的水泥路
			elif y == 12 and x >= 4 and x <= 15:
				tile = T["water0"]  # 小河（两帧波纹由 _paint_water 切换）
				_water_cells.append(cell)
			elif (x == 5 or x == 14) and y >= 4 and y <= 10:
				tile = T["tree"]    # 院外两排树
			elif cell == Vector2i(2, 8):
				tile = T["well"]    # 院角的压水井
			elif cell == GATE_FAIR:
				tile = T["fence"]   # 村口栅栏（赶集入口）
			elif cell == GATE_KINDERGARTEN:
				tile = T["fence"]   # 院门
			elif y == 6 and x >= 7 and x <= 12:
				tile = T["dirt"]    # 院子到路的土路
			_ground.set_cell(cell, 0, Vector2i(tile, 0))
	_update_map()


## 重画全部农田格。
func _update_map() -> void:
	var plots: Array = world["plots"]
	for plot_index: int in plots.size():
		_paint_plot(plot_index)


func _paint_plot(index: int) -> void:
	var plots: Array = world["plots"]
	var plot: FarmPlot = plots[index]
	var cell := FARM_ORIGIN + Vector2i(index % FARM_COLUMNS, index / FARM_COLUMNS)
	var tile: int
	match plot.state:
		FarmPlot.State.UNTILLED:
			tile = T["weedy"]
		FarmPlot.State.TILLED:
			tile = T["soil_dry"]
		FarmPlot.State.GROWING:
			tile = T["crop0"] if plot.watered_days == 0 else T["crop1"]
		FarmPlot.State.READY:
			tile = T["crop2"]
	_ground.set_cell(cell, 0, Vector2i(tile, 0))


## 重画河面（两帧波纹交替）。
func _paint_water() -> void:
	var tile: int = T["water0"] if _water_phase == 0 else T["water1"]
	for cell: Vector2i in _water_cells:
		_ground.set_cell(cell, 0, Vector2i(tile, 0))


# ---------- 界面 ----------

func _crops_db() -> CropDatabase:
	if not world.has("crops"):
		return null
	var value: Variant = world["crops"]
	return value


## 走到院门口按 K：去幼儿园（第 1 期从主场景直接进入摘要日演示）。
func _go_kindergarten() -> void:
	var player_cell := _ground.local_to_map(_ground.to_local(_player.global_position))
	if (player_cell - GATE_KINDERGARTEN).length() > 2.0:
		_show_hint("要走到院门口（木栅栏）才能去幼儿园")
		return
	var _switched: Error = get_tree().change_scene_to_file("res://scenes/world/Kindergarten.tscn")


func _update_hud() -> void:
	var calendar: GameCalendar = world["calendar"]
	var bank: PiggyBank = world["bank"]
	var bag: Backpack = world["backpack"]
	_top_bar.text = "第%d年 %s %d日  %s   存钱罐：%d 角" % [
		calendar.year, calendar.season_name(), calendar.day, calendar.clock_text(), bank.balance]
	_bottom_bar.text = "工具：%s（1-4 换） E 干活 K 门口上幼儿园 M 村口赶集 R 看集日 T 睡觉存档  种子×%d 萝卜×%d" % [
		TOOL_NAMES[tool], bag.count_of(&"seed_radish"), bag.count_of(&"radish")]


## 走近入口时在屏幕上方亮一句引导（不用记快捷键）。
func _update_guide() -> void:
	var player_cell := _ground.local_to_map(_ground.to_local(_player.global_position))
	var calendar: GameCalendar = world["calendar"]
	if (player_cell - GATE_KINDERGARTEN).length() <= NEAR_GATE:
		_guide.text = "院门口：按 K 上幼儿园（找小伙伴们）"
	elif (player_cell - GATE_FAIR).length() <= NEAR_GATE:
		_guide.text = "村口：" + Fair.hint_text(calendar) + "（按 M）"
	elif player_cell == Vector2i(2, 8) or (player_cell - Vector2i(2, 8)).length() <= 1.5:
		_guide.text = "压水井：按 3 拿水壶，E 浇水"
	else:
		_guide.text = ""


func _show_hint(text: String) -> void:
	_hint.text = text
	var timer := get_tree().create_timer(3.0)
	var _connected: Error = timer.timeout.connect(func() -> void:
		if _hint.text == text:
			_hint.text = "")
