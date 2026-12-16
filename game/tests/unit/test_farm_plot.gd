extends GutTest
## FarmPlot 的规则测试。覆盖：状态机每一步、失败条件、跨天、换季、存读档。

var _crops: CropDatabase
var _bag: Backpack


func before_each() -> void:
	_crops = CropDatabase.new()
	assert_true(_crops.load_from_file(), "配置表应能正常读取")
	_bag = Backpack.new(12)
	assert_eq(_bag.add_item(&"seed_radish", 10), 10, "测试前的准备：放入 10 颗种子")


## 把一块地锄好并种上萝卜，返回处于"生长中"的地块。
func _make_growing_plot(season: String = "spring") -> FarmPlot:
	var plot := FarmPlot.new(_crops)
	assert_true(plot.till(), "测试前的准备：锄地")
	assert_true(plot.plant(&"radish", season, _bag), "测试前的准备：播种")
	return plot


## 连续浇水并跨天，直到成熟。
func _grow_to_ready(plot: FarmPlot, season: String = "spring") -> void:
	var growth_days: int = _crops.get_crop(plot.crop_id).growth_days
	for _day in growth_days:
		assert_true(plot.water(), "测试前的准备：浇水")
		var _outcome: FarmPlot.DayOutcome = plot.advance_day(season)


# ---------- 锄地 ----------

func test_untilled_plot_can_be_tilled() -> void:
	var plot := FarmPlot.new(_crops)
	assert_eq(plot.state, FarmPlot.State.UNTILLED)
	assert_true(plot.till())
	assert_eq(plot.state, FarmPlot.State.TILLED)


func test_tilling_twice_fails() -> void:
	var plot := FarmPlot.new(_crops)
	assert_true(plot.till())
	assert_false(plot.till(), "已耕的地不能再锄")


# ---------- 播种 ----------

func test_plant_consumes_one_seed() -> void:
	var plot := _make_growing_plot()
	assert_eq(plot.state, FarmPlot.State.GROWING)
	assert_eq(_bag.count_of(&"seed_radish"), 9, "播种应消耗 1 颗种子")


func test_plant_fails_without_tilling() -> void:
	var plot := FarmPlot.new(_crops)
	assert_false(plot.plant(&"radish", "spring", _bag))
	assert_eq(plot.state, FarmPlot.State.UNTILLED, "失败时状态不应改变")
	assert_eq(_bag.count_of(&"seed_radish"), 10, "失败时不应扣种子")


func test_plant_fails_when_out_of_season() -> void:
	var plot := FarmPlot.new(_crops)
	assert_true(plot.till())
	assert_false(plot.plant(&"radish", "winter", _bag), "萝卜不适冬季")
	assert_eq(plot.state, FarmPlot.State.TILLED)
	assert_eq(_bag.count_of(&"seed_radish"), 10)


func test_plant_fails_when_no_seeds() -> void:
	var plot := FarmPlot.new(_crops)
	assert_true(plot.till())
	var empty_bag := Backpack.new(4)
	assert_false(plot.plant(&"radish", "spring", empty_bag))


func test_plant_fails_for_unknown_crop() -> void:
	var plot := FarmPlot.new(_crops)
	assert_true(plot.till())
	assert_false(plot.plant(&"dragon_fruit", "spring", _bag))


# ---------- 浇水与生长 ----------

func test_watering_is_counted_once_per_day() -> void:
	var plot := _make_growing_plot()
	assert_true(plot.water())
	assert_false(plot.water(), "同一天重复浇水不应再次生效")


func test_crop_grows_only_when_watered() -> void:
	var plot := _make_growing_plot()
	var _first: FarmPlot.DayOutcome = plot.advance_day("spring")
	assert_eq(plot.watered_days, 0, "没浇水不生长")
	assert_true(plot.water())
	var _second: FarmPlot.DayOutcome = plot.advance_day("spring")
	assert_eq(plot.watered_days, 1, "浇水后长一天")


func test_rain_counts_as_watering() -> void:
	var plot := _make_growing_plot()
	var _outcome: FarmPlot.DayOutcome = plot.advance_day("spring", true)
	assert_eq(plot.watered_days, 1, "下雨天自动浇水")


func test_crop_is_ready_after_growth_days() -> void:
	var plot := _make_growing_plot()
	var radish: CropDatabase.Crop = _crops.get_crop(&"radish")
	for _day in radish.growth_days:
		assert_eq(plot.state, FarmPlot.State.GROWING)
		assert_true(plot.water())
		var _outcome: FarmPlot.DayOutcome = plot.advance_day("spring")
	assert_eq(plot.state, FarmPlot.State.READY, "萝卜 4 个浇水日后成熟")


func test_advance_day_returns_outcome() -> void:
	var plot := _make_growing_plot()
	assert_eq(plot.advance_day("spring"), FarmPlot.DayOutcome.UNWATERED)
	assert_true(plot.water())
	assert_eq(plot.advance_day("spring"), FarmPlot.DayOutcome.GROWING)


# ---------- 换季 ----------

func test_crop_withers_when_season_changes() -> void:
	var plot := _make_growing_plot()
	assert_true(plot.water())
	assert_eq(plot.advance_day("summer"), FarmPlot.DayOutcome.WITHERED)
	assert_eq(plot.state, FarmPlot.State.TILLED, "春季萝卜在夏天枯死，地块退回已耕")
	assert_eq(plot.crop_id, &"")


# ---------- 收获 ----------

func test_harvest_puts_crop_in_backpack() -> void:
	var plot := _make_growing_plot()
	_grow_to_ready(plot)
	var before: int = _bag.count_of(&"radish")
	assert_eq(plot.harvest(_bag), 1)
	assert_eq(_bag.count_of(&"radish"), before + 1)
	assert_eq(plot.state, FarmPlot.State.TILLED, "收获后回到已耕状态")


func test_harvest_fails_when_not_ready() -> void:
	var plot := _make_growing_plot()
	assert_eq(plot.harvest(_bag), 0, "未成熟不能收获")


func test_harvest_fails_when_backpack_is_full() -> void:
	var plot := _make_growing_plot()
	_grow_to_ready(plot)
	var full_bag := Backpack.new(1)
	assert_eq(full_bag.add_item(&"stone", 5), 5)
	assert_eq(plot.harvest(full_bag), 0, "背包满了收不了")
	assert_eq(plot.state, FarmPlot.State.READY, "收获失败时作物留在地里")


# ---------- 存读档 ----------

func test_save_and_restore_round_trip() -> void:
	var plot := _make_growing_plot()
	assert_true(plot.water())
	var _outcome: FarmPlot.DayOutcome = plot.advance_day("spring")
	var restored := FarmPlot.new(_crops)
	assert_true(restored.from_dict(plot.to_dict()))
	assert_eq(restored.state, plot.state)
	assert_eq(restored.crop_id, plot.crop_id)
	assert_eq(restored.watered_days, plot.watered_days)


func test_restore_rejects_unknown_crop() -> void:
	var plot := FarmPlot.new(_crops)
	var bad: Dictionary = {"state": 2, "crop_id": "ufo_plant", "watered_days": 1, "watered_today": false}
	assert_false(plot.from_dict(bad))
	assert_eq(plot.state, FarmPlot.State.UNTILLED, "读档失败不应改变状态")


func test_restore_rejects_out_of_range_state() -> void:
	var plot := FarmPlot.new(_crops)
	var bad: Dictionary = {"state": 99, "crop_id": "", "watered_days": 0, "watered_today": false}
	assert_false(plot.from_dict(bad))


## 一条"状态是生长中、作物是萝卜、浇了 1 天"的合法存档，作为下面各条拒绝用例的基础。
func _valid_growing_save() -> Dictionary:
	return {"state": FarmPlot.State.GROWING, "crop_id": "radish", "watered_days": 1, "watered_today": true}


func test_restore_rejects_inconsistent_state_and_crop() -> void:
	# 状态和作物必须对得上，否则会出现"生长中但没有作物"这种坏档
	var plot := FarmPlot.new(_crops)
	var with_crop_on_empty_land: Dictionary = _valid_growing_save()
	with_crop_on_empty_land["state"] = FarmPlot.State.UNTILLED
	assert_false(plot.from_dict(with_crop_on_empty_land), "荒地上不该有作物")
	var growing_without_crop: Dictionary = _valid_growing_save()
	growing_without_crop["crop_id"] = ""
	assert_false(plot.from_dict(growing_without_crop), "生长中必须有作物")


func test_restore_rejects_wrong_field_types() -> void:
	var plot := FarmPlot.new(_crops)
	var bad_cases: Array[Dictionary] = [
		{"state": "two", "crop_id": "radish", "watered_days": 1, "watered_today": true},
		{"state": 2, "crop_id": 3, "watered_days": 1, "watered_today": true},
		{"state": 2, "crop_id": "radish", "watered_days": "one", "watered_today": true},
		{"state": 2, "crop_id": "radish", "watered_days": 1.5, "watered_today": true},
		{"state": 2, "crop_id": "radish", "watered_days": 1, "watered_today": "yes"},
		{"state": 2, "crop_id": "radish", "watered_days": 1, "watered_today": 1},
	]
	for bad in bad_cases:
		assert_false(plot.from_dict(bad), "应拒绝: %s" % str(bad))


func test_restore_rejects_missing_fields() -> void:
	var plot := FarmPlot.new(_crops)
	var field_names: Array[String] = ["state", "crop_id", "watered_days", "watered_today"]
	for missing in field_names:
		var partial: Dictionary = _valid_growing_save()
		var _erased: bool = partial.erase(missing)
		assert_false(plot.from_dict(partial), "缺字段 %s 应被拒绝" % missing)


func test_restore_rejects_absurd_watered_days() -> void:
	var plot := FarmPlot.new(_crops)
	var bad: Dictionary = _valid_growing_save()
	bad["watered_days"] = 9999
	assert_false(plot.from_dict(bad), "浇水天数超过任何作物的生长天数，是坏档")


func test_restore_round_trip_through_real_json() -> void:
	var plot := _make_growing_plot()
	assert_true(plot.water())
	var _outcome: FarmPlot.DayOutcome = plot.advance_day("spring")
	var parsed: Variant = JSON.parse_string(JSON.stringify(plot.to_dict()))
	assert_true(parsed is Dictionary, "存档应能变成合法 JSON")
	if not parsed is Dictionary:
		return
	var restored := FarmPlot.new(_crops)
	var data: Dictionary = parsed
	assert_true(restored.from_dict(data))
	assert_eq(restored.state, FarmPlot.State.GROWING)
	assert_eq(restored.crop_id, &"radish")
	assert_eq(restored.watered_days, 1)
	assert_false(restored.watered_today)
