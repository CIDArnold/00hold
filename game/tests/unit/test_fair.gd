extends GutTest
## Fair（赶集规则）单元测试。

func _calendar_with_day(day: int) -> GameCalendar:
	var calendar := GameCalendar.new()
	calendar.day = day
	return calendar


func test_fair_days_are_every_seventh_day() -> void:
	for day: int in [7, 14, 21, 28]:
		assert_true(Fair.is_fair_day(_calendar_with_day(day)), "第 %d 天应是集日" % day)


func test_non_fair_days() -> void:
	for day: int in [1, 6, 8, 13, 15, 27]:
		assert_false(Fair.is_fair_day(_calendar_with_day(day)), "第 %d 天不应是集日" % day)


func test_days_until_next_counts_to_nearest_fair_day() -> void:
	assert_eq(Fair.days_until_next(_calendar_with_day(7)), 0, "集日当天应为 0")
	assert_eq(Fair.days_until_next(_calendar_with_day(1)), 6, "第 1 天离集日还差 6 天")
	assert_eq(Fair.days_until_next(_calendar_with_day(6)), 1, "第 6 天离集日还差 1 天")
	assert_eq(Fair.days_until_next(_calendar_with_day(27)), 1, "第 27 天离集日还差 1 天")


func test_hint_text_changes_on_fair_day() -> void:
	assert_string_contains(Fair.hint_text(_calendar_with_day(7)), "今天赶集")
	assert_string_contains(Fair.hint_text(_calendar_with_day(1)), "不赶集")
	assert_string_contains(Fair.hint_text(_calendar_with_day(1)), "6 天后")
