extends RefCounted
class_name PiggyBank
## 存钱罐（钱包）的规则。纯逻辑，不依赖节点。
##
## 金额单位是"角"（2004 年口径），与 crops.tsv 的价格单位一致。
## 只进不出的存钱罐更符合"小孩攒钱"的感觉：花钱走 spend()，余额不足直接拒绝。

signal changed

var balance: int = 0


## 存入一笔钱。金额必须为正，返回是否成功。
func add(amount: int) -> bool:
	if amount <= 0:
		return false
	balance += amount
	changed.emit()
	return true


## 取出一笔钱。余额不足则一个都不取并返回 false（不允许部分支出）。
func spend(amount: int) -> bool:
	if amount <= 0 or amount > balance:
		return false
	balance -= amount
	changed.emit()
	return true


func can_afford(amount: int) -> bool:
	return amount > 0 and amount <= balance


func to_dict() -> Dictionary:
	return {"balance": balance}


func from_dict(data: Dictionary) -> bool:
	var out: Array = [0]
	if not SaveData.get_int_in_range(data, "balance", 0, 99999999, out):
		return false
	balance = out[0]
	changed.emit()
	return true
