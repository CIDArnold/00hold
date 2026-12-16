extends GutTest
## CropDatabase 的规则测试。用真实配置表 + 临时文件覆盖各类非法行。
##
## 这一组测试同时验证两件事：① 非法输入会被拒绝；② 拒绝时 last_error 给出了可读的原因。
## 规则层不调用 push_error，所以"加载失败"不会在测试里产生意外报错。


func _write_temp(rows: Array[String]) -> String:
	var path := "user://test_crops_%d.tsv" % randi()
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		fail_test("无法创建临时文件 %s" % path)
		return path
	for row in rows:
		var _stored: Variant = file.store_string(row + "\n")
	file.close()
	return path


func after_all() -> void:
	var dir := DirAccess.open("user://")
	if dir:
		for file_name in dir.get_files():
			if file_name.begins_with("test_crops_"):
				var _removed: Error = dir.remove(file_name)


## 断言"加载失败且原因包含指定文字"。失败时输出完整原因，方便定位。
func _assert_rejects(rows: Array[String], expected_reason: String) -> void:
	var db := CropDatabase.new()
	var path := _write_temp(rows)
	var ok: bool = db.load_from_file(path)
	assert_false(ok, "应被拒绝，原因: %s" % db.last_error)
	assert_string_contains(db.last_error, expected_reason)
	assert_eq(db.all_crops().size(), 0, "加载失败时不应留下半截数据")


func test_real_config_loads_and_is_valid() -> void:
	var db := CropDatabase.new()
	assert_true(db.load_from_file(), "仓库自带的 crops.tsv 应能通过校验，实际: %s" % db.last_error)
	assert_eq(db.last_error, "")
	assert_gt(db.all_crops().size(), 0)


func test_every_crop_has_unique_id_and_positive_numbers() -> void:
	var db := CropDatabase.new()
	assert_true(db.load_from_file(), db.last_error)
	var seen: Dictionary = {}
	for crop in db.all_crops():
		assert_false(seen.has(crop.id), "id 不应重复: %s" % crop.id)
		seen[crop.id] = true
		assert_gt(crop.growth_days, 0)
		assert_gt(crop.sell_price, crop.seed_price, "%s 售价应高于种子价" % crop.display_name)
		assert_gt(crop.seasons.size(), 0, "%s 至少适种一季" % crop.display_name)
		assert_false(crop.display_name.is_empty())


func test_fields_are_parsed_from_the_real_config() -> void:
	var db := CropDatabase.new()
	assert_true(db.load_from_file(), db.last_error)
	var radish: CropDatabase.Crop = db.get_crop(&"radish")
	assert_eq(radish.display_name, "萝卜")
	assert_eq(radish.growth_days, 4)
	assert_eq(radish.seed_price, 2)
	assert_eq(radish.sell_price, 5)


func test_unknown_crop_is_not_found() -> void:
	var db := CropDatabase.new()
	assert_true(db.load_from_file(), db.last_error)
	assert_false(db.has_crop(&"not_a_crop"))
	assert_null(db.get_crop(&"not_a_crop"))


func test_grows_in_checks_seasons() -> void:
	var db := CropDatabase.new()
	assert_true(db.load_from_file(), db.last_error)
	var radish: CropDatabase.Crop = db.get_crop(&"radish")
	assert_true(radish.grows_in("spring"))
	assert_true(radish.grows_in("autumn"), "萝卜应适种两季")
	assert_false(radish.grows_in("summer"))


# ---------- 以下都是"必须被拒绝"的输入 ----------

func test_missing_file_fails() -> void:
	var db := CropDatabase.new()
	assert_false(db.load_from_file("user://does_not_exist_12345.tsv"))
	assert_string_contains(db.last_error, "找不到配置表")


func test_comments_and_blank_lines_are_skipped() -> void:
	var rows: Array[String] = [
		"# 注释行",
		"",
		"id | name | seasons | growth_days | seed_price | sell_price",
		"radish | 萝卜 | spring | 4 | 2 | 5",
	]
	var path := _write_temp(rows)
	var db := CropDatabase.new()
	assert_true(db.load_from_file(path), db.last_error)
	assert_eq(db.all_crops().size(), 1)


func test_multiple_crops_each_become_one_entry() -> void:
	var rows: Array[String] = [
		"radish | 萝卜 | spring, autumn | 4 | 2 | 5",
		"corn | 玉米 | summer | 8 | 3 | 11",
	]
	var path := _write_temp(rows)
	var db := CropDatabase.new()
	assert_true(db.load_from_file(path), db.last_error)
	assert_eq(db.all_crops().size(), 2)
	assert_true(db.get_crop(&"corn").grows_in("summer"))


func test_rejects_wrong_column_count() -> void:
	var rows: Array[String] = ["radish | 萝卜 | spring | 4 | 2"]
	_assert_rejects(rows, "格式非法")


func test_rejects_unknown_season() -> void:
	var rows: Array[String] = ["radish | 萝卜 | monsoon | 4 | 2 | 5"]
	_assert_rejects(rows, "格式非法")


func test_rejects_no_season() -> void:
	var rows: Array[String] = ["radish | 萝卜 |  | 4 | 2 | 5"]
	_assert_rejects(rows, "格式非法")


func test_rejects_empty_id() -> void:
	var rows: Array[String] = [" | 萝卜 | spring | 4 | 2 | 5"]
	_assert_rejects(rows, "格式非法")


func test_rejects_non_numeric_fields() -> void:
	var chinese: Array[String] = ["radish | 萝卜 | spring | 四 | 2 | 5"]
	_assert_rejects(chinese, "格式非法")
	var mixed: Array[String] = ["radish | 萝卜 | spring | 4abc | 2 | 5"]
	_assert_rejects(mixed, "格式非法")


func test_rejects_non_positive_growth_days() -> void:
	var rows: Array[String] = ["radish | 萝卜 | spring | 0 | 2 | 5"]
	_assert_rejects(rows, "格式非法")


func test_rejects_non_positive_seed_price() -> void:
	var rows: Array[String] = ["radish | 萝卜 | spring | 4 | 0 | 5"]
	_assert_rejects(rows, "格式非法")


func test_rejects_sell_price_not_above_seed_price() -> void:
	var rows: Array[String] = ["radish | 萝卜 | spring | 4 | 5 | 5"]
	_assert_rejects(rows, "格式非法")


func test_rejects_duplicate_id() -> void:
	var rows: Array[String] = [
		"radish | 萝卜 | spring | 4 | 2 | 5",
		"radish | 大萝卜 | summer | 6 | 3 | 9",
	]
	_assert_rejects(rows, "格式非法")


func test_rejects_empty_file() -> void:
	var rows: Array[String] = ["# 只有一条注释"]
	_assert_rejects(rows, "没有任何作物")


func test_failure_reports_the_offending_line_number() -> void:
	var rows: Array[String] = [
		"radish | 萝卜 | spring | 4 | 2 | 5",
		"cabbage | 白菜 | spring | 6 | 3 | 9",
		"broken | 坏行 | spring | x | 3 | 9",
	]
	var path := _write_temp(rows)
	var db := CropDatabase.new()
	assert_false(db.load_from_file(path))
	assert_string_contains(db.last_error, "第 3 行")
