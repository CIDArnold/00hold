# 00hold · 零零后

> 你是重生的 00 后，回到了 2004 年的北方农村。这一次，童年要重新过一遍，大事也要干一场。

**零零后**是一款单机 2D 像素游戏：主角带着前世记忆重生到 2000 年的北方村庄（豫 / 冀 / 鲁风貌），2004 年 4 岁
开智。6 岁起解锁三大玩法——**种地、炒股、开厂**。种地借鉴《星露谷物语》，炒股用真实历史指数走势，
开厂需要说服父母配合。

这个项目想做的事只有一件：**让玩家想起自己的小时候。** 压水井、晒谷场、一毛钱的冰袋、夏天的知了声、
村里的水泥路和土路——每一样都可能是一个人的童年。

完整设计见 [docs/design/00_core_design.md](docs/design/00_core_design.md)。

![游戏画面](docs/screenshots/v2/gameplay_v0.3_x4.png)

## 当前状态

**第 1 个可玩版本（v0.1 核心循环）已可用。** 克隆后在 Godot 里按 F5，你就能在 2004 年的院子里：

- 走动（方向键），用 1–4 切换锄头 / 萝卜种子 / 水壶 / 空手
- 对着地按 E：锄地 → 播种 → 浇水；作物按"浇水天数"生长，睡觉（T）推进时间
- 成熟后空手按 E 收获，走到压水井旁按 R 把萝卜卖掉，钱进存钱罐
- 睡觉自动存档，下次启动读档继续

底层规则全部带单元测试：作物配置表（9 种北方作物）、农田状态机（含换季枯死）、格子背包、
日历、存钱罐、集市买卖、存档校验（坏档整体拒绝）。**125 个单元测试全部通过**。

第 1 期接下来的内容：开智序章剧情、幼儿园摘要日、赶集场景、游戏结束页。

## 本地运行

需要 [Godot 4.7.2](https://godotengine.org/download/archive/)（标准版即可，无需 .NET 版）。

```bash
git clone https://github.com/CIDArnold/00hold.git
cd 00hold
```

用 Godot 项目管理器导入 `game/` 目录下的 `project.godot`，按 **F5** 运行。

### 运行测试

把下面的路径换成你本机的 Godot 可执行文件路径：

```bash
# Windows
Godot_v4.7.2-stable_win64_console.exe --headless --path game -s res://addons/gut/gut_cmdln.gd

# macOS / Linux
godot --headless --path game -s res://addons/gut/gut_cmdln.gd
```

测试结果同时写入 `game/test-results/junit.xml`。每次向 `main` 分支推送或提交 PR，GitHub Actions 会自动运行全部测试。

> 注意：脚本有解析错误时 Godot 进程的退出码仍可能是 0，所以判断测试是否通过要看输出里的 `All tests passed!`，
> 而不能只看退出码。

## 操作

| 按键 | 作用 |
|---|---|
| 方向键 / WASD | 走动 |
| 1 / 2 / 3 / 4 | 切换工具：锄头 / 萝卜种子 / 水壶 / 空手 |
| E | 对着面前的地块干活（锄、种、浇、收） |
| R | 站在压水井旁，把背篓里的收成卖掉 |
| T | 睡觉：推进到第二天清晨，并自动存档 |

## 技术栈

| 技术 | 用途 |
|---|---|
| Godot 4.7.2 | 游戏引擎 |
| GDScript | 游戏逻辑（全部变量与函数显式标注类型） |
| GUT 9.6.1 | 单元测试 |
| GitHub Actions | 持续集成 |

## 项目结构

```
00hold/
├── game/                      # Godot 工程
│   ├── project.godot          # 含 6 条"违规即报错"的静态检查设置
│   ├── data/crops.tsv         # 作物配置表（改数值只改这里）
│   ├── scripts/
│   │   ├── core/              # 规则层：纯逻辑，不依赖任何节点，全部带单元测试
│   │   └── world/             # 世界层：把玩家操作翻译成对规则层的调用
│   ├── scenes/world/          # 主场景
│   ├── tests/unit/            # 单元测试
│   └── addons/gut/            # 测试框架（第三方，MIT）
├── docs/
│   ├── CONTRIBUTING.md        # 开发规范（必读）
│   ├── design/                # 设计文档
│   └── devlog/                # 开发日志
└── .github/workflows/tests.yml
```

## 开发规范

核心原则只有四条，完整版见 [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)：

1. **规则与画面分离。** `scripts/core/` 下的代码不引用任何节点类，因此可以脱离画面单独测试。
2. **数据驱动。** 作物、物品等用配置表定义，规则代码只读表；加一种作物不需要改代码。
3. **显式类型。** 所有变量和函数参数都写明类型。6 条静态检查规则在 `project.godot` 里设为"违规即报错"，
   不规范的脚本无法加载，测试会直接失败。
4. **规则改动必须带测试。** 覆盖成功、失败和边界三种情况。

## 参与贡献

欢迎 issue 和 pull request。提交前请确认：本地测试全部通过；新增的规则有对应测试；
一个 PR 只做一件事。详见 [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)。

## 致谢

- 玩法灵感来自 ConcernedApe 的《Stardew Valley》与《牧场物语》系列。本项目与它们没有任何关联，
  不使用其任何素材或代码。
- 单元测试使用 [GUT](https://github.com/bitwes/Gut)（MIT）。
- 立项调研时阅读过 [godot4-cozy-rpg-starter-template](https://github.com/jameswilliamhoward3-wq/godot4-cozy-rpg-starter-template)
  （MIT）等开源农场项目的源码；本项目未复制其中任何代码。

## 许可证

代码以 [MIT 许可证](LICENSE) 开源。第三方组件的版权声明见 LICENSE 文件。
