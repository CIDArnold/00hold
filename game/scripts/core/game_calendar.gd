extends RefCounted
class_name GameCalendar
## 游戏日历的规则。纯逻辑，不依赖节点。
##
## 时间从大到小：年 -> 季 -> 天 -> 小时。
##   - 一季 28 天，一年 4 季（春夏秋冬）
##   - 一天从 6:00 开始，到次日 2:00 强制结束（玩家会困倒）
##   - 节气只做提示用，不影响规则
##
## 跨天统一走 advance_day()，这是全游戏唯一修改"日期"的入口。

const DAYS_PER_SEASON := 28
const SEASONS := ["spring", "summer", "autumn", "winter"]
const DAY_START_HOUR := 6
const DAY_END_HOUR := 26  # 次日 2:00，用 26 表示以免跨日判断
const HOURS_PER_DAY := DAY_END_HOUR - DAY_START_HOUR

signal day_started(day: int, season: String)
signal season_changed(new_season: String)
signal hour_ticked(hour: int)

var year: int = 1
var season_index: int = 0
var day: int = 1          # 1 ~ 28
var hour: float = DAY_START_HOUR


## 经过指定小时数。到达当天结束时间时自动跨天，返回跨了几天。
func pass_hours(amount: float) -> int:
	if amount <= 0:
		return 0
	var days_passed := 0
	hour += amount
	while hour >= DAY_END_HOUR:
		hour -= HOURS_PER_DAY
		days_passed += 1
		advance_day()
	return days_passed


func advance_day() -> void:
	day += 1
	if day > DAYS_PER_SEASON:
		day = 1
		season_index += 1
		if season_index >= SEASONS.size():
			season_index = 0
			year += 1
		season_changed.emit(season_name())
	day_started.emit(day, season_name())


## 睡觉：直接跳到第二天的清晨 6 点。这是"睡觉"这个动作唯一的时间入口。
func sleep_to_next_day() -> void:
	hour = DAY_START_HOUR
	advance_day()


func season_name() -> String:
	return SEASONS[season_index]


## 星期几，用 1~7 表示（周一到周日）。第 1 年春 1 日是周一。
func weekday() -> int:
	var absolute_day := (year - 1) * DAYS_PER_SEASON * SEASONS.size() + season_index * DAYS_PER_SEASON + (day - 1)
	return absolute_day % 7 + 1


## 一天里还剩多少小时。用于界面上的时间条。
func hours_left_today() -> float:
	return DAY_END_HOUR - hour


## 把 hour 显示成"上午 6:00"这样的文字。
func clock_text() -> String:
	var display_hour := int(hour)
	if display_hour >= 24:
		display_hour -= 24
	var minute := int((hour - int(hour)) * 60.0)
	return "%02d:%02d" % [display_hour, minute]


func to_dict() -> Dictionary:
	return {"year": year, "season_index": season_index, "day": day, "hour": hour}


func from_dict(data: Dictionary) -> bool:
	if not data.has_all(["year", "season_index", "day", "hour"]):
		return false
	var out: Array = [0]
	if not SaveData.get_int_in_range(data, "year", 1, 9999, out):
		return false
	var loaded_year: int = out[0]
	if not SaveData.get_int_in_range(data, "season_index", 0, SEASONS.size() - 1, out):
		return false
	var loaded_season: int = out[0]
	if not SaveData.get_int_in_range(data, "day", 1, DAYS_PER_SEASON, out):
		return false
	var loaded_day: int = out[0]
	if not SaveData.get_float(data, "hour", out):
		return false
	var loaded_hour: float = out[0]
	if loaded_hour < DAY_START_HOUR or loaded_hour >= DAY_END_HOUR:
		return false
	# 所有字段都校验通过后，才一次性写入
	year = loaded_year
	season_index = loaded_season
	day = loaded_day
	hour = loaded_hour
	return true
