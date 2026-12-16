extends RefCounted
class_name FarmPlot
## 单块农田的规则。纯逻辑，不依赖节点、不依赖场景树，可被单元测试直接 new 出来。
##
## 状态机（只能沿箭头方向走，不能跳步）：
##   荒地 UNTILLED --锄地--> 已耕 TILLED --播种--> 生长中 GROWING --浇满 N 天--> 成熟 READY --收获--> 已耕 TILLED
##
## 核心规则：
##   - 只有"当天浇过水"才长一天（growth_days 是浇水天数，不是自然天数）
##   - 换季后，不适季的作物在跨天时枯死，地块退回已耕状态
##   - 播种消耗背包里的种子；收获把产物放进背包。背包满了则收获失败，作物留在地里
##
## 本类不直接改背包，而是通过参数传入的 Backpack 完成存取，这样规则可以被测试替换成任意背包状态。

enum State { UNTILLED, TILLED, GROWING, READY }

## advance_day 的返回值，说明这次跨天发生了什么。
enum DayOutcome { UNCHANGED, UNWATERED, GROWING, WITHERED, READY }

signal state_changed(new_state: State)

var state: State = State.UNTILLED
var crop_id: StringName = &""
var watered_days: int = 0
var watered_today: bool = false

var _crops: CropDatabase


func _init(crops: CropDatabase) -> void:
	_crops = crops


## 锄地。荒地才能锄。
func till() -> bool:
	if state != State.UNTILLED:
		return false
	_set_state(State.TILLED)
	return true


## 播种。要求：地块已耕、作物存在且当季适种、背包里有种子。
func plant(candidate_id: StringName, season: String, backpack: Backpack) -> bool:
	if state != State.TILLED or not _crops.has_crop(candidate_id):
		return false
	var crop: CropDatabase.Crop = _crops.get_crop(candidate_id)
	if not crop.grows_in(season):
		return false
	# 先确认能扣种子，再改状态：失败时不能留下"扣了种子却没种上"的半截结果
	if not backpack.remove_item(&"seed_" + candidate_id, 1):
		return false
	crop_id = candidate_id
	watered_days = 0
	watered_today = false
	_set_state(State.GROWING)
	return true


## 浇水。只有生长中的地块需要浇，重复浇不重复计数。
func water() -> bool:
	if state != State.GROWING or watered_today:
		return false
	watered_today = true
	return true


## 跨天结算。返回本次的结果，供上层决定显示"枯死 / 成熟 / 继续生长"。
## rain 表示当天是否下雨（下雨等于全部自动浇过水）。
func advance_day(season: String, rain: bool = false) -> DayOutcome:
	if state != State.GROWING:
		watered_today = false
		return DayOutcome.UNCHANGED
	# 先取出"昨天有没有浇水"再清零，顺序不能反，否则浇水永远不生效
	var was_watered: bool = watered_today
	watered_today = false
	var crop: CropDatabase.Crop = _crops.get_crop(crop_id)
	if not crop.grows_in(season):
		crop_id = &""
		watered_days = 0
		_set_state(State.TILLED)
		return DayOutcome.WITHERED
	if not was_watered and not rain:
		return DayOutcome.UNWATERED
	watered_days += 1
	if watered_days >= crop.growth_days:
		_set_state(State.READY)
		return DayOutcome.READY
	return DayOutcome.GROWING


## 收获。成熟地块把产物放进背包；背包放不下则失败且保持成熟。返回收获数量。
func harvest(backpack: Backpack) -> int:
	if state != State.READY:
		return 0
	var crop: CropDatabase.Crop = _crops.get_crop(crop_id)
	# 先确认放得下，再改状态：失败时作物要留在地里
	if not backpack.can_add(crop.id, 1):
		return 0
	var added: int = backpack.add_item(crop.id, 1)
	assert(added == 1, "can_add 已确认能放下，这里不应失败")
	crop_id = &""
	watered_days = 0
	_set_state(State.TILLED)
	return added


## 存档用：导出成可 JSON 序列化的字典。
func to_dict() -> Dictionary:
	return {
		"state": state,
		"crop_id": String(crop_id),
		"watered_days": watered_days,
		"watered_today": watered_today,
	}


## 读档用。数据非法时不改动当前状态并返回 false。
func from_dict(data: Dictionary) -> bool:
	var out: Array = [0]
	if not SaveData.get_int_in_range(data, "state", 0, State.READY, out):
		return false
	var loaded_state: int = out[0]
	var crop_text: Array = [""]
	if not SaveData.get_string(data, "crop_id", crop_text):
		return false
	var crop_string: String = crop_text[0]
	var loaded_crop := StringName(crop_string)
	# 状态和作物必须对得上：生长中/成熟必须有作物，荒地/已耕必须没有
	var needs_crop: bool = loaded_state == State.GROWING or loaded_state == State.READY
	if needs_crop != (loaded_crop != &""):
		return false
	if needs_crop and not _crops.has_crop(loaded_crop):
		return false
	if not SaveData.get_int_in_range(data, "watered_days", 0, _max_growth_days(), out):
		return false
	var loaded_days: int = out[0]
	if not SaveData.get_bool(data, "watered_today", out):
		return false
	# 所有字段都校验通过后，才一次性写入
	state = loaded_state as State
	crop_id = loaded_crop
	watered_days = loaded_days
	watered_today = out[0]
	state_changed.emit(state)
	return true


## 配置表里最长的生长天数。读档时用它判断 watered_days 是否离谱。
func _max_growth_days() -> int:
	var longest: int = 0
	for crop in _crops.all_crops():
		longest = maxi(longest, crop.growth_days)
	return maxi(longest, 1)


func _set_state(new_state: State) -> void:
	if state == new_state:
		return
	state = new_state
	state_changed.emit(state)
