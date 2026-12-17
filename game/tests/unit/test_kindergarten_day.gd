extends GutTest
## KindergartenDay 的规则测试：一天三段、好感度门槛、事件不重复、摘要合成、存读档。


func _day() -> KindergartenDay:
	return KindergartenDay.new(GameCalendar.new())


func test_starts_at_segment_zero_with_bonds() -> void:
	var day := _day()
	assert_true(day.in_session())
	assert_eq(day.segment, 0)
	for friend: StringName in [&"shuanzhu", &"yamei", &"xiuju"]:
		var bond_v: Variant = day.bonds[friend]
		var bond_i: int = bond_v
		assert_eq(bond_i, 10, "每人初始好感 10")


func test_first_event_is_the_intro_and_has_choices() -> void:
	var day := _day()
	var event: KindergartenDay.Event = day.next_event()
	assert_not_null(event)
	assert_eq(event.id, &"first_day")
	assert_eq(event.choices.size(), 2)


func test_three_segments_fill_one_day() -> void:
	var day := _day()
	var rounds: int = 0
	while day.in_session() and rounds < 10:
		var event: KindergartenDay.Event = day.next_event()
		if event == null:
			break
		var line: String = day.resolve(0)
		assert_false(line.is_empty(), "每次 resolve 应产出一句摘要")
		var _used: String = line
		rounds += 1
	assert_eq(day.segment, 3, "三个事件后放学")
	assert_false(day.in_session())
	assert_eq(day.next_event(), null)


func test_summary_joins_all_lines() -> void:
	var day := _day()
	while day.in_session():
		var event: KindergartenDay.Event = day.next_event()
		if event == null:
			break
		var _line: String = day.resolve(0)
	var text: String = day.summary_text()
	assert_string_contains(text, "。")
	assert_false(text.begins_with("。"), "摘要不应以句号开头")
	assert_false(text.contains("。。"), "不应出现连续句号")


func test_resolve_increases_bond_for_that_friend() -> void:
	var day := _day()
	# 先过第 0 段（全班事件），再触发栓柱的事件
	var _line: String = day.resolve(0)
	var bond_v: Variant = day.bonds[&"shuanzhu"]
	var bond_i: int = bond_v
	assert_eq(bond_i, 10, "无主事件不加好感")
	var event: KindergartenDay.Event = day.next_event()
	if event != null and event.who == &"shuanzhu":
		var before_v: Variant = day.bonds[&"shuanzhu"]
		var before: int = before_v
		var _picked: String = day.resolve(0)  # 第一个选项是高好感选项
		var after_v: Variant = day.bonds[&"shuanzhu"]
		var after: int = after_v
		assert_eq(after, before + 8, "斗蛐蛐 +8")


func test_bond_gates_events() -> void:
	var day := _day()
	day.bonds[&"yamei"] = 5  # 低于门槛 10
	var _first: String = day.resolve(0)   # 第 0 段
	var _second: String = day.resolve(0)  # 第 1 段（栓柱在，走他的）
	var event: KindergartenDay.Event = day.next_event()
	# 丫美 5 < 10 不出事件；秀秀 10 >= 5 出事件
	if event != null:
		assert_eq(event.who, &"xiuju", "好感不足的丫美事件不应出现，秀秀的应出现")


func test_events_never_repeat() -> void:
	var day := _day()
	var ids: Array[StringName] = []
	while day.in_session():
		var event: KindergartenDay.Event = day.next_event()
		if event == null:
			break
		assert_false(ids.has(event.id), "事件不应重复: %s" % event.id)
		ids.append(event.id)
		var _line: String = day.resolve(0)


func test_resolve_with_invalid_choice_is_safe() -> void:
	var day := _day()
	assert_eq(day.resolve(99), "")
	assert_eq(day.resolve(-1), "")
	var _unused: String = ""
	assert_eq(day.segment, 0, "非法选择不应推进段数")


func test_save_and_restore_round_trip() -> void:
	var day := _day()
	var _first: String = day.resolve(0)
	var event: KindergartenDay.Event = day.next_event()
	if event != null:
		var _second: String = day.resolve(1)
	var restored := _day()
	assert_true(restored.from_dict(day.to_dict()))
	assert_eq(restored.segment, day.segment)
	for friend: StringName in day.bonds:
		var restored_v: Variant = restored.bonds.get(friend, -1)
		var restored_i: int = restored_v
		var day_v: Variant = day.bonds[friend]
		var day_i: int = day_v
		assert_eq(restored_i, day_i, "好感应一致: %s" % friend)


func test_restore_rejects_bad_data() -> void:
	var day := _day()
	var bad_cases: Array[Dictionary] = [
		{"segment": 9, "bonds": {}, "seen": [], "summary": []},           # 段数越界
		{"segment": 1, "bonds": {"shuanzhu": -5}, "seen": [], "summary": []},  # 好感为负
		{"segment": 1, "bonds": {"shuanzhu": 200}, "seen": [], "summary": []}, # 好感超上限
		{"segment": 1, "bonds": "no", "seen": [], "summary": []},         # 类型错
		{"segment": 1, "bonds": {}, "seen": "no", "summary": []},         # 类型错
		{"segment": 1, "bonds": {}, "seen": [], "summary": "no"},         # 类型错
		{"segment": 1, "bonds": {}},                                      # 缺字段
	]
	for bad in bad_cases:
		assert_false(day.from_dict(bad), "应拒绝: %s" % str(bad))
	assert_eq(day.segment, 0, "读档失败不应改动状态")
