# super-board 全流程闭环通用指导（Orca 编排）

- 版本：2026-12-15，v2 草案（落盘目标：pi-harness `docs/super-board/flow-guide.md`，tracked；本文件是草稿，待 Klaus 复核后落盘）
- 前版：2026-12-10 v1，保留在 `C:/Users/13374/IdeaProjects/Learning/遗留任务/super-board/` 作历史版本，不再更新
- 适用：任何仓库的一个 issue（feature 或 bug）。看板内自动跑，看板外按本文件；从 `/to-spec` 起的斜杠流程须主人本人参与。
- 读者：执行闭环的协调者（Claude Code 会话）。开工前读完第 0 到 5 节，第 6 到 8 节按需查。
- 依据：主人 2026-12-09 到 12-15 的裁决、第一刀/第二刀实测、s-b 托管技能原文、12-14 e588 合并尾巴新形态、12-15 评审引擎政策。

## 0. 优先级

出现冲突时按这个顺序听：

1. 主人当次的启动指令，包括里面的授权范围。
2. 目标仓库自己的规则（仓库根的 `AGENTS.md`）。
3. super-board（s-b）托管技能。看板内的一切以它为准。
4. 技能 `pi-harness-sb-flow`（Klaus home：`C:\Users\13374\.orca\bots\klaus\skills\pi-harness-sb-flow\SKILL.md`）：pi-harness s-b 流程的权威入口，self-contained，可直接闭环。本文件辅助它，两者冲突时改本文件；s-b 托管技能（上一条）仍管看板内机制。
5. 本文件。它只写 s-b 没有覆盖的部分：Orca 怎么接、看板外怎么做、什么时候找人。

本文件和 s-b 的原文对不上时，改本文件。本文件与 `docs/super-board/flow-guide.md` 落盘版冲突时，以落盘版为准。

## 1. 启动：收到指令后先做的三件事

启动指令的样例：「按通用指导把 pi-harness 的 issue #N 全流程闭环」。

1. **记下参数**：仓库、issue 编号、是 feature 还是 bug、指令里写没写授权。
2. **做 5.1 的开跑前核对**。完成标准：清单每一项都有结论。发现的问题自己定，只有 5.3 列的情况才问主人。
3. **确认授权**（5.2）。指令说了执行到闭环，就接着往下走；指令里另有限定，就在第一个 GitHub 写入之前问一次，把整条链要的写操作一次问清。

动 Orca 之前先取版本匹配的指南：`orca skills get orchestration`。

从 `/to-spec` 起的斜杠流程（含 `/to-tickets`、`/implement-spec`、`/super-board`）必须由主人本人在场、本人敲命令。协调者不得代跑，也不得无人值守自动进入；每到一个节点停下来，请主人参与并明确继续。

## 2. 看板外 · 入口：把 issue 变成工单

### 2.1 标准入口：用户给了一个 issue

- 工单落在看板所在的仓库里。issue 在别的仓库（比如上游）时，在看板所在的仓库建一个镜像 issue，正文开头关联原 issue。镜像 issue 就是看板上那张卡，Done 时由 s-b 关闭；原 issue 在上游合并时关闭，闭环看的是原 issue 的状态。
- 正文按 s-b 的工单格式写（`references\ticket-format.md`；pi-harness 主检出里的副本是 `docs\agents\issue-tracker.md`）：Problem、Context、Fix、Acceptance Criteria、Risk、Blocked by；bug 加 `## Evidence`。写工单的 worker 先读代码和 issue 里的证据，把 AC 写成测试能断言的句子。
- 标 `bug` 或 `feature`。两种标签走同一条路：Ready → Building → QA → Review → Done。
- 由 Claude worker 写，因为它要读代码，可能要跑复现步骤。
- **入口确认门（2026-12-10 主人定，不适用启动授权的「不再逐门问」）**：collect → to-spec → to-tickets 这条链不能省，用户必须手动参与。工单正文写好后，把派生的验收标准和修法贴到 Orca item 上请用户确认（`--status needs-you` 一次），用户点头才把卡放进 Ready 开 Build。用户自己写的 issue 已带验收标准时，AC 视为已确认，但派生的修法（Fix）仍要过目一次。
- **12-15 流程形态**：主人直接敲 `/` 命令进流程，每到一个节点停下请主人参与；协调者只准备材料和选项，不代替主人决策，也不自动跨过节点。
- 完成标准：按 `ticket-format.md` 自查通过（六段齐全，AC 是 2 到 5 条可检查的句子，标题和标签合规），卡在 Backlog 或 Ready。`super-board lint` 是交互式的，会向当前会话提问，主人在场时才跑；AFK 时用自查代替。

### 2.2 其他入口

- `wayfinder` → s-b：方案定了再建票，做法同 2.1。
- `super-collect` → s-b：由技能自己产出 findings 和票，票数门槛按 super-collect 的正文（1 到 5 张走 `implement-spec`，6 张以上进看板）。走 `implement-spec` 的小票做完直接跳到第 4 节的交付。这条链的用户参与不能跳过：super-collect 先 dry-run 把候选清单给用户看，to-spec 的 spec、to-tickets 的票都要用户筛过才往下走；票进看板之后才是自动化段。`/to-spec` 及之后的命令由主人本人敲。

### 2.3 每日收集管道（2026-12-14 起）

- 自动化「pi-harness s-b 每日收集（每天 9:00）」挂在 Swarm-Lead 名下，跑它自己的会话（Orca 限制：bot 自动化不能带 `--workspace`）。提示词先 `cd` 到 fork main checkout（`C:/Users/13374/IdeaProjects/Learning/pi-harness`），再运行 `/super-collect`。
- 跑法：dry-run 默认；每条候选一个全新验证者；验证和去重不跳过；findings doc 落 `docs/super-board/findings/`；撞限额不硬重试整批。
- 完成后 handoff 给 Klaus（无新发现也发一行）；成功标记 `klaus-sb-collect-done.txt`；保活窗口 9–12 点。
- Klaus 收到后落一张筛选 needs-you 卡，由主人筛选。主人筛完，从 `/to-spec` 起由主人本人敲命令，Klaus 在总管入口每到一个节点请主人参与并明确继续。
- `prs` 源按主人 12-14 选择的方案 a：每轮 `collect_prs.py` 显式 `--repo wangmiaozero/pi-harness`，不改共享 repo.remote、不改配置或全局脚本（共享 remote 仍指向 fork，供看板/合并门使用）。

### 2.4 回流

一次闭环到原 issue 关闭为止。合并之后回到 `super-collect` 是下一轮的入口，启动指令里写了「闭环后继续 super-collect」才接着跑。

## 3. 看板内：照 s-b 的流程跑

### 3.1 依据

| 要查什么 | 去哪查 |
|---|---|
| 每个 wave 怎么规划、派车道、对账 | `references\run-workflow.md` 的「The wave loop」 |
| 协调者该做什么 | `references\run-workflow.md` 的「Orchestrator delegation contract」 |
| 开跑前的前置条件 | `references\run.md` 的「Preconditions」；`run-workflow.md` 的「Preconditions (before the first wave)」 |
| Builder、Tester、Reviewer 各自的生命周期 | `references\run.md` 的「Lane lifecycles (per card)」 |
| 合并怎么做，卡片什么时候算 Done | `references\run.md` 的「Merge protocol (Reviewer only)」 |
| 分支和 PR 的约定 | `references\run.md` 的「Branch + PR model — one branch, one PR per issue」 |
| 车道 worker 上岗时要做什么 | `references\run.md` 的「Worker contract (every lane on claim)」 |
| 评论和交接的节奏、写法 | `references\run.md` 的「Commenting cadence (issue + PR, every lane)」；`references\writing-standard.md` |
| 工单格式 | `references\ticket-format.md` |
| 什么时候停，卡住了怎么写 | `references\run.md` 的「Halt gates」；`references\block-template.md` |
| 三条车道各自怎么做 | 技能 `super-build`、`super-qa`、`super-review` |

s-b 的路径都相对于 `C:\Users\13374\.claude\skills\super-board\`，车道技能在 `C:\Users\13374\.claude\skills\` 下。托管技能会更新，按标题找，行号以当时的文件为准。

### 3.2 规定

**看板内的每一步都按 s-b 的原文做。** 标签、车道、worktree 和分支的约定、评论和交接的格式、打回和 Blocked 的条件、合并门和它的退出码、Done 的含义，全部照 s-b。s-b 的原文和 3.3 的接法有出入时，接法让路。

提交从一开始就按上游 `AGENTS.md` 写（作者、标题、trailer），因为这些提交最终会进上游。

**提交正文类的发现记「交付门」，不打回 Build**（主人 2026-12-10 拍板）：PR 各提交的 body 违反上游 AGENTS.md §5/§6（写内部实现、测试覆盖等）时，评审记为交付门 Nit（owner 记 delivery，不开线程）；正文合规在两处打包点强制——合并门 spec 里写死合规的 squash 正文（不许原样抄 PR 提交 bullet），上游交付模板第 2 步本来就改写交付提交的正文。提交主题（subject）和作者署名不在此列，照常按 s-b 评审。

### 3.3 Orca 怎么接

s-b 原生用会话内的子代理当车道 worker。这里只换这一处：

- **协调者**就是 s-b 说的 orchestrator：核对前置条件，每个 wave 规划和派车道，wave 结束对账，向用户报告。产品工作（写代码、测试、评审、修复）全部交给 worker。
- **车道 worker 是 Orca worker，三条车道都用 Claude。** 车道 worker 要在 GitHub 上认领卡片、写评论、推分支，Codex 的沙箱做不了。spec 的核心是一句：「按 `<车道技能>` 和 `run.md` 的 `<车道生命周期>` 处理卡片 #N」，再加上环境事实和要回报的结论。
- **唤醒**：起 worker 之后结束回合，由 `worker_done` 唤醒再派下一个。第一刀验证过五轮。
- **Codex 做车道里的只读子步骤**：评审的两轴、真值核查、历史核查、jsdom 探针，各用不同模型，产出交给该车道的 Claude worker，由它按 s-b 的评论规范写回 issue 和 PR。
- **沙箱里的测试失败**先交给 Claude worker 在沙箱外复核，复核结果再进裁决。
- **并行默认**（主人 2026-12-10 定）：多卡的车道、评审、裁决全并行——工作区独立、无文件重叠；真互斥只有合并门（克隆+桌面锁）和 Electron E2E（桌面锁）。串行只是配额应急，主人说了才串。
- **取证与五轴同批**：取证运行（rv-4）和评审五轴一批派出，不等任何合并门。取证是只读的，排队没有任何收益。
- **QA 拆两组并行**（token 换墙钟，主人 2026-12-10 同意）：单测+突变组（不占桌面）一个 worker，Electron E2E 组（占桌面锁）一个 worker，两组报告齐了再进评审。
- **Codex 的边界**：断网，禁止子进程。装依赖、全量单测、构建、E2E、`gh` 都交给 Claude worker。
- **worker 触发不了某个技能时**，让它直接读 `C:\Users\13374\.claude\skills\<name>\SKILL.md` 照做。

看板内的完成标准：卡片走到 Done，并且按 s-b 的 Merge protocol 第 3 步确认合并结果已经在 base 分支上。

### 3.4 s-b 自己定义的停机和要人之处

`run.md` 的「Halt gates」表列了 s-b 什么时候停，照它做。停下来的原因里，要人来解的有：

- 合并门退出码 7（策略把这个合并路由给人：money、auth、schema、改动过大，或者配置要求人工合并）和 8（迁移等只有人能做的步骤）。卡进 Blocked，issue 和 PR 标 `needs-you`。
- 认证过期，或者前置条件复验失败。
- 需要破坏性操作（生产部署、删库、换密钥）。
- `rebuild_cap` 用完：卡进 Blocked。

遇到就按 `block-template.md` 写清楚卡在哪、怎么解除，然后报告用户。

合并冲突和过期的分支不算要人的事：卡回 Ready、标 `loop:rebase`，由 Build 做 rebase（「The rebase pass」）。

🙋 的解除方式是人本人评论 `done`。s-b 的 Trust boundary 写明 agent 永远不替人写这个 `done`；agent 用的是用户的 GitHub 身份，也不例外。

### 3.5 评审引擎政策（2026-12-15，主人拍板；默认供应商与 kimi 保留 2026-12-17 更新）

五轴评审用固定混合轴位，不再整轮换后端：

| 评审轴 | 模板 | 引擎（Orca 的 agent） | 说明 |
|---|---|---|---|
| Spec | `rv-2a` | `codex` | 每轮固定走 Codex 节点，在 Codex 沙箱里读 diff |
| Standards | `rv-2b` | `claude` | cc worker，在 Git Bash 里工作 |
| 真值核查（code-grounder） | `rv-2c` | `claude` | 同上 |
| 历史核查（historian） | `rv-2d` | `claude` | 同上 |
| 沙箱外验证 | `rv-4` | `claude` | 要起子进程、构建和真实应用，只有 cc worker 能做 |
| 裁决（adjudicate） | `rv-5` | `claude` | 同上 |

注（2026-12-17）：ccswitch 已切聚合模式，`ccs-*` 聚合 id 重新有效（12-15 起「网关拒全部聚合 id」的状态成为历史）。⚠ Claude 侧裸模型名无效：代理把认不出的名字静默送到默认路由，不报错。现行路由、档位与复审排法以 Klaus `memory/dispatch-rules.md` 模型路由节为准。

- **rv-2a 恒为 Codex 节点**，默认智谱裸名 `glm-5.4`；智谱不可用时停下回报主人（不换成 kimi）；**禁止把 `rv-2a` 降级成 cc worker 加智谱模型**。其余四轴同样是 `agent=claude` 不变，默认 `ccs-claude-zhipu--glm-5.4[1m]`（评审模型与实现模型不同）；kimi 只留给合并前整线复审。
- **命名体系**：`agent=codex` 用裸模型名（`glm-5.4`、`glm-5.3`、`glm-5.3-flash`、`glm-5-turbo`）或 `ccs-huoshan-2/` 前缀名；`agent=claude` 只认聚合 id（`ccs-claude-zhipu--*` / `ccs-claude-huoshan-2--*`）。写错一边就是错配。GLM 系列一律走智谱，火山托管的 GLM 型号不用（2026-12-17 主人裁定）。
- **执行点**：`.replay/lead/rv/gen.js` 按模板引擎硬校验，`rv-2a` 违规直接 throw；引擎或模型命名与矩阵不符时一个文件都不写。开跑前先核对 gen.js 政策校验通过；任何引擎偏离需主人确认。
- 任何渠道都不用 `ccs-xhyapi-*`，也不拿它做备用或故障转移。

## 4. 看板外 · 交付：从 Done 到 issue 关闭

Done 的含义是「代码在看板的 base 分支（fork `staging`）上」。把它送到上游，按 2026-12-14 e588 的新形态：**从基于最新上游 main 的已审交付分支直开上游 PR，不经 fork staging 中转**。执行者是一个 Claude worker（kept open），后面几步续派它，它记得分支、PR 和验证方法。

同一批次有多条交付线碰到同一个文件时（首例 #40/#41 的 `agent.test.ts`）：两条线的 PR 正文互相引用，提示合并顺序；先落 `main` 的那条线不动，后落的线在修复轮（4.3）里 `merge origin/main`，并把调用点改成自己的口径（只动测试调用点属于 I1 类预判点，不算范围外）；任何新提交都会让已审快照失效，照既定做法做增量复审并重新过门。

### 4.1 建交付分支并开上游 PR

- 从上游默认分支（`wangmiaozero/pi-harness` 的 `main`）的最新提交切出交付分支 `upstream-delivery-<slug>`，只带上本 issue 的已审改动（cherry-pick 或等价的最小提交）。三点 diff 的共同祖先就是上游 HEAD，PR diff 只含已审改动，没有「同步 staging」前置步骤。
- 在干净的检出里按上游 `AGENTS.md` 要求的验证跑一遍。
- 交付分支的 HEAD 就是复审对象；复审在该 SHA 上通过后，合并门 pin 这个 SHA（见 4.4）。复审之后任何新提交都会让该 SHA 失效，必须重新复审、重新过门。
- 推到 fork，向上游开 PR。标题和正文按上游的规则写。正文关联原 issue：PR 解决了整个 issue 就写 `Closes #N`，只解决一部分就写 `Refs #N`（wishlist 多子项用 `Addresses #N`，避免合并时自动关掉整个 issue）。
- 完成标准：PR 相对上游默认分支只有本 issue 的提交；每个提交的 author 和 committer 都是用户本人；交付分支 HEAD 与已审 SHA 一致。
- 候选池的优化/重构类（主人 2026-12-15 拍板，首例 #41）：照常单独提上游 PR。上游只认 `feat:` / `fix:` 标题，纯重构用 `refactor:` 标题，正文直说动机并问维护者收不收；唯一例外是作者明确说不接收优化结构的 PR，这时停下并报主人。候选池的发现没有上游 issue 可关联时，PR 正文不写 `Closes` / `Refs`。

### 4.2 等 CI

**fork CI 不作门，上游 PR 的全套 CI 是唯一 CI 门。** 同一份代码在 fork 上的 CI 红绿不读、不作为放行依据（fork Actions 已关，见 6.4）。

同一个 worker 阻塞等待：用 `gh event listen --resource <PR 地址> --event com.github.pull_request.check_suite.status.changed.v1 --timeout 10m`，每次事件后再读一次 `gh pr checks`；最多 6 轮、总时长不超过 90 分钟。不轮询，不跑 `gh run watch`，不安排后台或定时监控。这是上游「禁止盯 CI/CD」的唯一例外，由用户 2026-12-09 批准，只限这一步。

完成标准：拿到一次 `gh pr checks` 的结果，全绿且无未解决评审线程，或者有明确的红。

flake 上报协议（2026-12-16）：红绝不合并不变；CI 红先 `gh run rerun <run-id> --failed` 重跑失败的 job（不加提交），最多两轮，两轮仍非全绿就带证据（红 job 清单、与 PR diff 的交集分析、两轮互为镜像的对照）报主人裁决（flake 豁免合并、继续等上游修，或放弃该 PR），裁决权在主人，agent 不自行豁免。

### 4.3 修复回路

check 有红就走回路，直到全绿：

1. 续派交付 worker 查原因、修复。查因用 `superpowers:systematic-debugging`，验证按上游 `AGENTS.md` 规定的顺序，声称修好之前按 `superpowers:verification-before-completion` 拿到证据。
2. 修复动到了产品代码时，推送之前让一个不同模型的 Codex 只读看一遍 diff。只动 CI 配置时省略这一步。
3. 推送，回到 4.2。新提交产生新的 HEAD，回到 4.1 的「复审 + 重新过门」，不能沿用旧 SHA 的放行。

中断条件在 5.3。

### 4.4 合并

**上游 CI 全绿且没有未解决的评审线程才合并；红状态绝不合并。fork CI 不作为门。**

- 合并门照旧 pinned 已审 SHA：交付分支 HEAD 必须等于已审 SHA 才放行（`super-board-merge-gate.sh --config <cfg> --pr <PR> --expect-head <sha>` 或等价的上游模式）。退出码 6（HEAD 在复审后移动）表示证据作废，重审后再走。
- 退出码 7（人工门：money/auth/schema/超 400 行）、8（迁移等人步骤）、9（验证就绪）、79（GitHub 证据不可用）按 s-b 与 3.4 处理，停手回报。
- 合并方式按上游已有 PR 的先例（PR #24 用 merge commit；#39 同样是 merge commit）。合并由 agent 执行：用户 2026-12-10 确认自己是贡献者、可以合并。
- 已知机制事实：主检出 `.git/hooks/pre-push` 身份钩子拦「非 main 推自己 fork」，带上游提交的 merge push 需其文档化旁路 `--no-verify`（新创作内容提交不需要）。GitHub PR `changedFiles` 在 base 更新后可能缓存不重算，轮询无效时关/重开 PR 强制重算。

### 4.5 确认关闭

`gh issue view N --json state` 是 `CLOSED`，闭环结束。合并之后 issue 还开着（正文没用关闭关键字，或者维护者又打开了）时，报告用户并停下，替维护者关 issue 要用户点头。

### 4.6 staging 的定位

- fork `staging` 仍是看板的 base 分支（Build → QA → Review → Done 的合并落点），也是所有交付 squash 的后台集成线。
- **不再挡在任何关键路径上**：交付分支直接从上游 main 切出，不需要先同步 staging，也不需要在 staging 上做交付前验证。
- 例行保养：每个上游 release 之后（或每次合并尾巴之后）把 staging 同步到 `origin/main` 一次；同步冲突照旧「精细裁决、保留双方语义、冲突即停」。
- staging 落后 main 时，以 staging 为 base 的 PR diff 会裹挟全部上游更新，导致 github-read 证据截断；门要在交付分支或已同步 base 上跑。

## 5. 授权、核对、什么时候找人

### 5.1 开跑前核对

全部只读或本地。发现的问题自己定，只有 5.3 列的情况才问。

| 查什么 | 怎么查 |
|---|---|
| issue 还在，还没人做 | `gh issue view`；上游的 open PR 列表 |
| 权限模式 | 长任务开跑前让主人把会话切「完全访问」（auto 模式的安全分类器与 worker 同路由，那条路由限流时协调者自己也会瘫）；worker 的权限边界全部写在任务书硬限制里。分类器限流时立即报告主人切模式，不反复重试 |
| 哪条路由有额度 | `node C:/Users/13374/.claude/scripts/ccs-quota-widget.mjs`（只读凭证、5 分钟缓存，输出如「智谱 5h90% 周25% · 火山 5h100% 周68% 月84%」）：5h 低于 ~20% 的路由不排长任务；据此选 `--model` 和并发数，周限额紧的路由优先留给短任务 |
| 评审引擎政策 | 核对 `.replay/lead/rv/gen.js` 政策校验通过（`rv-2a` 必 codex 裸名，`rv-2b/2c/2d/rv-4/rv-5` 必 claude `ccs-*`，违规直接 throw）；任何偏离先问主人 |
| s-b 的前置条件 | 按 `run.md` 和 `run-workflow.md` 的 Preconditions；`pre-flight.md` 要全是 `[✓]` |
| base 分支能不能冷跑通 `verify_commands` | 在干净的检出上跑一遍。跑不通会卡住看板里的合并门 |
| 配置里合并由谁做 | 读 config 的 `merge_policy`。策略要求人工合并时，开跑前问用户一次要不要改 |
| s-b 的脚本和配置在哪 | pi-harness 在主检出的 `.claude\` 下，Orca 工作区里没有 |
| 合并门要的克隆在不在 | 先例是主检出的 `.claude\sb-gate\fork`（origin 指向 fork 的克隆） |
| `gh event listen` 能不能订阅上游仓库 | 短超时试一次；历史上两轮零事件，按 4.2 的 10 分钟轮次兜底 |
| 机器上有没有第二个协调者 | 别的会话在动同一个看板时，先让它停 |
| 模型 id 还能用 | 每种 agent 和模型的组合，开跑前用一次只读任务试；codex 用裸名，claude 用 `ccs-*` 前缀 |

### 5.2 授权

授权只来自用户当次的启动指令。

- 指令说「执行到闭环」「从头到尾」，就授权走到闭环需要的写操作：建镜像 issue 和卡、在看板上评论和移动卡片、提交、推送、开 PR、合并。不再逐门问。
- 读 GitHub、读代码、本地分支和 worktree、起 worker，直接做。
- 每次单独问的：改写已经推送的历史、强推、往上游写 PR 和它的正文之外的东西、删除用户的文件。
- **不受「不再逐门问」覆盖的必经门**：①入口段的用户参与——工单派生的 AC 和修法要先请用户确认再开 Build（见 2.1）；super-collect 链的候选清单、spec、票先请用户筛再进看板；②从 `/to-spec` 起的斜杠流程必须主人本人参与，每一个节点停下确认。用户确认之后，卡进看板到合并（Build → QA → Review → 上游 PR → CI → 合并）才进入自动化段。
- **外发与不可逆动作只认主人原话（12-11/12-14/12-15 三次实测）**：执行环境的安全检查只放行「主人本人在执行者会话里、点名目标的原文」；事项卡片上的批准、协调者的转达都不算。被拦即停回报，由 Klaus 给主人递「复制即用」的批准语，请主人原话打字发这句，不要给可点击选项。

### 5.3 回来找用户的时机

- **看板内**：s-b 定义的 Blocked 和 halt gate（3.4）。
- **交付时**：CI 里同一处连修两轮还是红的；CI 超过 90 分钟没有结果；交付提交挪到上游时冲突牵涉到特性本身的设计；合并之后 issue 还开着。
- **任何阶段**：要用 5.2 里每次单独问的动作；范围明显变大（比如修一个 bug 要改数据格式）；开跑前核对里有会卡住后面合并门的失败；评审引擎需要偏离 3.5 的政策。
- 找人时一次说清：卡在哪，试过什么，需要用户做的决定是什么。

### 5.4 收尾

闭环结束时做一次。阶段中间只维护看板上的状态。

1. 按 s-b 的 Run manifest 写这次的记录（`run.md` 的「Run manifest」），放在不进 PR 的位置。
2. 用 `project-handoff` 存档。
3. 向用户报告：结果（PR、合并提交、issue 状态）、各角色的 token 用量、中途找了几次人和原因、这次新学到的东西。通用的经验回写到第 8 节。

## 6. 本机事实

Orca、模型、沙箱是本机的，换机器要重查。核实日期：2026-12-15。

- `LilRind/pi-harness` 的 GitHub Actions 已关（2026-12-10 主人确认）：每轮迭代推送不再自动触发六平台 CI run。闭环不读 fork CI 的红绿——验证全部本地做，交付只盯上游 CI；要恢复改回 `actions/permissions {"enabled":true}`。其他 fork 的设置独立，不受影响。

### 6.1 Orca（1.4.309）

- CLI：`C:\Users\13374\AppData\Local\Programs\orca\resources\bin\orca.exe`。每次写完整路径；多行文本写进文件，用 `--spec-file`、`--body-file`。
- 起 worker：`orca orchestration worker-start … --worktree new-child --name <n> --base-branch <本地分支> --setup skip --agent claude|codex --model <id> --effort high [--keep-open] --json`。pi-harness 在 Orca 里的 setup 脚本是 `pnpm install`，所以传 `--setup skip`，让 worker 自己装。
- 续派：`orca orchestration send --environment local --to dispatch:<已结束且 kept open 的 worker> --subject "…" --body-file <path> --json`。回执 `delivery: "follow_up"`。Claude 和 Codex 都保留上下文，上下文会累积。
- 查询和释放：`orca orchestration worker-show --environment local --dispatch <id> --json`、`orca orchestration worker-list --environment local --json`、`orca orchestration worker-release --dispatch <id>`。`worker-show` 不返回模型字段，审计记派发时传的 `--model`。
- 工作区在 `C:\Users\13374\orca\workspaces\<repo>\<name>`，是主仓库的 linked worktree。`origin` 是上游，`fork` 是用户的 fork。
- Orca 不记 token 用量。统计脚本在第一刀的归档里：`C:\Users\13374\IdeaProjects\Learning\pi-harness\docs\super-board\runs\issue-2-review-qa\orca-replay-pr4\tools\`。

### 6.2 模型

不用任何 `ccs-xhyapi-*`（按量计费）。评审和 Build 用不同模型，两个评审轴也错开。协调类聊天固定跑健康默认路由，不单独换强档；升档只发生在 worker 层。**每次派单显式写 `--model` 和 `--effort`，不写「实现默认档」这类有歧义的说法。**

| 用途 | agent | `--model` |
|---|---|---|
| 编排会话 | Claude | 健康默认路由（会话模型；不单独换强档） |
| 车道 worker（Build、QA、Review）、交付、CI 修复、沙箱外验证 | Claude | `ccs-claude-zhipu--glm-5.3-flash[1m]`（功能票 high；机械票 medium 试点、done-check 做闸门；额度紧按 dispatch-rules 档位换） |
| Spec 轴（rv-2a） | Codex | 裸名 `glm-5.4`（智谱；不可用停下问主人，不换 kimi；禁止 cc+智谱） |
| Standards 轴（rv-2b） | Claude | `ccs-claude-zhipu--glm-5.4[1m]`（智谱强档，评审模型与实现不同） |
| code-grounder（rv-2c） | Claude | `ccs-*` 前缀，按 lane-models §6 |
| historian（rv-2d） | Claude | `ccs-*` 前缀，按 lane-models §6 |
| 沙箱外取证（rv-4） | Claude | `ccs-*` 前缀，按 lane-models §6 |
| 裁决（rv-5） | Claude | `ccs-*` 前缀，按 lane-models §6 |

注（2026-12-17）：ccswitch 已切聚合模式，表中 `ccs-*` 聚合 id 重新有效（12-15 起「网关拒全部聚合 id」成为历史）。⚠ Claude 侧裸模型名无效：代理把认不出的名字静默送到默认路由，不报错。现行路由与档位以 Klaus `memory/dispatch-rules.md` 模型路由节为准。

kimi 在 Claude worker 上的 id 是 `ccs-claude-huoshan-2--kimi-k3-1-pro-261024[1m]`，只留给合并前整线复审。Claude Code 里车道代理定义钉的路由见 `lane-models.md`。

### 6.3 沙箱

- **Codex**：`~\.codex\config.toml` 里 `network_access = false`，并且禁止子进程。装不了依赖，调不了 `gh`；全量单测里依赖子进程的用例会假失败；跑不了 `pnpm compile` 和 Electron E2E。进工作区用 `git -c safe.directory=<工作区> -C <工作区> …`。发 `worker_done` 的 `orca send` 要提权，会多一个审批子会话。
- **Claude worker**：没有沙箱。

### 6.4 pi-harness 的 s-b 现场

- 脚本和配置在主检出 `C:\Users\13374\IdeaProjects\Learning\pi-harness\`：`.claude\bin\super-board-*`、`.claude\workflows\super-board-wave.js`、`.claude\super-board\configs\pi-harness.json`。看板是 fork `LilRind/pi-harness` 的 Project #2，列是 Backlog、Ready、Building、QA、Review、Blocked、Done。配置里 base 是 `staging`，合并策略是 `auto`，单卡超过 400 行或碰到 money、auth、destructive schema 时转人工。
- `pre-flight.md` 在主检出的 `docs\super-board\`，记着 2026-12-02 的网络和编码要求（`gh`、`git` 走代理 `http://127.0.0.1:7890`；`super-board-skills-ready.py` 要设 `PYTHONUTF8=1`），开跑前实测还成不成立。2026-12-10 10:23 实测 `gh` 不设代理也能连上；`git` 走网络没测。
- 主检出 `C:\Users\13374\IdeaProjects\Learning\pi-harness` 在 `main` 分支上，工作树不干净：`.gitignore`、`AGENTS.md`、`CLAUDE.md` 有刻意不提交的本地修改，`docs\super-board\` 和 `skills-lock.json` 未跟踪（2026-12-10 10:25 核实）。s-b 的前置条件要求 base 分支上的工作树干净，两者冲突时问用户，这些文件保持原样。
- 主检出里有只存在于磁盘的东西：`.claude\` 整个目录被 `.gitignore` 忽略（s-b 的脚本、配置、`sb-gate\`），`PROJECT_STATE.md` 被 `.git\info\exclude` 忽略，`docs\super-board\` 未跟踪（`pre-flight.md`、run 记录、第一刀归档）。在这个检出里不做 `git clean`、`git stash -u`、reset，也不用重新克隆覆盖。
- 上游 `AGENTS.md`：提交标题只用 `feat:` / `fix:`；author、committer、`Co-authored-by` 里不出现 AI；禁止盯 CI/CD（4.2 是那一个例外）。
- 合并门克隆：`.claude\sb-gate\fork`（origin 指向 fork），2026-12-09 删过，开跑前重建/核对。
- 已知风险：fork `staging` 的锁文件在 Windows x64 冷安装时缺 `@oxc-resolver/binding-win32-x64-msvc@11.25.0`（2026-12-09 的复盘）。它会卡住看板里的合并门，开跑前核对会先碰到它。
- 首例直开上游 PR：#39（`upstream-delivery-chat-permissions-relaunch` → `wangmiaozero:main`，merge commit `173254e`），PR diff 只含已审单提交，无 staging 同步步骤。

## 7. 还没实测的地方

第一次真跑会碰到，定下来就回写本文件：

- 车道 worker 怎么用上主检出里的 s-b 脚本和 worktree 约定（Orca 工作区里没有 `.claude\`）。
- `gh event listen` 对上游仓库的订阅仍不稳（12-10 两轮零事件）；按 4.2 的 10 分钟轮次 + 读一次状态兜底，是否还有更可靠的写法待测。
- fork `staging` 的冷安装锁文件缺 win32 绑定（见 6.4），尚未修；会卡看板合并门。
- 1–5 票的 `/implement-spec` 后接合并尾巴：已验证。2026-12-16 首次完整闭环（findings 4+12 → 四票实现 → 双轴复审 → 两条交付分支 → 上游 PR #40/#41；#40 已被维护者合并，#41 CI 复验中）。

## 8. 经验

| 学到的 | 怎么做 |
|---|---|
| 协调者是最贵的角色：第一刀里它处理的 token 是全部 worker 的 1.8 倍 | 让 `worker_done` 带结论摘要；协调者少读整份报告；存档只在阶段末尾做一次 |
| 写 spec 之前没核对环境事实，「Electron 没装」是错的 | 每个 spec 开头列环境事实，派发前逐条核对 |
| 续派评审员做裁决，上下文累积到 18.8 万 | 裁决换一个新 worker，只读报告 |
| 四个评审里只有 Spec 轴捞到真问题，其余只有 Nit | 取证这一步保留 |
| 沙箱里的测试失败有假阳性 | 先在沙箱外复核，再交给裁决 |
| issue 评论里说的「还没做」会过时 | 动手前用 `git log -S`、提交日期和作者重新核实 |
| 在分支策略上反复讨论，用户两次叫停 | 分支是执行细节，自己定；只有冲突或拿不准才问 |

### 2026-12-10 第二批（#34、#30 闭环）新增

| 学到的 | 怎么做 |
|---|---|
| 不写 `--model` 的 Orca worker 默认落在智谱路由；智谱限流时 auto 权限的安全分类器一起瘫，协调者连命令都执行不了 | 额度紧时每个 worker 显式写 `--model` 指到有额度的路由，一次只跑一个；哪条有额度以主人当时的话为准。权限模式出问题要让主人切，自己别绕 |
| 合并门模板把 PR 各提交的 bullet 原样抄进 squash 提交正文，会把 §6 违规的内部描述带进 fork `staging` | 打包（squash/交付 amend）时换成合规的用户可见正文；fork 的 squash 合并不携带 PR 各提交的 body，§6 违规只留在分支上 |
| 改动外的 E2E 用例失败会挡住交付 | 在未改动的 main 上单跑该用例对照：同样失败就是环境问题，如实写进 PR 验证说明后继续；main 上能过就停下 |
| `gh event listen`（GitHub 事件订阅，preview）实测两轮零事件送达 | 等 CI 用「listen 10 分钟超时→读一次状态」的节奏（≤6 轮、≤90 分钟）；bot 不接 GitHub connector 时没有 CI 实时推送 |
| 上游 CI 作业被取消（队列没排上、零步骤零日志）不是代码问题 | `gh api repos/.../actions/jobs/<id>` 看步骤数确认；`gh run rerun <run-id> --failed` 只重跑该作业不加提交；重跑会连带触发依赖矩阵，等它们全绿再合并 |
| bot 的聊天列表里，被 new-chat 换掉的旧会话默认隐藏但记录都在 | `orca bot chats --all` 能看到旧会话和它的最后发言；换会话前把在跑 worker 的事实写进 item，新会话只读核对即可接手 |

### 2026-12-14/15 新增

| 学到的 | 怎么做 |
|---|---|
| 上游 PR 从基于最新上游 main 的已审交付分支直开，不经 staging 中转（#39 首例） | 交付分支从上游 main 切出，只带已审改动；复审和合并门都 pin 该分支 HEAD；staging 只做后台集成线 |
| fork CI 不作门，上游全套 CI 是唯一 CI 门 | fork Actions 保持关闭；只看上游 CI，全绿且无未解决线程才合并，红绝不合并 |
| 评审引擎固定混合轴位，整轮换后端会破坏独立性 | rv-2a 每轮固定 Codex（智谱 glm-5.4）；智谱不可用 halt 问主人，不换 kimi；禁止 cc+智谱 |
| Codex 和 Claude 的模型名不通用 | codex 用裸名（glm-5.4）与 ccs-huoshan-2/ 前缀名；claude 只认 ccs-* 聚合 id（裸名会被静默送默认路由）；gen.js 硬闸会在错配时 throw |
| 模型档位只对 `worker-start` 生效，handoff 给常驻 bot 没有 `--model` | 需要控档位的活起 worker；常驻 bot 跑自己会话的模型，审计记派发时的 `--model` |
| 外发/不可逆动作的批准，卡片按钮和转达都不算 | 被拦即停；请主人在执行者会话里原话打字点名批准，或由 Klaus 转达后主人再打字确认 |
| 合并后 issue 还开着不一定是失败 | wishlist 多子项用 `Addresses #N`，合并后保持 OPEN 是正确结果；只有整 issue 完成才用 `Closes #N` |
