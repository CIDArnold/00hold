extends GutTest
## GameCalendar 的规则测试。覆盖：时间流逝、跨天、跨季、跨年、边界、存读档。


func _calendar(year: int, season: int, day: int) -> GameCalendar:
	var cal := GameCalendar.new()
	cal.year = year
	cal.season_index = season
	cal.day = day
	return cal


func test_starts_at_year1_spring_day1_6am() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.year, 1)
	assert_eq(cal.season_name(), "spring")
	assert_eq(cal.day, 1)
	assert_eq(cal.hour, 6.0)


func test_passing_hours_within_a_day_does_not_advance() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.pass_hours(5.0), 0)
	assert_eq(cal.hour, 11.0)
	assert_eq(cal.day, 1)


func test_day_ends_at_2am_next_day() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.pass_hours(GameCalendar.HOURS_PER_DAY - 0.5), 0)
	assert_eq(cal.day, 1)
	assert_eq(cal.pass_hours(1.0), 1, "超过 2:00 应跨天")
	assert_eq(cal.day, 2)
	assert_almost_eq(cal.hour, GameCalendar.DAY_START_HOUR + 0.5, 0.001, "多出的时间应进入新的一天")


func test_passing_many_hours_at_once() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.pass_hours(GameCalendar.HOURS_PER_DAY * 3.0), 3)
	assert_eq(cal.day, 4)


func test_passing_non_positive_hours_does_nothing() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.pass_hours(0.0), 0)
	assert_eq(cal.pass_hours(-3.0), 0)
	assert_eq(cal.hour, 6.0)


func test_season_rolls_over_after_28_days() -> void:
	var cal := _calendar(1, 0, GameCalendar.DAYS_PER_SEASON)
	var signals: Array[String] = []
	var _connected: Error = cal.season_changed.connect(func(new_season: String) -> void: signals.append(new_season))
	cal.advance_day()
	assert_eq(cal.day, 1)
	assert_eq(cal.season_name(), "summer")
	assert_eq(cal.year, 1)
	assert_eq(signals, ["summer"], "换季时应发出一次通知")


func test_year_rolls_over_after_winter() -> void:
	var cal := _calendar(1, 3, GameCalendar.DAYS_PER_SEASON)
	cal.advance_day()
	assert_eq(cal.season_name(), "spring")
	assert_eq(cal.year, 2)


func test_weekday_cycles_every_seven_days() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.weekday(), 1, "第 1 年春 1 日是周一")
	assert_eq(cal.pass_hours(GameCalendar.HOURS_PER_DAY * 6.0), 6)
	assert_eq(cal.weekday(), 7, "第七天是周日")
	assert_eq(cal.pass_hours(GameCalendar.HOURS_PER_DAY), 1)
	assert_eq(cal.weekday(), 1, "第八天回到周一")


func test_hours_left_today() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.pass_hours(4.0), 0)
	assert_almost_eq(cal.hours_left_today(), GameCalendar.HOURS_PER_DAY - 4.0, 0.001)


func test_clock_text_wraps_past_midnight() -> void:
	var cal := GameCalendar.new()
	cal.hour = 9.5
	assert_eq(cal.clock_text(), "09:30")
	cal.hour = 25.25
	assert_eq(cal.clock_text(), "01:15", "25 点应显示为凌晨 1 点")


func test_save_and_restore_round_trip() -> void:
	var cal := _calendar(3, 2, 14)
	cal.hour = 19.75
	var restored := GameCalendar.new()
	assert_true(restored.from_dict(cal.to_dict()))
	assert_eq(restored.year, 3)
	assert_eq(restored.season_name(), "autumn")
	assert_eq(restored.day, 14)
	assert_almost_eq(restored.hour, 19.75, 0.001)


func test_restore_rejects_out_of_range_values() -> void:
	var cases: Array[Dictionary] = [
		{"year": 0, "season_index": 0, "day": 1, "hour": 6.0},
		{"year": 1, "season_index": 4, "day": 1, "hour": 6.0},
		{"year": 1, "season_index": -1, "day": 1, "hour": 6.0},
		{"year": 1, "season_index": 0, "day": 0, "hour": 6.0},
		{"year": 1, "season_index": 0, "day": 29, "hour": 6.0},
		{"year": 1, "season_index": 0, "day": 1, "hour": 5.0},
		{"year": 1, "season_index": 0, "day": 1, "hour": 26.0},
	]
	for data in cases:
		var cal := GameCalendar.new()
		var bad: Dictionary = data
		assert_false(cal.from_dict(bad), "应拒绝非法数据: %s" % str(bad))


func test_restore_rejects_missing_fields() -> void:
	var cal := GameCalendar.new()
	var partial: Dictionary = {"year": 1}
	assert_false(cal.from_dict(partial))
	assert_eq(cal.year, 1, "读档失败不应改变状态")
