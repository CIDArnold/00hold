extends RefCounted
class_name SaveData
## 读存档时用的小工具：从字典里安全地取出一个"类型确定"的值。
##
## 为什么需要它：存档（JSON）读出来的每个值，类型都是"未知"。直接用 int(x) 强转的话，
## 脏数据会被悄悄变成 0，等于跳过了校验。这里的每个方法都先确认类型，不符合就返回 false。
##
## 约定：所有会进存档的类在读档时统一用这里的办法取值，不要各自写一套。
##
## JSON 的特点：里面的整数读出来是 float（3 会变成 3.0），所以读整数时 int 和 float 都接受，
## 但 float 必须没有小数部分。

## 读整数。成功时写入 out_value 并返回 true。
static func get_int(data: Dictionary, key: String, out_value: Array) -> bool:
	if not data.has(key):
		return false
	var raw: Variant = data[key]
	if raw is int:
		out_value[0] = raw
		return true
	if raw is float:
		# 先把未知类型的值装进带类型的变量，再调用类型化函数
		var whole: float = raw
		if is_whole_float(whole):
			out_value[0] = int(whole)
			return true
	return false


## 读浮点数。int 也可以接受（会转成 float）。
static func get_float(data: Dictionary, key: String, out_value: Array) -> bool:
	if not data.has(key):
		return false
	var raw: Variant = data[key]
	if raw is float:
		out_value[0] = raw
		return true
	if raw is int:
		var whole: int = raw
		out_value[0] = float(whole)
		return true
	return false


## 读布尔值。只接受真正的布尔值，不接受 0/1 或 "true" 这类写法。
static func get_bool(data: Dictionary, key: String, out_value: Array) -> bool:
	if not data.has(key):
		return false
	var raw: Variant = data[key]
	if raw is bool:
		out_value[0] = raw
		return true
	return false


## 读字符串。StringName 也可以接受。
static func get_string(data: Dictionary, key: String, out_value: Array) -> bool:
	if not data.has(key):
		return false
	var raw: Variant = data[key]
	if raw is String:
		out_value[0] = raw
		return true
	if raw is StringName:
		var text: StringName = raw
		out_value[0] = String(text)
		return true
	return false


## 读嵌套的字典。out_value 是长度为 1 的 Array，元素类型未知；
## 如果调用方需要确定的 Dictionary 类型（例如传给 from_dict），请用 get_typed_dict。
static func get_dict(data: Dictionary, key: String, out_value: Array) -> bool:
	if not data.has(key):
		return false
	var raw: Variant = data[key]
	if raw is Dictionary:
		out_value[0] = raw
		return true
	return false


## 读嵌套的字典，结果写进 Array[Dictionary]——取出的元素直接就是 Dictionary 类型。
static func get_typed_dict(data: Dictionary, key: String, out_value: Array[Dictionary]) -> bool:
	if not data.has(key):
		return false
	var raw: Variant = data[key]
	if raw is Dictionary:
		out_value[0] = raw
		return true
	return false


## 一个方便的写法：读整数并同时检查范围。越界视为失败。
static func get_int_in_range(data: Dictionary, key: String, minimum: int, maximum: int, out_value: Array) -> bool:
	if not get_int(data, key, out_value):
		return false
	var value: int = out_value[0]
	if value < minimum or value > maximum:
		return false
	return true


## 浮点数是否没有小数部分。
static func is_whole_float(value: float) -> bool:
	return value == floorf(value)
