# 贡献规范

本文件是 00hold 项目的开发规则。每一条都尽量写成**可以被检查**的形式，而不是"建议"。
提交代码前请逐条对照。

## 目录约定

| 目录 | 放什么 | 禁止什么 |
|---|---|---|
| `game/scripts/core/` | 游戏规则。只处理数据，决定"会发生什么" | 引用任何节点类（`Node`、`Node2D`、`CharacterBody2D`…）、读写输入、访问场景树、调用 `push_error` |
| `game/scripts/world/` | 把玩家操作翻译成对 `core/` 的调用，并把结果反映到画面 | 自己保存一份"真相"（金币、日期、背包状态只能来自 `core/` 的对象） |
| `game/scripts/ui/` | 界面的显示与输入转发 | 修改游戏状态 |
| `game/data/` | 配置表（目前是 `.tsv`，用竖线分隔） | 写逻辑 |
| `game/tests/unit/` | 针对 `core/` 的单元测试，一个源文件对应一个 `test_<文件名>.gd` | 依赖场景树 |

## 规则

### 1. 规则层不认识引擎

`core/` 下的脚本只能 `extends RefCounted` 或不写父类，只能使用基础类型（`int`、`float`、`String`、`StringName`、
`Array`、`Dictionary`、`Vector2i` 等）和其他 `core/` 类。

这样做的直接好处：规则可以在没有画面、没有窗口的情况下被测试，测试跑完不到 10 秒。

```gdscript
# 正确：core/ 里的规则只接收数据，通过返回值给出结果
func plant(candidate_id: StringName, season: String, backpack: Backpack) -> bool:

# 错误：规则层去场景树里找节点
var inventory = get_tree().get_first_node_in_group("inventory")
```

### 2. 显式类型

所有变量、常量、函数参数和返回值都必须写明类型。`project.godot` 已把"未声明类型"等警告级别设为报错。

```gdscript
# 正确
var watered_days: int = 0
func water() -> bool:

# 错误
var watered_days = 0
func water():
```

### 3. 数据驱动

作物、物品、村民等"内容"写在 `game/data/` 的配置表里，代码只认 `id`，不认中文名。
**加一种作物不应该修改任何 `.gd` 文件。**

```gdscript
# 错误：把内容写死在规则里
if crop_name == "萝卜":
    growth_days = 4

# 正确：规则读表
var growth_days: int = crop.growth_days
```

配置表加载时必须校验：字段数、数值范围、`id` 是否重复。校验失败的原因写入 `last_error`，
**不要调用 `push_error`**（它是引擎的全局报错，会让规则测试出现"意外错误"）。

### 4. 一个入口改一件事

每类状态只有一个修改入口，别处只能调用它：

- 日期只能通过 `GameCalendar.advance_day()` 或 `pass_hours()` 改变
- 背包只能通过 `Backpack.add_item()` / `remove_item()` 改变
- 农田状态只能通过 `FarmPlot` 上的动作方法改变

### 5. 失败时不留半截数据

一个操作要么完全成功，要么完全失败。失败时**不能**扣了种子却没种上，也不能把作物收了却没放进背包。

```gdscript
# 先确认能成功，再一起改状态
if not backpack.remove_item(&"seed_" + candidate_id, 1):
    return false
crop_id = candidate_id
```

### 6. 规则改动必须带测试

`core/` 里每个公开方法都要有测试，至少覆盖三类情况：

- **成功**：正常调用得到预期结果
- **失败**：条件不满足时返回失败，且状态不变
- **边界**：0 个、刚好满、刚好差 1

测试命名用 `test_<被测行为>_<预期结果>()`，例如 `test_harvest_fails_when_backpack_is_full()`。
每个断言都写一句中文说明，说明"应该发生什么"，方便失败时定位。

**单元测试只覆盖 `core/`。** `world/` 和 `ui/` 下的脚本不在测试范围内，改了 `core/` 的函数签名或返回类型后，
务必在编辑器里运行一次主场景。持续集成会逐个加载所有脚本，任何一个加载失败都会让检查不通过。

### 6.1 判断测试结果要看文字，不能只看退出码

Godot 在脚本有解析错误时，进程的退出码仍可能是 0。所以"测试通过"的唯一标准是输出里出现
`All tests passed!`，且没有 `SCRIPT ERROR` 或 `Failed to load script`。

### 7. 存档兼容

所有会进存档的状态都要实现 `to_dict()` / `from_dict()`。`from_dict()` 必须：

- 校验每个字段的类型和范围，任何一项不合法就整体返回 `false`
- 失败时**不改动**当前状态

以后改动存档格式时，必须让旧存档仍能读取（或给出清晰的迁移），并在测试里加一条"旧格式能读"的用例。

### 8. 素材合规

- 不使用《星露谷物语》或任何商业游戏的图片、音频、地图、字体
- 只使用自制、CC0 或明确允许使用的素材
- 引入外部素材时在 `docs/CREDITS.md` 登记：名称、作者、来源链接、许可证
- 不下载、不参考任何"游戏反编译"仓库

### 9. 提交规范

一个提交只做一件事。提交信息的第一行用下面的格式：

```
<类型>: <做了什么，用中文写，不超过 50 字>
```

常用类型：`feat`（新功能）、`fix`（修 bug）、`test`（只改测试）、`docs`（只改文档）、`refactor`（不改行为的花重构）、
`data`（只改配置表）、`chore`（构建、工具）。

示例：`feat: 农田支持换季枯死`、`fix: 浇水后跨天不生效的问题`

### 10. 新增依赖要说明理由

引入新的插件或第三方代码前，先确认 Godot 自带能力做不到。在 PR 里写清楚：是什么、许可证、为什么需要。
第三方代码放在 `game/addons/`，**不要修改其中的文件**，并在 `LICENSE` 里登记。

## 提交前检查清单

- [ ] `godot --headless --path game -s res://addons/gut/gut_cmdln.gd` 输出里有 `All tests passed!`，且没有 `SCRIPT ERROR`
- [ ] 改动过的 `core/` 方法有对应测试（成功 / 失败 / 边界）
- [ ] 改过 `core/` 的函数签名或返回类型的话，在编辑器里运行过主场景
- [ ] 没有在 `core/` 里引用节点类或调用 `push_error`
- [ ] 新增内容写进了配置表而不是代码
- [ ] 改了存档格式的话，旧存档还能读
- [ ] 用到新素材的话，已在 `docs/CREDITS.md` 登记
