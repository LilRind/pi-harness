# super-board 车道模型分配（本机约定）

> 记录时间：2026-12-09；第 1、6 节 2026-12-17 按聚合模式与 W1 钉死值重写。依据：run manifest `docs/super-board/runs/2026-12-02-pi-harness.md`、代理定义 `C:\Users\13374\.claude\agents\*.md` 原文、第一份 retro、2026-12-17 W1 钉死报告。事实都核对过原文；带“推断”字样的除外。

## 一、现状（2026-12-17 形态；12-09/10 原表见第二节讨论过程，现行政策见第六节，冲突以第六节为准）

代理定义在用户级目录 `C:\Users\13374\.claude\agents\`，所有项目共用，模型钉在 frontmatter 的 `model:` 字段上。2026-12-17 起模型值全部用聚合 id（ccswitch 聚合模式下有效）；⚠ Claude 侧裸模型名无效——代理把认不出的名字静默送到默认路由，不报错。供应商分工（主人 2026-12-17 裁定）：GLM 系列一律走智谱，其他系列（kimi、deepseek）走火山，火山托管的 GLM 型号不再使用。

| 角色 | 定义 | 模型 | effort | 备注 |
|---|---|---|---|---|
| 编排会话（orchestrator） | 无，就是当前会话 | 会话模型（健康默认路由） | 不适用 | 只编排，不干活 |
| Build 车道 | `implementer.md` | `ccs-claude-huoshan-2--deepseek-v4-1-flash-261214`（火山） | high | |
| QA 车道 | `qa-tester.md` | `ccs-claude-zhipu--glm-5.4[1m]`（智谱） | medium | run 前是 high，12-02 当天改的 |
| Review 车道 | `code-reviewer.md` | `ccs-claude-zhipu--glm-5.4[1m]`（智谱） | high | `tools: Read, Grep, Glob`，本机没有 shell |
| 真值核查（code-grounder） | `explore.md` | `ccs-claude-zhipu--glm-5.3-flash[1m]`（智谱） | low，核查时传 high | 便宜模型，出置信度分数 |
| 历史核查（historian） | `code-reviewer.md` | 同 Review | high | |
| 集成 | `merger.md` | `ccs-claude-zhipu--glm-5.2[1m]`（智谱） | high | 本次 run 没用到 |

权限分类器单独走火山 `glm-5-3-flash-260828`（`~/.claude/settings.json` 的 env，2026-12-04 定稿），目的是和会话分网关，防止两边同时被限流。

## 二、当时的讨论过程

1. **12-02 13:18 run 启动**：计划用 Codex 后端跑车道，配置里就是每车道一个模型：build=glm-5-3-flash，qa=deepseek-v4-1-flash，review=kimi-k3-1-pro（manifest 第 6 行）。
2. **12-02 14:34 换后端**：Codex 在 Windows 上以 CodexSandboxOnline 账户跑命令，读不到 keyring 里的 gh token，全部 401。换后端之前还试出两件事：glm-5-3-flash 的 build 车道没调任何工具就谎报 `advanced`；deepseek-v4-1-flash 真干活（68 次工具调用），卡在 gh 认证上。你选了方案 C：车道改用 Claude 子代理，代理定义钉火山模型（manifest 第 10 行）。
3. **换后端后落定的分配**：build=deepseek-v4-1-flash（implementer），qa 和 review=kimi-k3-1-pro。manifest 没有记 qa 从 deepseek 改成 kimi 的理由，这里不补。
4. **“build 和 review 必须不同模型”是你的要求**，manifest 里三次出现（106、116、143 行）：评审换路由时都先确认了“评审的模型不是 builder 的模型”才派发。
5. **12-02 16:13 QA 提速**：首轮 QA 测得 25.5 分钟、45 次调用，慢在 kimi 在 effort high 下每步都重新推演（四次超长思考占了全部输出 token 的 34%）。改法：`qa-tester.md` effort high 改 medium，定义里加一段“迭代时跑最窄的过滤，收尾再跑全集”。复测 4.4 分钟、12 次调用（62 行）。
6. **12-03 14:59 限流兜底**：火山网关 429，三个被切断的评审角色改派成 general-purpose 走会话路由（专用定义指向的就是被限流的那个路由）。当时会话在智谱 glm-5.4，评审仍然不是 builder 的 deepseek，要求没破。

## 三、为什么这样分

- **评审独立性**：评审和 build 用不同模型，两边的盲区不相关，评审不会和自己犯一样的错。这是你定的要求，每次派发都核对。
- **编排不干活**：super-board 的铁律，编排会话只派发和核对，所以编排用什么模型只影响协调质量，不影响产物。
- **真值核查用便宜模型**：code-grounder 和 historian 的产出是“引用的 file:line 是否存在”加置信度分数，flash 模型够用，核查时把 effort 提到 high。
- **网关分流**：车道在火山，会话在智谱，分类器后来也单独切到火山。一个网关限流不至于全停。12-03 的教训是当时车道和分类器恰好在同一个火山额度上叠加 429，之后分类器固定走一条独立的火山路由。2026-12-17 供应商分工改为「GLM 走智谱、其他走火山」后，分流逻辑照旧按供应商执行。

## 四、机制：模型是怎么钉上的

- Agent 工具的 `model` 参数只接受别名（sonnet、opus、haiku、fable），火山模型名传不进去。火山模型写在代理定义 frontmatter 的 `model:` 字段，调用时指定 `subagent_type` 就带上了。2026-12-17 起该字段钉的是聚合 id（如 `ccs-claude-huoshan-2--deepseek-v4-1-flash-261214`）；Claude 侧裸模型名无效（会被静默送到默认路由）。
- effort 在 frontmatter 是默认值，调用方显式传的 `effort` 参数优先。全局 `~/.claude/CLAUDE.md` 约定：implementer、code-reviewer、merger、interface-designer 默认 high；explore、researcher 默认 low，跨模块或进决策时传 high。
- 专用定义钉死一条路由。那条路由限流时，兜底是改派 general-purpose 走会话路由，派发前先确认 build 和 review 仍是不同模型。

## 五、已知的坑

- 专用定义和路由绑死，一家供应商整条限流时其专用车道一起失效（12-03 实际发生过，靠改派 general-purpose 恢复）。
- `code-reviewer` 在本机没有 shell（`tools:` 里没有命令工具），它要的命令输出得由编排方跑完存成文件喂给它。
- qa 和 review 现在同用智谱 glm-5.4（2026-12-17 起）。你的要求只约束 build 和 review 不同模型，这条不违反，但如果以后想让 QA 和评审也分开，改 `qa-tester.md` 的 `model:` 一行就行。
- config（`.claude/super-board/configs/pi-harness.json`）里的 `codex.model` 和 `usage_fallback: "codex"` 是 Codex 后端时代的遗留，已于 12-14 清理：两个字段都从 config 删掉了，删除前的副本是同目录的 `pi-harness.json.bak-20261214`。

## 六、评审引擎政策（2026-12-14 主人拍板；2026-12-17 更新默认供应商、kimi 保留与档位）

决策来源：Klaus 事项 33 提出，主人 12-14 拍板。五轴评审用固定的混合轴位，不再整轮换后端。

### 分配矩阵

| 评审轴 | 模板 | 引擎（Orca 的 agent） | 说明 |
|---|---|---|---|
| Spec | `rv-2a` | `codex` | 每轮固定走 Codex 节点，在 Codex 沙箱里读 diff |
| Standards | `rv-2b` | `claude` | cc worker，在 Git Bash 里工作 |
| 真值核查（code-grounder） | `rv-2c` | `claude` | 同上 |
| 历史核查（historian） | `rv-2d` | `claude` | 同上 |
| 沙箱外验证 | `rv-4` | `claude` | 要起子进程、构建和真实应用，只有 cc worker 能做 |
| 裁决（adjudicate） | `rv-5` | `claude` | 同上 |

### 命名体系

两套引擎的模型名不通用，写错一边就是错配。

- `agent=codex` 用裸模型名：`glm-5.4`、`glm-5.3`、`glm-5.3-flash`、`glm-5-turbo`；也收 `ccs-huoshan-2/` 前缀名。智谱裸名 `glm-5.4` 是 rv-2a 的默认。
- `agent=claude` 只认聚合 id：`ccs-claude-zhipu--*` 或 `ccs-claude-huoshan-2--*`（例如 `ccs-claude-zhipu--glm-5.4[1m]`）。⚠ 裸模型名在 Claude 侧无效：代理把认不出的名字静默送到默认路由（今天是 glm-5.3-flash，随默认路由变），不报错。
- 供应商分工（主人 2026-12-17 裁定）：GLM 系列一律走智谱；其他系列（kimi、deepseek 等）走火山。火山托管的 GLM 型号（`ccs-huoshan/glm-5-4-261123`、`ccs-huoshan/glm-5-3-flash-260828`）不再使用。
- 任何引擎都不用 xhyapi 渠道的模型，也不拿它做备用或故障转移（见用户全局规则）。

### 降级规则

1. `rv-2a` 恒为 Codex 节点，默认智谱裸名 `glm-5.4`。智谱不可用时停下并回报主人，由主人决定；不静默降级，不换成 kimi。
2. 禁止把 `rv-2a` 降级成 cc worker 加智谱模型。Spec 轴永远是 Codex 引擎。
3. 其余四轴同样是 `agent=claude` 不变，默认 `ccs-claude-zhipu--glm-5.4[1m]`（评审模型与实现模型不同）；kimi（`ccs-claude-huoshan-2--kimi-k3-1-pro-261024[1m]`）只留给合并前整线复审。

### halt 条款

智谱开不出 Codex 节点（`glm-5.4`）时，停下并回报主人，由主人决定。不静默降级，不自行换成别的引擎或别的渠道，不换成 kimi。

### 阶段档位（2026-12-17 主人定）

每次派单显式写 `--model` 和 `--effort`，不出现「实现默认档」这类有歧义的说法：

| 阶段 | 模型 | effort |
|---|---|---|
| 功能票实现 | `ccs-claude-zhipu--glm-5.3-flash[1m]` | high |
| 机械票 | 同上 | medium 试点，done-check 做闸门；不过就停旧起新回 high（同一个 worker 不中途改档） |
| spec 复审、票级复审 | `ccs-claude-zhipu--glm-5.4[1m]` | high |
| 合并前整线复审 | `ccs-claude-huoshan-2--kimi-k3-1-pro-261024[1m]` | high |
| 协调会话 | 固定默认路由 | — |

### 执行点：生成器硬闸

评审 spec 由 `.replay/lead/rv/gen.js` 从模板生成，路由在生成这一步就卡住：

- params 里的 `templates` 决定生成哪些模板，每个模板的引擎按上面的矩阵定，不能改。
- params 可以用 `ENGINES` 给每个模板写模型，例如 `{"rv-2a": {"agent": "codex", "model": "glm-5.4"}}`。`agent` 和 `ENGINES` 里写的引擎与矩阵不符，或者模型名用错了另一套命名体系，生成器直接报错并指出违规的模板名，一个文件都不写。
- 旧的整包开关 `ROUTE` 还认，但它和矩阵冲突时同样报错。只含 `rv-5` 的 params 写 `"ROUTE": "claude"` 可以照常生成。
- `rv-6`、`rv-7` 不在五轴之内，仍按旧规则：`ROUTE` 决定引擎，没写时是 Codex。
- 仓库的 `package.json` 是 `"type": "module"`，直接 `node gen.js` 会按 ES 模块解析而失败。要在 `.replay/lead/rv` 目录下用标准输入运行：`node --input-type=commonjs - <params.json> <outDir> < gen.js`。
