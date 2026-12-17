extends RefCounted
class_name GameSave
## 存档的读写与校验。纯逻辑，不依赖节点。
##
## 存档内容：日历、背包、存钱罐、全部地块，外加一个版本号。
## 三条铁律：
##   1. 任何字段不合法 → 整体拒绝，不改动传入的世界（调用方继续用当前状态）
##   2. 地块数量必须一致——不同地块数的存档互不兼容，防止旧档污染新地图
##   3. 版本号更高 → 拒绝（新档旧读会出错），版本号相同才读

const SCHEMA_VERSION := 1
const DEFAULT_PATH := "user://save_1.json"


static func exists(path: String = DEFAULT_PATH) -> bool:
	return FileAccess.file_exists(path)


## 把一套完整的规则对象写进存档。world 的键见 load_game 的说明。
static func save_game(world: Dictionary, path: String = DEFAULT_PATH) -> bool:
	var plots: Array = world.get("plots", [])
	var plot_dicts: Array = []
	for plot: FarmPlot in plots:
		plot_dicts.append(plot.to_dict())
	# world 是 Dictionary，取出的值类型未知；先 is 确认再用，避免不安全 cast
	var raw_calendar: Variant = world.get("calendar")
	var raw_backpack: Variant = world.get("backpack")
	var raw_bank: Variant = world.get("bank")
	if not (raw_calendar is GameCalendar and raw_backpack is Backpack and raw_bank is PiggyBank):
		return false
	# "确认后取出"的标准写法：赋值给带类型的变量（GDScript 不允许对 Variant 用 as 下转）
	var calendar_obj: GameCalendar = raw_calendar
	var backpack_obj: Backpack = raw_backpack
	var bank_obj: PiggyBank = raw_bank
	var payload := {
		"schema": SCHEMA_VERSION,
		"calendar": calendar_obj.to_dict(),
		"backpack": backpack_obj.to_dict(),
		"bank": bank_obj.to_dict(),
		"plots": plot_dicts,
	}
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return false
	var _stored: Variant = file.store_string(JSON.stringify(payload, "  "))
	file.close()
	return true


## 创建一套全新的世界（新游戏用）。地块数默认 8，和第 1 期的院子一致。
static func new_empty_world(plot_count: int = 8) -> Dictionary:
	var crops := CropDatabase.new()
	var world := {
		"crops": crops,
		"calendar": GameCalendar.new(),
		"backpack": Backpack.new(12),
		"bank": PiggyBank.new(),
		"plots": [],
	}
	var plot_list: Array = world["plots"]
	for _index in plot_count:
		var plot := FarmPlot.new(crops)
		plot_list.append(plot)
	return world


## 读档。成功时把数据写回传入的 world（键：calendar / backpack / bank / plots），
## crops 不从档里读（配置表永远跟代码走），但 plots 的校验需要它。
static func load_game(world: Dictionary, path: String = DEFAULT_PATH) -> bool:
	if not FileAccess.file_exists(path):
		return false
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return false
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if not parsed is Dictionary:
		return false
	var data: Dictionary = parsed

	# 版本：不认识的一律拒绝
	var out: Array = [0]
	if not SaveData.get_int(data, "schema", out):
		return false
	var schema: int = out[0]
	if schema != SCHEMA_VERSION:
		return false

	if not data.has_all(["calendar", "backpack", "bank", "plots"]):
		return false

	# 先全部解析到临时对象，全部成功后才写入 world——保证"要么全成功，要么不动"
	var calendar := GameCalendar.new()
	var calendar_data: Array[Dictionary] = [{}]
	if not SaveData.get_typed_dict(data, "calendar", calendar_data):
		return false
	if not calendar.from_dict(calendar_data[0]):
		return false

	var backpack := Backpack.new(12)
	var backpack_data: Array[Dictionary] = [{}]
	if not SaveData.get_typed_dict(data, "backpack", backpack_data):
		return false
	if not backpack.from_dict(backpack_data[0]):
		return false

	var bank := PiggyBank.new()
	var bank_data: Array[Dictionary] = [{}]
	if not SaveData.get_typed_dict(data, "bank", bank_data):
		return false
	if not bank.from_dict(bank_data[0]):
		return false

	var raw_plots: Variant = data["plots"]
	if not raw_plots is Array:
		return false
	var plot_saves: Array = raw_plots
	var current_plots: Array = world.get("plots", [])
	if plot_saves.size() != current_plots.size():
		return false
	var restored_plots: Array = []
	var raw_crops: Variant = world.get("crops")
	if not raw_crops is CropDatabase:
		return false
	var crops: CropDatabase = raw_crops
	for index: int in plot_saves.size():
		var plot := FarmPlot.new(crops)
		var raw_plot: Variant = plot_saves[index]
		if not raw_plot is Dictionary:
			return false
		var plot_data: Dictionary = raw_plot
		if not plot.from_dict(plot_data):
			return false
		restored_plots.append(plot)

	# 全部通过，一次性写入
	world["calendar"] = calendar
	world["backpack"] = backpack
	world["bank"] = bank
	for index: int in restored_plots.size():
		current_plots[index] = restored_plots[index]
	return true
