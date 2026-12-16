extends GutTest
## SaveData 的规则测试。这是所有读档代码共用的工具，它错了会导致所有存档校验失效，
## 所以把每种类型、每种非法输入都单独测一遍。
##
## 用法约定：辅助方法的 out 参数是一个长度为 1 的数组；读出后先装进带类型的局部变量再断言。

func test_get_int_from_int() -> void:
	var out: Array = [0]
	assert_true(SaveData.get_int({"a": 7}, "a", out))
	var got: int = out[0]
	assert_eq(got, 7)


func test_get_int_from_whole_float() -> void:
	# JSON 读回来的整数是 float，必须能当作整数读出
	var out: Array = [0]
	assert_true(SaveData.get_int({"a": 7.0}, "a", out))
	var got: int = out[0]
	assert_eq(got, 7)


func test_get_int_rejects_fraction() -> void:
	var out: Array = [0]
	assert_false(SaveData.get_int({"a": 7.5}, "a", out), "小数不是整数")


func test_get_int_rejects_non_numbers() -> void:
	var bad_values: Array = ["7", true, null, [7], {"v": 7}]
	for bad: Variant in bad_values:
		var data: Dictionary = {"a": bad}
		var out: Array = [0]
		assert_false(SaveData.get_int(data, "a", out), "应拒绝: %s" % str(bad))


func test_get_int_rejects_missing_key() -> void:
	var out: Array = [0]
	assert_false(SaveData.get_int({}, "a", out))


func test_get_int_does_not_touch_out_on_failure() -> void:
	var out: Array = [99]
	assert_false(SaveData.get_int({"a": "x"}, "a", out))
	var untouched: int = out[0]
	assert_eq(untouched, 99, "失败时不应改动 out，避免误用")


func test_get_int_in_range() -> void:
	var out: Array = [0]
	assert_true(SaveData.get_int_in_range({"a": 3}, "a", 1, 5, out))
	var got: int = out[0]
	assert_eq(got, 3)


func test_get_int_in_range_accepts_boundaries() -> void:
	var out: Array = [0]
	assert_true(SaveData.get_int_in_range({"a": 1}, "a", 1, 5, out), "下界应包含")
	assert_true(SaveData.get_int_in_range({"a": 5}, "a", 1, 5, out), "上界应包含")


func test_get_int_in_range_rejects_out_of_range() -> void:
	var out: Array = [0]
	assert_false(SaveData.get_int_in_range({"a": 0}, "a", 1, 5, out), "低于下界")
	assert_false(SaveData.get_int_in_range({"a": 6}, "a", 1, 5, out), "高于上界")
	assert_false(SaveData.get_int_in_range({"a": -1}, "a", 0, 5, out), "负数")


func test_get_float_from_int_and_float() -> void:
	var out: Array = [0.0]
	assert_true(SaveData.get_float({"a": 6}, "a", out))
	var from_int: float = out[0]
	assert_almost_eq(from_int, 6.0, 0.0001, "int 应转成 float")
	assert_true(SaveData.get_float({"a": 6.5}, "a", out))
	var from_float: float = out[0]
	assert_almost_eq(from_float, 6.5, 0.0001)


func test_get_float_rejects_non_numbers() -> void:
	var out: Array = [0.0]
	assert_false(SaveData.get_float({"a": "6.5"}, "a", out))
	assert_false(SaveData.get_float({"a": true}, "a", out))
	assert_false(SaveData.get_float({}, "a", out))


func test_get_bool_only_accepts_bool() -> void:
	var out: Array = [false]
	assert_true(SaveData.get_bool({"a": true}, "a", out))
	var got_true: bool = out[0]
	assert_true(got_true)
	assert_true(SaveData.get_bool({"a": false}, "a", out))
	var got_false: bool = out[0]
	assert_false(got_false)


func test_get_bool_rejects_0_and_1() -> void:
	var out: Array = [false]
	assert_false(SaveData.get_bool({"a": 1}, "a", out), "数字 1 不等于 true，拒绝以免脏数据蒙混过关")
	assert_false(SaveData.get_bool({"a": 0}, "a", out))
	assert_false(SaveData.get_bool({"a": "true"}, "a", out))


func test_get_string_from_string_and_string_name() -> void:
	var out: Array = [""]
	assert_true(SaveData.get_string({"a": "radish"}, "a", out))
	var got: String = out[0]
	assert_eq(got, "radish")
	assert_true(SaveData.get_string({"a": &"radish"}, "a", out))
	var from_name: String = out[0]
	assert_eq(from_name, "radish")


func test_get_string_rejects_non_strings() -> void:
	var out: Array = [""]
	assert_false(SaveData.get_string({"a": 3}, "a", out))
	assert_false(SaveData.get_string({"a": null}, "a", out))
	assert_false(SaveData.get_string({}, "a", out))


func test_get_dict() -> void:
	var out: Array = [{}]
	var nested: Dictionary = {"x": 1}
	assert_true(SaveData.get_dict({"a": nested}, "a", out))
	var got: Dictionary = out[0]
	assert_true(got == {"x": 1}, "应取出嵌套字典")
	assert_false(SaveData.get_dict({"a": [1, 2]}, "a", out), "数组不是字典")
	assert_false(SaveData.get_dict({}, "a", out))


func test_is_whole_float() -> void:
	assert_true(SaveData.is_whole_float(5.0))
	assert_true(SaveData.is_whole_float(0.0))
	assert_true(SaveData.is_whole_float(-3.0))
	assert_false(SaveData.is_whole_float(5.25))
	assert_false(SaveData.is_whole_float(0.1))


func test_round_trip_through_real_json() -> void:
	# 端到端：写出 -> JSON 字符串 -> 读回，验证工具类与真实 JSON 的类型一致
	var original: Dictionary = {"day": 12, "hour": 19.5, "slept": true, "name": "spring"}
	var parsed: Variant = JSON.parse_string(JSON.stringify(original))
	assert_true(parsed is Dictionary, "JSON 应解析成字典")
	if not parsed is Dictionary:
		return
	var data: Dictionary = parsed
	var out: Array = [0]
	assert_true(SaveData.get_int(data, "day", out), "JSON 里的整数读回来是 float(12.0)，应能读成整数")
	var day: int = out[0]
	assert_eq(day, 12)
	assert_true(SaveData.get_float(data, "hour", out))
	var hour: float = out[0]
	assert_almost_eq(hour, 19.5, 0.0001)
	assert_true(SaveData.get_bool(data, "slept", out))
	var slept: bool = out[0]
	assert_true(slept)
	assert_true(SaveData.get_string(data, "name", out))
	var season: String = out[0]
	assert_eq(season, "spring")
