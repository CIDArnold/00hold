extends GutTest
## Market 的规则测试：卖货、空手卖、不认识的货、原子性（钱货对得上）。


func _market() -> Market:
	var crops := CropDatabase.new()
	assert_true(crops.load_from_file(), crops.last_error)
	return Market.new(crops)


func test_price_comes_from_config() -> void:
	var market := _market()
	assert_eq(market.price_of(&"radish"), 5, "萝卜收购价应与配置表一致")
	assert_eq(market.price_of(&"corn"), 10)


func test_price_of_unknown_crop_is_zero() -> void:
	var market := _market()
	assert_eq(market.price_of(&"ufo_fruit"), 0)


func test_sell_all_moves_goods_to_money() -> void:
	var market := _market()
	var bag := Backpack.new(8)
	var bank := PiggyBank.new()
	assert_eq(bag.add_item(&"radish", 3), 3)
	assert_eq(market.sell_all(&"radish", bag, bank), 3)
	assert_eq(bag.count_of(&"radish"), 0, "货应清空")
	assert_eq(bank.balance, 15, "3 个萝卜 x 5 角")


func test_sell_with_empty_bag_does_nothing() -> void:
	var market := _market()
	var bag := Backpack.new(8)
	var bank := PiggyBank.new()
	assert_eq(market.sell_all(&"radish", bag, bank), 0)
	assert_eq(bank.balance, 0)


func test_sell_unknown_crop_does_nothing() -> void:
	var market := _market()
	var bag := Backpack.new(8)
	var bank := PiggyBank.new()
	assert_eq(bag.add_item(&"ufo_fruit", 2), 2)
	assert_eq(market.sell_all(&"ufo_fruit", bag, bank), 0, "没有收购价的东西卖不掉")
	assert_eq(bag.count_of(&"ufo_fruit"), 2, "货还在")


func test_sell_only_the_requested_crop() -> void:
	var market := _market()
	var bag := Backpack.new(8)
	var bank := PiggyBank.new()
	assert_eq(bag.add_item(&"radish", 2), 2)
	assert_eq(bag.add_item(&"corn", 4), 4)
	assert_eq(market.sell_all(&"corn", bag, bank), 4)
	assert_eq(bag.count_of(&"radish"), 2, "别的货不动")
	assert_eq(bank.balance, 40, "4 个玉米 x 10 角")


func test_total_of_a_full_session_matches_config() -> void:
	# 模拟第 1 期 demo 的完整经济循环：种 5 收 5 卖 5
	var market := _market()
	var bag := Backpack.new(8)
	var bank := PiggyBank.new()
	assert_eq(bag.add_item(&"radish", 5), 5)
	assert_eq(market.sell_all(&"radish", bag, bank), 5)
	assert_eq(bank.balance, 25, "第一桶金：25 角 = 2 元 5 角")
