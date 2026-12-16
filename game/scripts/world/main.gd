extends Node2D
## 游戏主场景：把"规则对象"和"画面节点"接起来的地方。
##
## 分层约定（见 CONTRIBUTING.md）：
##   - core/ 下的类只管规则，不认识任何节点。本脚本负责创建它们、把玩家的操作翻译成对规则的调用，
##     再根据规则的结果更新画面。
##   - 所有会进存档的数据都来自 core/ 的对象，本脚本不另外保存一份。

const TILE_SIZE := 16
const STARTING_RADISH_SEEDS := 6
const FARM_COLUMNS := 4
const FARM_ROWS := 3
const HOURS_PER_SECOND := 0.05  # 游戏内每小时 = 现实 20 秒

var crops: CropDatabase
var calendar: GameCalendar
var backpack: Backpack
var plots: Array[FarmPlot] = []

var _hours_per_second: float = HOURS_PER_SECOND

@onready var _hud: Label = $HUD/ClockLabel


func _ready() -> void:
	crops = CropDatabase.new()
	if not crops.load_from_file():
		# 界面层负责把规则层的失败提示出来；规则层自己不调用 push_error
		push_error("主场景：作物配置表加载失败：%s" % crops.last_error)
		set_process(false)
		_hud.text = "配置表加载失败，请查看日志"
		return
	calendar = GameCalendar.new()
	backpack = _create_starting_backpack()
	_create_farm(FARM_COLUMNS, FARM_ROWS)
	_update_hud()


func _process(delta: float) -> void:
	var days: int = calendar.pass_hours(delta * _hours_per_second)
	for _day in days:
		_advance_all_plots()
	_update_hud()


func _create_starting_backpack() -> Backpack:
	var bag := Backpack.new(12)
	var added: int = bag.add_item(&"seed_radish", STARTING_RADISH_SEEDS)
	assert(added == STARTING_RADISH_SEEDS, "新背包应能放下全部初始种子")
	return bag


## 创建 rows × columns 块农田，按行主序排列。
func _create_farm(columns: int, rows: int) -> void:
	for _index in columns * rows:
		plots.append(FarmPlot.new(crops))


## 上一次跨天时，枯死和成熟的地块各有多少块。界面层用它提示"有 2 块地熟了"。
var last_withered_count: int = 0
var last_ready_count: int = 0


func _advance_all_plots() -> void:
	var withered: int = 0
	var ready: int = 0
	for plot in plots:
		var outcome: FarmPlot.DayOutcome = plot.advance_day(calendar.season_name())
		match outcome:
			FarmPlot.DayOutcome.WITHERED:
				withered += 1
			FarmPlot.DayOutcome.READY:
				ready += 1
	last_withered_count = withered
	last_ready_count = ready


## 把格子坐标换算成农田序号；不在农田范围内返回 -1。
func plot_index_at(cell: Vector2i, origin: Vector2i) -> int:
	var local: Vector2i = cell - origin
	if local.x < 0 or local.y < 0 or local.x >= FARM_COLUMNS:
		return -1
	var index: int = local.y * FARM_COLUMNS + local.x
	return index if index < plots.size() else -1


static func cell_to_world(cell: Vector2i) -> Vector2:
	return Vector2(cell * TILE_SIZE) + Vector2(TILE_SIZE, TILE_SIZE) * 0.5


func _update_hud() -> void:
	_hud.text = "第%d年 %s %d日  %s" % [calendar.year, calendar.season_name(), calendar.day, calendar.clock_text()]
