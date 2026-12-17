extends RefCounted
class_name Fair
## 赶集的规则（设计见 00_core_design.md 第 4.2 节：卖货走赶集，集日开放）。
## 纯逻辑，不依赖节点。
##
## 第 1 版规则很简单：每季第 7、14、21、28 天是集日（day % 7 == 0），
## 非集日村口集市不开门。卖价仍由 Market 按配置表决定，不波动。

const FAIR_INTERVAL_DAYS := 7


## 今天是不是集日。
static func is_fair_day(calendar: GameCalendar) -> bool:
	return calendar.day % FAIR_INTERVAL_DAYS == 0


## 距离下一个集日还有几天（今天就是集日时返回 0）。
static func days_until_next(calendar: GameCalendar) -> int:
	var remainder := calendar.day % FAIR_INTERVAL_DAYS
	return 0 if remainder == 0 else FAIR_INTERVAL_DAYS - remainder


## 给界面用的一句提示。
static func hint_text(calendar: GameCalendar) -> String:
	if is_fair_day(calendar):
		return "今天赶集！村口东头栅栏按 M 去集市"
	return "今天不赶集（%d 天后），每季第 7/14/21/28 日开集" % days_until_next(calendar)
