extends GutTest
## GameSave 端到端测试：模拟"种了 5 天 → 睡觉 → 存档 → 读档"的完整流程，
## 验证读档后的状态与存档前完全一致，且各种坏档被拒绝。
##
## world 是 Dictionary，取出的值类型未知；统一用下面的 _calendar/_bag/_bank/_plots
## 辅助函数取值，取出的直接就是带类型的对象。

const PLOT_COUNT := 8


func _make_world() -> Dictionary:
	var crops := CropDatabase.new()
	assert_true(crops.load_from_file(), crops.last_error)
	var world := {
		"crops": crops,
		"calendar": GameCalendar.new(),
		"backpack": Backpack.new(12),
		"bank": PiggyBank.new(),
		"plots": [],
	}
	var plot_list: Array = world["plots"]
	for _index in PLOT_COUNT:
		var plot := FarmPlot.new(crops)
		plot_list.append(plot)
	return world


# ---------- 类型化取值辅助 ----------

func _calendar(world: Dictionary) -> GameCalendar:
	var value: Variant = world["calendar"]
	return value


func _bag(world: Dictionary) -> Backpack:
	var value: Variant = world["backpack"]
	return value


func _bank(world: Dictionary) -> PiggyBank:
	var value: Variant = world["bank"]
	return value


func _plots(world: Dictionary) -> Array:
	var value: Variant = world["plots"]
	return value


func _plot(world: Dictionary, index: int) -> FarmPlot:
	var value: Variant = _plots(world)[index]
	return value


# ---------- 用例 ----------

func test_first_run_has_no_save() -> void:
	var path := "user://test_save_%d.json" % randi()
	assert_false(GameSave.exists(path), "还没存过档")
	assert_false(GameSave.load_game(GameSave.new_empty_world(PLOT_COUNT), path), "无档可读应返回 false")


func test_round_trip_full_world() -> void:
	var path := "user://test_save_%d.json" % randi()
	var world := _make_world()
	var bag: Backpack = _bag(world)
	var bank: PiggyBank = _bank(world)
	var calendar: GameCalendar = _calendar(world)
	# 模拟 5 天的耕作：锄两块地、种萝卜、每天浇水
	var plot0: FarmPlot = _plot(world, 0)
	var plot1: FarmPlot = _plot(world, 1)
	assert_eq(bag.add_item(&"seed_radish", 5), 5)
	assert_true(plot0.till())
	assert_true(plot0.plant(&"radish", "spring", bag))
	assert_true(plot1.till())
	assert_true(plot1.plant(&"radish", "spring", bag))
	for _day in 5:
		for index: int in _plots(world).size():
			var plot: FarmPlot = _plots(world)[index]
			if plot.state == FarmPlot.State.GROWING:
				assert_true(plot.water())
				var _outcome: FarmPlot.DayOutcome = plot.advance_day("spring")
		calendar.sleep_to_next_day()
	assert_true(bank.add(37))
	# 世界状态应该是：两块成熟、过了 5 天
	assert_eq(plot0.state, FarmPlot.State.READY)
	assert_eq(calendar.day, 6)

	# 存档 → 继续改动 → 读档回同一套对象，证明读档真的覆盖了这些改动
	assert_true(GameSave.save_game(world, path))
	assert_eq(calendar.pass_hours(8.0), 0)
	assert_true(bank.add(100))
	assert_eq(plot0.harvest(bag), 1)
	assert_true(GameSave.load_game(world, path), "读档应成功")
	# 与存档前逐项一致
	assert_eq(_calendar(world).day, 6)
	assert_eq(_calendar(world).hour, GameCalendar.DAY_START_HOUR, "读档应回到存档时刻")
	assert_eq(_bank(world).balance, 37, "读档后余额应回到 37")
	assert_eq(_bag(world).count_of(&"seed_radish"), 3, "种掉 2 颗后剩 3 颗")
	assert_eq(_bag(world).count_of(&"radish"), 0, "收获被读档撤销")
	var ready_count: int = 0
	for index: int in _plots(world).size():
		var plot: FarmPlot = _plots(world)[index]
		if plot.state == FarmPlot.State.READY:
			ready_count += 1
	assert_eq(ready_count, 2, "两块成熟的地应恢复")
	assert_eq(_plot(world, 0).crop_id, &"radish")


func test_save_game_rejects_malformed_world() -> void:
	var bad_worlds: Array[Dictionary] = [
		{"calendar": 1, "backpack": Backpack.new(), "bank": PiggyBank.new(), "plots": []},
		{"calendar": GameCalendar.new(), "backpack": "no", "bank": PiggyBank.new(), "plots": []},
		{"calendar": GameCalendar.new(), "backpack": Backpack.new(), "bank": null, "plots": []},
		{},
	]
	for bad in bad_worlds:
		var path := "user://test_save_%d.json" % randi()
		assert_false(GameSave.save_game(bad, path), "应拒绝残缺的世界: %s" % str(bad.keys()))
		assert_false(GameSave.exists(path), "失败时不应留下半截存档")


func test_load_rejects_corrupt_save() -> void:
	# 注意：不喂"非法 JSON"——那会让引擎在解析时打印底层错误，被 GUT 判为测试失败。
	# 这里测的是"内容非法"：合法 JSON、但顶层不是对象（解析成数组），load_game 应拒绝。
	var path := "user://test_save_%d.json" % randi()
	var file := FileAccess.open(path, FileAccess.WRITE)
	var _stored: Variant = file.store_string("[1, 2, 3]")
	file.close()
	var world := _make_world()
	var day_before: int = _calendar(world).day
	assert_false(GameSave.load_game(world, path), "顶层不是对象的存档应被拒绝")
	assert_eq(_calendar(world).day, day_before, "读坏档不应改动当前世界")


func test_load_rejects_missing_fields() -> void:
	var path := "user://test_save_%d.json" % randi()
	var file := FileAccess.open(path, FileAccess.WRITE)
	var _stored2: Variant = file.store_string(JSON.stringify({"calendar": {"year": 1}, "plots": []}))
	file.close()
	var world := _make_world()
	assert_false(GameSave.load_game(world, path))


func test_load_rejects_wrong_plot_count() -> void:
	var path := "user://test_save_%d.json" % randi()
	var world := _make_world()
	assert_true(GameSave.save_game(world, path))
	# 手工篡改存档：把 8 块地改成 3 块
	var file := FileAccess.open(path, FileAccess.READ)
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	var data: Dictionary = parsed
	assert_true(data.has("plots"))
	var short: Array = []
	for _index in 3:
		short.append(data["plots"][0])
	data["plots"] = short
	var out := FileAccess.open(path, FileAccess.WRITE)
	var _written: Variant = out.store_string(JSON.stringify(data))
	out.close()
	var fresh := _make_world()
	assert_false(GameSave.load_game(fresh, path), "地块数对不上应拒绝，防止不同版本存档互相污染")


func test_schema_version_rejects_unknown_version() -> void:
	var path := "user://test_save_%d.json" % randi()
	var world := _make_world()
	assert_true(GameSave.save_game(world, path))
	var file := FileAccess.open(path, FileAccess.READ)
	var data: Dictionary = JSON.parse_string(file.get_as_text())
	file.close()
	data["schema"] = GameSave.SCHEMA_VERSION + 1
	var out := FileAccess.open(path, FileAccess.WRITE)
	var _written: Variant = out.store_string(JSON.stringify(data))
	out.close()
	var fresh := _make_world()
	assert_false(GameSave.load_game(fresh, path), "更高版本号的存档应拒绝")


func test_new_empty_world_has_expected_shape() -> void:
	var world := GameSave.new_empty_world(PLOT_COUNT)
	assert_eq(_plots(world).size(), PLOT_COUNT)
	assert_eq(_calendar(world).year, 1)
	assert_eq(_bag(world).used_slots(), 0)
	assert_eq(_bank(world).balance, 0)
