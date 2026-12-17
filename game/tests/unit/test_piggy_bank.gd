extends GutTest
## PiggyBank 的规则测试。覆盖：存取、拒绝条件、边界、存读档。


func test_starts_empty() -> void:
	var bank := PiggyBank.new()
	assert_eq(bank.balance, 0)


func test_add_positive_amount() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(25))
	assert_eq(bank.balance, 25)


func test_add_rejects_non_positive() -> void:
	var bank := PiggyBank.new()
	assert_false(bank.add(0))
	assert_false(bank.add(-5))
	assert_eq(bank.balance, 0, "非法存入不应改变余额")


func test_accumulates() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(10))
	assert_true(bank.add(7))
	assert_eq(bank.balance, 17)


func test_spend_within_balance() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(30))
	assert_true(bank.spend(12))
	assert_eq(bank.balance, 18)


func test_spend_more_than_balance_takes_nothing() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(10))
	assert_false(bank.spend(11), "余额不足应拒绝")
	assert_eq(bank.balance, 10, "不允许部分支出")


func test_spend_from_empty_fails() -> void:
	var bank := PiggyBank.new()
	assert_false(bank.spend(1))


func test_spend_rejects_non_positive() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(10))
	assert_false(bank.spend(0))
	assert_false(bank.spend(-3))
	assert_eq(bank.balance, 10)


func test_spend_exact_balance_empties_it() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(10))
	assert_true(bank.spend(10), "花光全部余额是合法的")
	assert_eq(bank.balance, 0)


func test_can_afford() -> void:
	var bank := PiggyBank.new()
	assert_false(bank.can_afford(1), "没钱时买不起")
	assert_true(bank.add(5))
	assert_true(bank.can_afford(5), "刚好买得起，边界应包含")
	assert_true(bank.can_afford(1))
	assert_false(bank.can_afford(6))
	assert_false(bank.can_afford(0), "0 元不算一次购买")


func test_save_and_restore_round_trip() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(88))
	var restored := PiggyBank.new()
	assert_true(restored.from_dict(bank.to_dict()))
	assert_eq(restored.balance, 88)


func test_restore_rejects_bad_data() -> void:
	var bank := PiggyBank.new()
	assert_true(bank.add(5))
	var bad_cases: Array[Dictionary] = [
		{"balance": -1},
		{"balance": "many"},
		{"balance": 1.5},
		{"money": 5},
	]
	for bad in bad_cases:
		assert_false(bank.from_dict(bad), "应拒绝: %s" % str(bad))
	assert_eq(bank.balance, 5, "读档失败不应改动余额")


func test_restore_accepts_zero_balance() -> void:
	var bank := PiggyBank.new()
	var empty: Dictionary = {"balance": 0}
	assert_true(bank.from_dict(empty), "余额 0 是合法存档")
	assert_eq(bank.balance, 0)
