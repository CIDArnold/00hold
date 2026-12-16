extends RefCounted
class_name Backpack
## 格子背包的规则。纯逻辑，不依赖节点。
##
## 设计：每种物品占一个格子，同种物品叠加数量，上限 99。背包满时拒绝新增。
## 物品 id 约定：种子是 "seed_" + 作物 id（如 seed_radish），作物产物直接用作物 id（如 radish）。
##
## 类型约定：从 Dictionary / JSON 里读出来的值类型是"未知"（Variant），
## 必须先确认它确实是我们期望的类型再使用，不能用 int() 强转——那样脏数据会被悄悄变成 0。

const STACK_LIMIT := 99

signal changed

var capacity: int
var _slots: Dictionary = {}  # item_id(StringName) -> quantity(int)


func _init(slot_count: int = 12) -> void:
	capacity = maxi(1, slot_count)


## 能否放入指定数量。只询问，不改动背包。
## 用于"先确认、再操作"的场景，避免操作到一半才发现放不下。
func can_add(item_id: StringName, quantity: int) -> bool:
	if item_id == &"" or quantity <= 0:
		return false
	var current: int = _slots.get(item_id, 0)
	if STACK_LIMIT - current < quantity:
		return false
	# 已有的物品叠在原格子上，不需要空格
	return current > 0 or _slots.size() < capacity


## 添加物品。返回实际放入的数量（0 表示背包已满或参数非法）。
func add_item(item_id: StringName, quantity: int) -> int:
	if item_id == &"" or quantity <= 0:
		return 0
	var current: int = _slots.get(item_id, 0)
	var room_in_stack: int = STACK_LIMIT - current
	if room_in_stack <= 0:
		return 0
	var accepted: int = mini(quantity, room_in_stack)
	# 新物品需要占用一个空格子
	if current == 0 and _slots.size() >= capacity:
		return 0
	_slots[item_id] = current + accepted
	changed.emit()
	return accepted


## 移除指定数量。数量不足则一个都不移除并返回 false（不允许部分移除）。
func remove_item(item_id: StringName, quantity: int) -> bool:
	if quantity <= 0:
		return false
	var current: int = _slots.get(item_id, 0)
	if current < quantity:
		return false
	current -= quantity
	if current == 0:
		var _erased: bool = _slots.erase(item_id)
	else:
		_slots[item_id] = current
	changed.emit()
	return true


func count_of(item_id: StringName) -> int:
	return _slots.get(item_id, 0)


func used_slots() -> int:
	return _slots.size()


func is_full() -> bool:
	return _slots.size() >= capacity


## 返回所有 [物品 id, 数量] 对，按物品 id 排序，保证显示顺序稳定。
## 注意：不能直接对 StringName 的数组排序（sort 不生效），先转成 String 再排。
func items() -> Array:
	var result: Array = []
	var names: Array[String] = []
	for item_id: StringName in _slots:
		names.append(String(item_id))
	names.sort()
	for name_text: String in names:
		var item_id := StringName(name_text)
		result.append([item_id, _slots[item_id]])
	return result


func to_dict() -> Dictionary:
	var slots: Dictionary = {}
	for item_id: StringName in _slots:
		slots[String(item_id)] = _slots[item_id]
	return {"capacity": capacity, "slots": slots}


## 读档。任何一项不合法就整体返回 false，且不改动当前背包。
func from_dict(data: Dictionary) -> bool:
	if not data.has_all(["capacity", "slots"]):
		return false
	var raw_slots: Variant = data["slots"]
	if not raw_slots is Dictionary:
		return false
	# 容量：get_int 已完成类型确认（int 或无小数的 float 都接受），脏数据在这里被拦下
	var out: Array = [0]
	if not SaveData.get_int(data, "capacity", out):
		return false
	var loaded_capacity: int = out[0]
	if loaded_capacity <= 0:
		return false
	var raw: Dictionary = raw_slots
	var loaded: Dictionary = {}
	for key: Variant in raw:
		var item_id := StringName(str(key))
		var raw_quantity: Variant = raw[key]
		# JSON 里的数字读出来是 float，所以 int 和 float 都接受；小数部分必须为 0
		var is_number: bool = raw_quantity is int or raw_quantity is float
		if not is_number:
			return false
		var number_value: float = raw_quantity
		if not SaveData.is_whole_float(number_value):
			return false
		var quantity: int = int(number_value)
		if item_id == &"" or quantity <= 0 or quantity > STACK_LIMIT:
			return false
		loaded[item_id] = quantity
	if loaded.size() > loaded_capacity:
		return false
	capacity = loaded_capacity
	_slots = loaded
	changed.emit()
	return true
