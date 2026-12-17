extends RefCounted
class_name Market
## 赶集卖货的规则。纯逻辑，不依赖节点。
##
## 第 1 版只有"按配置表价格卖"：卖价来自 CropDatabase 的 sell_price，不还价、不波动。
## 后续版本再加市场波动与讨价还价。卖出是原子操作：背包扣货与存钱罐加钱要么都成功，要么都不动。

var _crops: CropDatabase


func _init(crops: CropDatabase) -> void:
	_crops = crops


## 查一种作物现在的收购价。不认识的作物返回 0。
func price_of(crop_id: StringName) -> int:
	var crop: CropDatabase.Crop = _crops.get_crop(crop_id)
	return crop.sell_price if crop else 0


## 把背包里的某种作物全部卖掉，收入进存钱罐。
## 返回卖出的数量（0 = 没有货或价格异常，什么都没发生）。
func sell_all(crop_id: StringName, backpack: Backpack, bank: PiggyBank) -> int:
	var held: int = backpack.count_of(crop_id)
	if held <= 0:
		return 0
	var unit_price: int = price_of(crop_id)
	if unit_price <= 0:
		return 0
	# 先问能否放下钱再动货：SellData 侧保证原子性（钱罐永远收得下，这里仍是防御式写法）
	if not backpack.remove_item(crop_id, held):
		return 0
	if not bank.add(unit_price * held):
		# 理论上到不了：add 只在 amount<=0 时失败。真到了就把货还回去
		var _returned: int = backpack.add_item(crop_id, held)
		return 0
	return held
