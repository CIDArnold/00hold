extends GutTest
## GameCalendar.sleep_to_next_day 的测试。


func test_sleep_moves_to_next_morning() -> void:
	var cal := GameCalendar.new()
	assert_eq(cal.pass_hours(10.0), 0)  # 到 16:00
	cal.sleep_to_next_day()
	assert_eq(cal.day, 2)
	assert_eq(cal.hour, GameCalendar.DAY_START_HOUR, "睡觉后应从 6 点开始")


func test_sleep_across_season_boundary() -> void:
	var cal := GameCalendar.new()
	cal.day = GameCalendar.DAYS_PER_SEASON
	cal.sleep_to_next_day()
	assert_eq(cal.day, 1)
	assert_eq(cal.season_name(), "summer")


func test_sleep_across_year_boundary() -> void:
	var cal := GameCalendar.new()
	cal.season_index = 3
	cal.day = GameCalendar.DAYS_PER_SEASON
	cal.sleep_to_next_day()
	assert_eq(cal.year, 2)
	assert_eq(cal.season_name(), "spring")


func test_sleep_twice_advances_two_days() -> void:
	var cal := GameCalendar.new()
	cal.sleep_to_next_day()
	cal.sleep_to_next_day()
	assert_eq(cal.day, 3)
