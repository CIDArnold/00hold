extends GutTest
## Backpack 的规则测试。覆盖：叠加、容量上限、移除、存读档。

const LIMIT := Backpack.STACK_LIMIT


func test_add_and_count() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", 3), 3)
	assert_eq(bag.count_of(&"radish"), 3)


func test_same_item_stacks_into_one_slot() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", 3), 3)
	assert_eq(bag.add_item(&"radish", 5), 5)
	assert_eq(bag.count_of(&"radish"), 8)
	assert_eq(bag.used_slots(), 1, "同种物品应叠加在一个格子里")


func test_rejects_empty_id_or_non_positive_quantity() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"", 1), 0)
	assert_eq(bag.add_item(&"radish", 0), 0)
	assert_eq(bag.add_item(&"radish", -2), 0)
	assert_eq(bag.used_slots(), 0)


func test_new_item_rejected_when_slots_full() -> void:
	var bag := Backpack.new(2)
	assert_eq(bag.add_item(&"radish", 1), 1)
	assert_eq(bag.add_item(&"cabbage", 1), 1)
	assert_eq(bag.add_item(&"cucumber", 1), 0, "没有空格子时应拒绝新物品")
	assert_true(bag.is_full())


func test_existing_item_still_accepted_when_slots_full() -> void:
	var bag := Backpack.new(2)
	assert_eq(bag.add_item(&"radish", 1), 1)
	assert_eq(bag.add_item(&"cabbage", 1), 1)
	assert_eq(bag.add_item(&"radish", 4), 4, "给已有物品叠加不需要新格子")


func test_stack_over_limit_is_partially_accepted() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", LIMIT - 1), LIMIT - 1)
	assert_eq(bag.add_item(&"radish", 10), 1, "超出单格上限的部分应被拒绝")
	assert_eq(bag.count_of(&"radish"), LIMIT)


func test_remove_exact_amount() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", 3), 3)
	assert_true(bag.remove_item(&"radish", 3))
	assert_eq(bag.count_of(&"radish"), 0)
	assert_eq(bag.used_slots(), 0, "数量归零应释放格子")


func test_remove_more_than_owned_takes_nothing() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", 3), 3)
	assert_false(bag.remove_item(&"radish", 5))
	assert_eq(bag.count_of(&"radish"), 3, "不允许部分移除")


func test_remove_rejects_non_positive_quantity() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", 3), 3)
	assert_false(bag.remove_item(&"radish", 0))
	assert_eq(bag.count_of(&"radish"), 3)


func test_save_and_restore_round_trip() -> void:
	var bag := Backpack.new(6)
	assert_eq(bag.add_item(&"radish", 2), 2)
	assert_eq(bag.add_item(&"cabbage", 7), 7)
	var restored := Backpack.new(1)
	assert_true(restored.from_dict(bag.to_dict()))
	assert_eq(restored.capacity, 6)
	assert_eq(restored.count_of(&"radish"), 2)
	assert_eq(restored.count_of(&"cabbage"), 7)


func test_restore_rejects_corrupt_data() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", 1), 1)
	var bad_cases: Array[Dictionary] = [
		{"capacity": 2, "slots": {"a": 0}},            # 数量为 0 非法
		{"capacity": 2, "slots": {"a": LIMIT + 1}},    # 超过单格上限非法
		{"capacity": 1, "slots": {"a": 1, "b": 1}},    # 格子数超过容量非法
		{"capacity": 0, "slots": {}},                  # 容量为 0 非法
		{"capacity": "big", "slots": {}},              # 容量不是数字
		{"capacity": 2.5, "slots": {}},                # 容量是小数
		{"capacity": 2, "slots": "nope"},              # 格子不是字典
		{"capacity": 2, "slots": {"a": "three"}},      # 数量不是数字
		{"capacity": 2, "slots": {"a": 1.5}},          # 数量是小数
		{"capacity": 2, "slots": {"": 1}},             # 物品 id 为空
		{"slots": {}},                                 # 缺字段非法
	]
	for bad in bad_cases:
		assert_false(bag.from_dict(bad), "应拒绝非法数据: %s" % str(bad))
	assert_eq(bag.count_of(&"radish"), 1, "读档失败不应清空背包")
	assert_eq(bag.capacity, 4, "读档失败不应改动容量")


func test_restore_accepts_json_style_numbers() -> void:
	# JSON 读回来的数字是 float（1.0），这种必须能正常读
	var bag := Backpack.new(2)
	var json_text: String = JSON.stringify({"capacity": 2, "slots": {"radish": 1.0, "cabbage": 7.0}})
	var parsed: Variant = JSON.parse_string(json_text)
	assert_true(parsed is Dictionary, "JSON 应能解析成字典")
	if not parsed is Dictionary:
		return
	var data: Dictionary = parsed
	assert_true(bag.from_dict(data))
	assert_eq(bag.count_of(&"radish"), 1)
	assert_eq(bag.count_of(&"cabbage"), 7)


func test_items_are_sorted_by_id() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"wheat", 2), 2)
	assert_eq(bag.add_item(&"cabbage", 3), 3)
	assert_eq(bag.add_item(&"radish", 1), 1)
	var listing: Array = bag.items()
	assert_eq(listing.size(), 3)
	# items() 返回的是普通数组，逐层取出并转成带类型的局部变量再断言
	var first_row: Array = listing[0]
	var second_row: Array = listing[1]
	var third_row: Array = listing[2]
	var cabbage_id: StringName = first_row[0]
	var radish_id: StringName = second_row[0]
	var wheat_id: StringName = third_row[0]
	assert_eq(cabbage_id, &"cabbage", "按 id 排序，保证显示顺序稳定")
	assert_eq(radish_id, &"radish")
	assert_eq(wheat_id, &"wheat")


func test_minimum_capacity_is_one() -> void:
	var bag := Backpack.new(0)
	assert_eq(bag.capacity, 1, "容量参数非法时至少为 1")


# ---------- can_add：只询问、不改动 ----------

func test_can_add_on_empty_bag() -> void:
	var bag := Backpack.new(4)
	assert_true(bag.can_add(&"radish", 1))
	assert_eq(bag.used_slots(), 0, "can_add 只是询问，不应真的放进去")


func test_can_add_false_when_slots_full_for_new_item() -> void:
	var bag := Backpack.new(1)
	assert_eq(bag.add_item(&"radish", 1), 1)
	assert_false(bag.can_add(&"cabbage", 1), "没有空格子")
	assert_true(bag.can_add(&"radish", 1), "已有物品可以继续叠加")


func test_can_add_false_when_exceeding_stack_limit() -> void:
	var bag := Backpack.new(4)
	assert_eq(bag.add_item(&"radish", LIMIT), LIMIT)
	assert_false(bag.can_add(&"radish", 1), "单格已满")
	assert_eq(bag.add_item(&"cabbage", 1), 1)
	assert_true(bag.can_add(&"cabbage", LIMIT - 1), "刚好叠到上限可以")
	assert_false(bag.can_add(&"cabbage", LIMIT), "超过上限不可以")


func test_can_add_false_for_invalid_arguments() -> void:
	var bag := Backpack.new(4)
	assert_false(bag.can_add(&"", 1))
	assert_false(bag.can_add(&"radish", 0))
	assert_false(bag.can_add(&"radish", -3))


func test_can_add_agrees_with_add_item() -> void:
	# 两个方法对"能不能放"的判断必须一致，否则依赖 can_add 的代码会出错
	var bag := Backpack.new(2)
	assert_eq(bag.add_item(&"radish", 1), 1)
	assert_eq(bag.add_item(&"cabbage", 1), 1)
	assert_eq(bag.can_add(&"cucumber", 1), bag.add_item(&"cucumber", 1) == 1)
	assert_eq(bag.used_slots(), 2, "上一步不应真的放进去")
