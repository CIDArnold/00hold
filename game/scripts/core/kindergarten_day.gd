extends RefCounted
class_name KindergartenDay
## 幼儿园一天的规则（摘要日制度的核心）。纯逻辑，不依赖节点。
##
## 设计（00_core_design.md 第三节）：学前篇（4~6 岁）不逐日玩，幼儿园在园时段自动"摘要"。
## 玩家在摘要节点做少量选择，一天结束输出一段"今天发生了什么"。
##
## 一天结构：入园 -> [上午课 -> 午休 -> 下午游戏] 三段各带一个小事件 -> 接回家
## 事件池按好感度与已发生事件过滤，保证不重复、不跳步。

## 一次摘要事件的定义：一句话的情境 + 2~3 个选项，选项影响好感度。
class Event:
	var id: StringName
	var text: String
	var who: StringName            # 哪位小伙伴的事件（&"" 表示全班）
	var choices: Array = []        # [{ "label": String, "bond": int, "reply": String }]

	func _init(p_id: StringName, p_who: StringName, p_text: String, p_choices: Array) -> void:
		id = p_id
		who = p_who
		text = p_text
		choices = p_choices


signal event_resolved(event_id: StringName, choice_index: int)

## 好感度：伙伴 id -> 数值（0~100）
var bonds: Dictionary = {}
## 已经触发过的事件 id，不重复出现
var _seen: Dictionary = {}
## 今天已进行到第几段（0=入园未上课，1..3=三段）
var segment: int = 0
## 今天积累的摘要句子
var _summary: Array[String] = []

var _calendar: GameCalendar


func _init(calendar: GameCalendar) -> void:
	_calendar = calendar
	for friend: StringName in [&"shuanzhu", &"yamei", &"xiuju"]:
		bonds[friend] = 10


## 今天是否还在园内（段数没走完）。
func in_session() -> bool:
	return segment < 3


## 抽取当前段的事件：从未触发的事件池里按顺序取第一个匹配的。
## 每段固定一个事件，保证一天有三个互动点。
func next_event() -> Event:
	if not in_session():
		return null
	var pool := _event_pool()
	for event: Event in pool:
		if not _seen.has(event.id):
			return event
	return null  # 池子抽干了：这天安静地过去


## 玩家对当前事件做出选择（choice_index 是 choices 下标）。
## 返回这条摘要句；没有事件时返回 null。
func resolve(choice_index: int) -> String:
	var event := next_event()
	if event == null or choice_index < 0 or choice_index >= event.choices.size():
		return ""
	var raw_choice: Variant = event.choices[choice_index]
	if not raw_choice is Dictionary:
		return ""
	var choice: Dictionary = raw_choice
	if event.who != &"":
		var current_v: Variant = bonds.get(event.who, 0)
		var current_i: int = current_v
		var delta_v: Variant = choice.get("bond", 0)
		var delta_i: int = delta_v
		bonds[event.who] = maxi(0, mini(100, current_i + delta_i))
	_seen[event.id] = true
	segment += 1
	var line: String = str(choice.get("summary", event.text))
	_summary.append(line)
	event_resolved.emit(event.id, choice_index)
	return line


## 放学：把今天的摘要合成一段话。段数不满 3 也允许提前接回家。
func summary_text() -> String:
	if _summary.is_empty():
		return "这一天没什么特别的事。"
	return "。".join(_summary) + "。"


## 事件池。写死的第 1 期内容：每段 1~2 个候选，随好感度解锁。
func _event_pool() -> Array:
	var raw_shuanzhu: Variant = bonds.get(&"shuanzhu", 0)
	var shuanzhu: int = raw_shuanzhu
	var raw_yamei: Variant = bonds.get(&"yamei", 0)
	var yamei: int = raw_yamei
	var raw_xiuju: Variant = bonds.get(&"xiuju", 0)
	var xiuju: int = raw_xiuju
	var pool: Array = []
	match segment:
		0:
			pool = [
				Event.new(&"first_day", &"",
					"开学第一天，教室里的木板凳又冷又硬",
					[
						{"label": "大方地自我介绍，说自己是重生回来的", "bond": 0,
						 "summary": "开学第一天你向全班介绍自己，大家听不太懂但你记住了每一张脸",
						 "reply": "老师说：这娃儿说话真老成"},
						{"label": "找个角落坐下，先观察", "bond": 0,
						 "summary": "开学第一天你挑了最后一排的角落坐下，默默记住了教室的每个角落",
						 "reply": ""},
					]),
			]
		1:
			var morning: Array = []
			if shuanzhu >= 10:
				morning.append(Event.new(&"shuanzhu_rooster", &"shuanzhu",
					"栓柱神神秘秘凑过来：'俺逮了个蛐蛐儿，就搁你桌斗里'",
					[
						{"label": "跟他一起去院子斗蛐蛐", "bond": 8,
						 "summary": "上午你和栓柱蹲在院子墙根斗蛐蛐，他管你叫'军师'",
						 "reply": "栓柱：中！你中！"},
						{"label": "把蛐蛐放生，劝他上课别玩了", "bond": 3,
						 "summary": "上午你把蛐蛐放归了墙根草丛，栓柱撇撇嘴但还是听你的",
						 "reply": "栓柱：恁咋这懂事哩"},
					]))
			pool.append_array(morning)
		2:
			var afternoon: Array = []
			if yamei >= 10:
				afternoon.append(Event.new(&"yamei_show", &"yamei",
					"丫美组织大家排节目，缺一个演大灰狼的",
					[
						{"label": "自告奋勇演大灰狼", "bond": 8,
						 "summary": "下午你演了大灰狼，吼得全园都听见了，丫美夸你演得像",
						 "reply": "丫美：你嗓门中！明儿还演！"},
						{"label": "主动当观众帮忙鼓掌", "bond": 4,
						 "summary": "下午你在台下卖力鼓掌，丫美记住了你的好",
						 "reply": ""},
					]))
			if xiuju >= 5:
				afternoon.append(Event.new(&"xiuju_candy", &"xiuju",
					"秀秀背着老师悄悄递给你半块桃酥",
					[
						{"label": "收下，明天回她一颗玻璃弹珠", "bond": 10,
						 "summary": "下午秀秀分了你半块桃酥，甜到心里，你记下这份情",
						 "reply": "秀秀（小声）：别给栓柱说……"},
						{"label": "摆手不要，让她自己吃", "bond": 2,
						 "summary": "下午你没有收秀秀的桃酥，她抿着嘴收回去了",
						 "reply": ""},
					]))
			pool.append_array(afternoon)
	return pool


func to_dict() -> Dictionary:
	var seen: Array = []
	for key: StringName in _seen:
		seen.append(String(key))
	var bond_data: Dictionary = {}
	for key: StringName in bonds:
		bond_data[String(key)] = bonds[key]
	return {"segment": segment, "bonds": bond_data, "seen": seen, "summary": _summary}


func from_dict(data: Dictionary) -> bool:
	if not data.has_all(["segment", "bonds", "seen", "summary"]):
		return false
	var out: Array = [0]
	if not SaveData.get_int_in_range(data, "segment", 0, 3, out):
		return false
	var loaded_bonds: Dictionary = {}
	var raw_bonds: Variant = data["bonds"]
	if not raw_bonds is Dictionary:
		return false
	var bond_data: Dictionary = raw_bonds
	for key: Variant in bond_data:
		var friend := StringName(str(key))
		var value_out: Array = [0]
		if not SaveData.get_int_in_range(bond_data, str(key), 0, 100, value_out):
			return false
		loaded_bonds[friend] = value_out[0]
	var raw_seen: Variant = data["seen"]
	if not raw_seen is Array:
		return false
	var seen_list: Array = raw_seen
	var loaded_seen: Dictionary = {}
	for entry: Variant in seen_list:
		loaded_seen[StringName(str(entry))] = true
	var raw_summary: Variant = data["summary"]
	if not raw_summary is Array:
		return false
	var summary_list: Array = raw_summary
	var loaded_summary: Array[String] = []
	for entry: Variant in summary_list:
		loaded_summary.append(str(entry))
	segment = out[0]
	bonds = loaded_bonds
	_seen = loaded_seen
	_summary = loaded_summary
	return true
