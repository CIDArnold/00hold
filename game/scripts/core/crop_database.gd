extends RefCounted
class_name CropDatabase
## 作物配置表加载器。只负责"把 data/crops.tsv 读成可查询的数据"，不含任何游戏规则。
##
## 设计约定（见 CONTRIBUTING.md 第 4 条"数据驱动"）：
##   - 加新作物只改 data/crops.tsv，不改任何 .gd 文件
##   - 本类不依赖场景树、不依赖节点，可被单元测试直接 new 出来使用
##   - 不调用 push_error：规则层把失败原因放进 last_error，由界面层决定如何提示。
##     这样"报了什么错"本身也能被测试断言。

const CROPS_FILE := "res://data/crops.tsv"
const SEPARATOR := "|"
const SEASONS := ["spring", "summer", "autumn", "winter"]


## 单种作物的配置。所有字段带类型，不用 Dictionary 传递以免拼错键名。
class Crop:
	var id: StringName
	var display_name: String
	var seasons: PackedStringArray
	var growth_days: int
	var seed_price: int
	var sell_price: int

	func grows_in(season: String) -> bool:
		return seasons.has(season)


var _crops: Dictionary = {}

## 最近一次 load_from_file 失败的原因；成功时为空字符串。
var last_error: String = ""


## 读取配置表。文件缺失或某一行格式非法时返回 false，原因见 last_error。
func load_from_file(path: String = CROPS_FILE) -> bool:
	_crops.clear()
	last_error = ""
	if not FileAccess.file_exists(path):
		return _fail("找不到配置表 %s" % path)
	var file := FileAccess.open(path, FileAccess.READ)
	var line_number := 0
	while not file.eof_reached():
		var line := file.get_line()
		line_number += 1
		var stripped := line.strip_edges()
		# 空行、注释行、表头行直接跳过
		if stripped.is_empty() or stripped.begins_with("#") or stripped.begins_with("id"):
			continue
		if not _parse_line(stripped):
			return _fail("第 %d 行格式非法（或数值不合法）: %s" % [line_number, stripped])
	if _crops.is_empty():
		return _fail("配置表里没有任何作物: %s" % path)
	return true


func _parse_line(line: String) -> bool:
	var parts := line.split(SEPARATOR, false)
	if parts.size() != 6:
		return false
	for i in parts.size():
		parts[i] = parts[i].strip_edges()
	var crop := Crop.new()
	crop.id = StringName(parts[0])
	if crop.id == &"":
		return false
	crop.display_name = parts[1]
	var season_texts: PackedStringArray = parts[2].split(",", false)
	for season_text in season_texts:
		var trimmed := season_text.strip_edges()
		if not SEASONS.has(trimmed):
			return false
		var _appended: Variant = crop.seasons.append(trimmed)
	if crop.seasons.is_empty():
		return false
	# 数值字段必须是纯数字：int("4abc") 在 GDScript 里会得到 4，所以先校验再转换
	var numeric_columns: Array[String] = [parts[3], parts[4], parts[5]]
	for field in numeric_columns:
		if not field.is_valid_int():
			return false
	crop.growth_days = int(parts[3])
	crop.seed_price = int(parts[4])
	crop.sell_price = int(parts[5])
	# 数值必须为正，且售价高于种子价，否则玩家永远亏钱
	if crop.growth_days <= 0 or crop.seed_price <= 0 or crop.sell_price <= crop.seed_price:
		return false
	if _crops.has(crop.id):
		return false
	_crops[crop.id] = crop
	return true


func get_crop(crop_id: StringName) -> Crop:
	return _crops.get(crop_id)


func has_crop(crop_id: StringName) -> bool:
	return _crops.has(crop_id)


func all_crops() -> Array[Crop]:
	var result: Array[Crop] = []
	for crop: Crop in _crops.values():
		result.append(crop)
	return result


func _fail(reason: String) -> bool:
	last_error = reason
	_crops.clear()
	return false
