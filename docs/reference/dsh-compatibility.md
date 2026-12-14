# DSH 兼容契约

- **Status**: Current

## 适配波次状态

当前仅承诺支持两个精确上游发行版：`0.2.2-rc.5` 与 `0.3.0-rc.1`。清单写入 [`src/compat/dsh-version.ts`](../../src/compat/dsh-version.ts)，`pnpm compat:check` 与升级 CI 矩阵覆盖除开发 pin 外的全部非默认版本。下文各节保留历史晋级时的接口差异评估记录，不代表旧版本仍受支持。开发 pin 为 `0.2.2-rc.5`，Node 下限为 `^24.22.3 || >=26.13.1`。

## 2026-12-14 适配：0.3.0-rc.1 与支持范围收缩

本轮比较上游标签 `dsh-v0.2.2-rc.5..dsh-v0.3.0-rc.1` 的插件接缝目录，并以 npm 发布包重建安装树。升级指南见上游 `docs/upgrade-guide/v0.2.3-alpha.1/node-24-22-3/`、`v0.2.3-alpha.2/react-19-client-runtime/`、`client-packages-dynamic-plugins/`、`factory-content-roots/`、`hoc-slot-children-outlet/`、`list-item-roots/`、`v0.2.3-alpha.3/models-remote/` 与 `v0.2.2-rc.2/connection-page-peer/`。

| 接缝 | 变更与处置 |
| --- | --- |
| React / Node | Client 改用 React `19.3.1` 与 React 19 类型；peer、开发依赖、锁文件同步。Node 下限改为 `^24.22.3 || >=26.13.1`，主 CI、升级矩阵与发布 job 使用 `24.22.3`。`use-sync-external-store` 统一到 `1.7.0`，消除 zustand 旧副本不声明 React 19 peer 的问题。 |
| 模型目录 | `remote.session.modelCatalog()` 迁至 `remote.models.catalog()`。设置卡片结构探测新服务并保留旧服务回退；返回值形状不变，提交信息 LLM 生成路径不变。 |
| 设置插件包 | `@deepseek-ai/dsh-client-ui-settings-plugins` 已删除。移除 peer、开发依赖、Client 类型导入与 inject 条目；两版均通过 `plugins.bundle.config` 注册单一配置卡。升级脚本在候选车道移除该退役包。 |
| 动态 Client 包 | `ui-primitives` / `ui-slots` 在 `0.3.0-rc.1` 变为 `immediately` 动态插件，包根 Node 入口不再导出组件；`0.2.2-rc.5` 又没有 `/client` 导出。因此保留两版均受支持的包根 specifier，Vitest 与 Playwright 将包根别名到发布包内的 `src/client/index.ts`，避免在 Node 执行浏览器 module-table wrapper。生产 bundle 继续把包根 externalize，由宿主 module table 解析。 |
| DOM 插槽包装 | 新宿主为 Factory、hoc children 与 list item 增加包装元素；插件 CSS 与 DOM 查询不依赖这些插槽包装的直接子节点，无需改动。 |
| Connection | 生产 `connection.rpc.handle` / `rpc.call` 契约不变。集成测试按结构探测旧 `authorizeIndex` / `authenticatedUrl` 与新 `admit` / `connection.authentication` 两种准入 API，继续覆盖无凭据 401 与已认证发现。 |
| Git / credentials / Session / LLM | subprocess 独立 argv、凭据 key/ref、`agents.get` / `workingDirectory.get` / `set`、`useSessions(...byId[id].cwd)`、LLM `stream` / `text-delta` 与 `currentSelection()` 调用形状不变。 |
| 共享运行时 | `0.2.2-rc.5` 使用 Cordis `4.1.0` / schemastery `3.19.0`；`0.3.0-rc.1` 使用 Cordis `4.2.0` / schemastery `3.20.0`。peer 分别接受 `~4.1.0 || ~4.2.0`，dependency 接受 `~3.19.0 || ~3.20.0`。 |

`0.3.0-rc.1` 候选矩阵在 macOS arm64 / Node `24.22.3` / pnpm `11.7.0` 上通过 bootstrap、upgrade、install、peer、compat、test、docs、build、artifact 与 pack；隔离浏览器 fixture 通过 28 项。完整 DSH Web/Desktop 宿主、真实远程账号和 Linux/Windows 仍由 CI 覆盖。

## 2026-10-28 适配：0.2.1-rc.4 / 0.2.2-alpha.2

本轮先比较本地上游标签，再验证 npm 发布包。可复现 diff：

```sh
git diff dsh-v0.2.1-rc.3 dsh-v0.2.1-rc.4 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess vendor
git diff dsh-v0.2.1-rc.4 dsh-v0.2.2-alpha.2 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess packages/workspace packages/experimental/worktree vendor
```

上述命令在上游仓库运行。标签对应 commit：rc.3 为 `1f81c047fc48fa190a683e469daa699857e9afe8`，rc.4 为 `504a01a9578abc2c6f1fb896b1dc322c9fe24f66`，alpha.2 为 `f3803c96974ad4a94195fb97e5c637e9c2a3afe3`。全仓 diff 分别为 369 文件（+596/-381）与 7242 文件（+311085/-695790）；兼容判断只覆盖插件实际使用的接缝，源码 manifest 的 `workspace:` 不能替代发布包验证。

| 接缝 | rc.3 → rc.4 | rc.4 → alpha.2 与处置 |
| --- | --- | --- |
| Host Git / credentials | 相关服务实现不变 | `resolveExecutable` / `spawn` 与 credentials 公共契约保留，继续标准服务注入、独立 argv 与缺失能力关闭 |
| 提交信息 / LLM | 相关接口保留 | `currentSelection()`、`modelCatalog()`、`GenerateOptions`、`text-delta` 保留；新增 badge 和 models-updated 事件不改变当前调用 |
| Client Session | 会话导航文案与 Tooltip 调整 | 投影 summary/view 分离、提交回显改为接受后发布、`readAttachment` 改收完整引用；Git 不调用这些路径，仍读取 `byId[sessionId].cwd` |
| 侧栏 / 插槽 / 设置 | 插件用到的契约保留 | 侧栏增加 `hide`，既有 `openTab` / `openResource` 与 slots 保留；Settings 使用 `fiber.effectiveConfig`，插件仍通过 `configForms.get` 与 revision-fenced mutate 读写 |
| primitives / locale | UI 提示修复 | 图标导出名保留，内部改为引用 ui-theme sprite；Tooltip 改 pointer 事件并增加可选 `onlyWhenClipped`，Markdown 增加可选属性；插件中英字典继续使用宿主英文 fallback |
| RPC / Session 目录 | Connection RPC Host 不变 | Client transport 仅增加可选 asset resolver，`connection.rpc.handle` / `rpc.call` 保留；AgentRegistry 与 working-directory 改用异步 projection 初始化，但 `agents.get` / `workingDirectory.get` / `set` 的插件调用契约不变 |
| 可选 worktrees | 既有契约保留 | `create(agent, request, signal)` 增加可选 phase 回调与新 restore；旧三参数调用保留，插件不新增 restore 功能或 provider 依赖 |
| 共享运行时 | Cordis `4.0.5` / schemastery `3.18.5` | 改为 `4.0.6-alpha.1` / `3.18.6-alpha.1`；在原范围上追加 prerelease OR，保留全部旧宿主范围与开发 pin |
| Node / 安装树 | 旧 Node 车道保留 | 上游 Node 下限 `24.9.0`；升级 CI 对 alpha.2 使用 Node `24.9.0`。pnpm 旧锁可能保留不满足新范围的 Cordis include/group 自动 peer；即使清锁，旧版 caret 也可能浮到面向新 Cordis 的配套包。升级脚本按发布的 cordis、app-boot、settings、dsh manifest 固定整个 vendor 运行时下限（后者优先），联网验证清除隔离副本的旧锁和 node_modules，随后 `pnpm peers check` |

候选验证不得先扩展支持清单：本地矩阵支持 `node scripts/run-dsh-matrix.mjs --online-install <仓库外新目录> <精确版本> --candidate`，仅该车道设置 `DSH_COMPAT_MODE=warn`，仍检查缺包、DSH 混装及共享运行时范围；候选结果明确标记 `candidate: true`。生产、正式矩阵与主 CI 不使用放宽模式。

开发锁仅修正 include `1.0.6` → `1.0.9` 与关联 peer snapshot，满足开发宿主的 `~1.0.9`，不改变 DSH / Cordis / schemastery pin。共享运行时 pin 的回归覆盖宿主声明优先级、精确与 prerelease 下限、排除 DSH 包以及拒绝歧义范围。2026-10-28 在 macOS arm64 / Node `24.18.0` / pnpm `11.7.0` 完成正式矩阵；逐车道退出码、vendor pin、测试摘要、日志与包哈希、最终源码指纹见[本轮机器证据](dsh-adaptation-20261028.json)。

| 验证组 | 结果 |
| --- | --- |
| 原有 18 个精确版本及新增两个版本 | 全部通过冻结 bootstrap、适用的 upgrade/install、peer/compat/test/docs/build/artifact/pack；正式门禁未使用 warn |
| 前 9 个无完整 credentials seam 的版本 | 每车道 856 项单测通过、1 项缺席包差分按设计跳过；optional credentials 包缺席仍经过断言 |
| 后 11 个完整 seam 版本（含两个新版本） | 每车道 857 项单测通过；每车道 6 项 artifact 检查通过 |
| 开发 pin、rc.4、alpha.2 隔离浏览器 | 各 11 项通过，共 33 项；两个新版本使用修正 vendor pin 后的正式安装树 |

开发 pin 与主安装树保留 `0.2.0-rc.2` / Cordis `4.0.4` / schemastery `3.18.4`。本地没有重跑 Linux/Windows；CI 中旧宿主继续使用 Node `22.19.0`，新 alpha 车道使用 `24.9.0`，当前分支的 CI 结果仍待运行。完整 DSH Web/Desktop 宿主、ui-theme sprite 实际显示、原生增强卸载、真实远程账号和 Linux/Windows 不由本地 fixture 签收。

## 2026-10-30 适配：0.2.1-rc.5

本轮先比较本地上游标签，再验证 npm 发布包。可复现 diff：

```sh
git diff dsh-v0.2.1-rc.4 dsh-v0.2.1-rc.5 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess vendor
```

上述命令在上游仓库运行。标签对应 commit：rc.4 为 `504a01a9578abc2c6f1fb896b1dc322c9fe24f66`，rc.5 为 `b830ec950faba0a46dda564be3e2d854afed94f1`。全仓 diff 为 368 文件（+529/-399），其中 343 个只有 `"0.2.1-rc.4" → "0.2.1-rc.5"` 的 manifest 版本号重发；唯一实质变更是 `dsh-client-ui-chat` 的 thinking 块渲染（上游 #7484）与 `dsh-client-ui-translation` 的配套调整。

| 接缝 | rc.4 → rc.5 与处置 |
| --- | --- |
| Host Git / credentials / subprocess | 相关服务只有版本号重发；继续标准服务注入、独立 argv 与缺失能力关闭 |
| 提交信息 / LLM | `dsh-llm` 与 `dsh-agent-default-model` 只有版本号重发，`currentSelection()`、`GenerateOptions`、`text-delta` 调用不变 |
| Client 推理块契约 | 唯一实质变更：`conversation.chat.reasoning.body` owner props 新增必填 `rawText`，既有 `text` 改承载展示文本，`ReasoningContentInput` 不再继承完整 props（上游升级指南 `docs/upgrade-guide/v0.2.1-rc.4/reasoning-body-props/`）。Git 不注册也不读取该 Slot 与 props，无需 `src/compat/` 分支 |
| 侧栏 / 插槽 / 设置 / primitives / locale / session / RPC | 相关包只有版本号重发；`openTab` / `openResource`、`configForms.get`、`useSessions(...).byId[id].cwd`、`connection.rpc` 调用契约不变 |
| 共享运行时 | Cordis `~4.0.5` / schemastery `~3.18.5` 与 include `~1.0.10` / group `~1.0.5` / loader `~1.0.6` / timer `~1.1.7` 均与 rc.4 相同，解析下限不变；`@deepseek-ai/dsh` 与 `dsh-app-boot` 仍不声明 Node engines，rc 车道继续使用 Node `22.19.0` |
| 本地矩阵脚本 | `run-dsh-matrix.mjs` 快照文件清单补上 `oauth-apps.json`（#25 引入、`tsdown.standalone.config.ts` 加载必需），否则车道 bootstrap 的 `prepare` 构建因缺文件失败 |

开发 pin、锁文件与 vendor override 不变；peer 的 Cordis / schemastery 范围已覆盖该宿主副本，无需新增 OR。2026-10-30 在 macOS arm64 / Node `24.18.0` / pnpm `11.7.0` 完成正式矩阵；逐车道退出码、vendor pin、测试摘要、日志与包哈希、最终源码指纹见[本轮机器证据](dsh-adaptation-20261030.json)。

| 验证组 | 结果 |
| --- | --- |
| 全部二十一个精确版本 | 全部通过冻结 bootstrap、适用的 upgrade/install、peer/compat/test/docs/build/artifact/pack；正式门禁未使用 warn |
| 开发 pin 与 rc.5 隔离浏览器 | 各 28 项通过，共 56 项 |

本地没有重跑 Linux/Windows；CI 中 rc.5 与旧宿主继续使用 Node `22.19.0`，`0.2.2-alpha.2` 车道使用 `24.9.0`，当前分支的 CI 结果仍待运行。完整 DSH Web/Desktop 宿主与真实远程账号不由本地 fixture 签收。

## 2026-11-11 适配：0.2.2-alpha.3 / 0.2.2-rc.1

本轮先比较本地上游标签，再验证 npm 发布包。可复现 diff：

```sh
git diff dsh-v0.2.2-alpha.2 dsh-v0.2.2-alpha.3 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess packages/workspace packages/experimental/worktree vendor
git diff dsh-v0.2.2-alpha.3 dsh-v0.2.2-rc.1 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess packages/workspace packages/experimental/worktree vendor
```

上述命令在上游仓库运行。标签对应 commit：alpha.2 为 `f3803c96974ad4a94195fb97e5c637e9c2a3afe3`，alpha.3 为 `05b1cae8db6e674c5685101494d4eec24652424a`，rc.1 为 `66491b05e3f05ad35bcdd4f6cd7ed26041d9e3db`。全仓 diff 分别为 2315 文件（+87654/−27240）与 387 文件（+387/−387）；`alpha.3 → rc.1` 只有发行版本号重发，接缝目录内 111 个 manifest 各改一行。alpha.3 是包含 Client 上下文菜单、Cordis 4.1.0 源码与组合包配置页的真实功能发布，兼容判断覆盖插件实际使用的接缝。

| 接缝 | alpha.2 → alpha.3 与处置 | alpha.3 → rc.1 |
| --- | --- | --- |
| Host Git / subprocess / credentials / working-directory | `dsh-subprocess`、`dsh-subprocess-local`、`dsh-credentials`、`dsh-working-directory` 只有版本号重发；`resolveExecutable` / `spawn`、独立 argv 与凭据 key/ref 契约保持 | 同左，继续标准服务注入与缺失能力关闭 |
| 提交信息 / LLM | `dsh-llm` 的 `GenerateOptions` 改为带 `Purpose` 泛型，默认 `LlmRequestPurpose` 为空映射，`purpose` 因此不可用；插件本就不传 `purpose`，`stream` 的 `text-delta` 与 `currentSelection()` 不变 | 只有版本号重发 |
| Session / RPC | 投影更新从「一个事件一个键」改为一个已提交事件一帧、`changes[]` 携带多个键；`SessionSummary.cwd` 与 `projectionValues` 形状不变，插件继续用 `useSessions(...).byId[id].cwd` 与 `projectionValues.workingDirectory` | 只有版本号重发 |
| 侧栏 / 插槽 | 右侧栏 `inject` 增加 `contextMenus`，`openResource` 增加可选 `destination`（`sidebar` / `float`），`SidebarRightTabInfo.panel` 增加必填 `isFloating`；插件只注册 `sidebar.right.pane.tab` / `.title`、调用 `openTab` / `openResource`、从 `useTabInfo()` 只读 `tab`，调用契约不变 | 只有版本号重发 |
| 设置 | `dsh-client-ui-settings` 新增 `settings.section.icon`；`dsh-settings.configure` 改以 `owner.ctx.fiber` 记账，插件传 `settingsCtx.fiber`，同一 fiber；`configForms.get` 与 volatile 引用语义不变 | 只有版本号重发 |
| 组合包配置页 | `plugins.bundle.config` / `plugins.item` 仍由 `ui-plugin-manager` 页面声明；插件按 slot 存在性注册，未改 | 只有版本号重发 |
| Composer / Tooltip | 停靠 composer 的 `.composerSeat` 增加 `will-change: transform`（成为 fixed 后代的包含块）与 `z-index: 9`，宿主在 slot 文档要求 fixed overlay 挂到 document.body；插件在 `conversation.input.left` 的分支变更 Tooltip 经新增 [`src/compat/dsh-tooltip.tsx`](../../src/compat/dsh-tooltip.tsx) 在支持 `portal` 的宿主上传 `portal: true`，0.1.5 / 0.1.6 的 Tooltip 不引用该参数、按签名探测跳过 | 只有版本号重发 |
| primitives / 图标 / Diff | `Menu` 仅新增可选 `contextual` / `exiting` / `returnFocus` / `disabledReason` 与 `MENU_TRANSITION_MS`、`useMarkdownDelegate`、`MarkdownMenuTarget`、保存图标；插件使用的 `DiffBlock`、`diffTotals`、`MarkdownText`、`Toast`、`Modal`、`Tag`、`Switch`、`Pill` 与全部 Medium glyph 保持导出与 props | 只有版本号重发 |
| 布局 / dockkit | `ui-layout` 增加移动端抽屉与列样式，`ui-dockkit` 的 tab 菜单增加宿主触发覆盖；均为宿主内部，插件不导入这两个包 | 只有版本号重发 |
| 共享运行时 | Cordis `4.0.6-alpha.2` / schemastery `3.18.6-alpha.2`；插件追加 `|| ~4.0.6-alpha.2` / `|| ~3.18.6-alpha.2`。Cordis 4.1.0 源码在本段落地（事件 `waterfall` 的单次 `next()`、Fiber `committed` / `provisions` / `effectiveConfig`、`internal/update` 与 `internal/config` 签名），插件只用公开 `ctx.effect` / `ctx.inject` / `ctx.get` / `ctx.provide` 与 `settings.configure`，不订阅内部事件或读取 Fiber 内部结构 | 正式版 Cordis `4.1.0` / schemastery `3.19.0` 落在 `>=4.0.2 <5` 与 `>=3.18.2 <4` 基础范围内，无需新增 OR |
| Node / 安装树 | 两个版本均声明 Node `>=24.9.0`；CI 的 0.2.2 车道统一用 Node `24.9.0`，旧宿主保持 `22.19.0`。升级脚本从发布 manifest 固定 Cordis `4.0.6-alpha.2` / include `1.0.11-alpha.2` / loader `1.0.7-alpha.2` / group `1.0.6-alpha.2` / timer `1.1.8-alpha.2` / cosmokit `1.8.7-alpha.2`、schemastery `3.18.6-alpha.2`；rc.1 车道固定 `4.1.0` / `1.1.0` / `1.1.0` / `1.1.0` / `1.2.0` / `1.9.0` / `3.19.0` | 同左 |

**未进入 peer OR 的新包。** `@deepseek-ai/dsh-client-ui-context-menu` 从 `0.2.2-alpha.3` 起才发布，是 `dsh-client-ui-sidebar-right` 发布 bundle 的运行时导入、但上游只写成 devDependency；宿主组合自带该客户端包，插件经 sidebar-right 的 `dsh.client.inject` 传递取得它。插件源码不导入该包，也不能把它写进覆盖旧版本的 peer OR，否则旧宿主的 `app-boot` 预检失败。`ui-plugin-manager` 的配置 slot 与 `settings.section.icon` 同理只是宿主新增能力。

**候选与晋级。** `0.2.2-rc.1` 在未列入清单时以 `DSH_COMPAT_MODE=warn` 通过 bootstrap、upgrade、install、peer、compat、test（1042）、docs、build、artifact 与 pack 全部门禁。`0.2.2-alpha.3` 的首轮候选在 compat 门禁失败，原因正是旧声明不接受宿主声明的精确副本 `4.0.6-alpha.2` / `3.18.6-alpha.2`；补上两条 OR 子句后正式车道全绿。随后将两版本写入唯一清单与 `engines.dsh`，并对全部二十三个精确版本重跑正式矩阵。

开发 pin 与锁文件保持 `0.2.0-rc.2`。2026-11-11 在 macOS arm64 / Node `24.18.0` / pnpm `11.7.0` 完成正式矩阵；逐车道退出码、vendor pin、测试摘要、日志与包哈希、最终源码指纹见[本轮机器证据](dsh-adaptation-20261111.json)。

| 验证组 | 结果 |
| --- | --- |
| 全部二十三个精确版本 | 全部通过冻结 bootstrap、适用的 upgrade/install、peer/compat/test/docs/build/artifact/pack；正式门禁未使用 warn |
| 新增两个版本与开发 pin | 每车道 1043 项单测、7 项 artifact 检查通过；开发 pin 与 rc.1 隔离浏览器各 28 项 |

本地没有重跑 Linux/Windows；CI 中 0.2.2 的三条车道使用 Node `24.9.0`，更早宿主继续使用 `22.19.0`，当前分支的 CI 结果仍待运行。完整 DSH Web/Desktop 宿主与真实远程账号不由本地 fixture 签收。

## 2026-11-11 适配：0.2.2-rc.2

本轮先比较本地上游标签，再验证 npm 发布包。可复现 diff：

```sh
git diff dsh-v0.2.2-rc.1 dsh-v0.2.2-rc.2 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess packages/workspace packages/experimental/worktree vendor
```

上述命令在上游仓库运行。标签对应 commit：rc.1 为 `66491b05e3f05ad35bcdd4f6cd7ed26041d9e3db`，rc.2 为 `ddac96760b6edf8fa0fe17cbdcf0b512f4c12b2c`。全仓 diff 为 4645 文件（+160844/−58399），插件接缝目录内 1001 文件（+40639/−10034）。这是一次真实功能发布：Client 重写菜单定位与子菜单、会话历史分页与继续生成、工作树归档清理，并新增 Forge 与 Agent Team 面板；兼容判断只覆盖插件实际使用的接缝。

| 接缝 | rc.1 → rc.2 与处置 |
| --- | --- |
| 菜单定位 | `dsh-client-ui-primitives` 移除 `Menu.getAnchorRect` 与 `useAnchoredPosition` / `AnchoredPositionOptions` 导出，portal 菜单改用 CSS Anchor Positioning，并以 `anchorRef` / `anchorPoint` 指定锚点（上游升级指南 `docs/upgrade-guide/v0.2.2-alpha.2/css-anchored-menus/`）。提交信息下拉以外部 chevron 的矩形为锚点；新增 [`src/compat/dsh-menu.tsx`](../../src/compat/dsh-menu.tsx) 探测已装 Menu 是否仍读取被移除的 `getAnchorRect` 来选择回调或 `anchorRef`——`0.2.2-alpha.3` 至 `rc.1` 的定位 hook 内部同样使用 `anchorRef` 这个名字，只按该名字判断会误选新接口（升级矩阵首轮即暴露此错误），[`src/client/details/CommitRegion.tsx`](../../src/client/details/CommitRegion.tsx) 只提供元素 ref。其余四个 Git 菜单的触发按钮由 Menu 内联渲染，不需要锚点输入。 |
| Client 其他接缝 | `ui-slots` 新增 `hoc` kind，`ui-renderer` 为它增加嵌套层与错误边界；`ui-conversation` 新增 `conversation.hero.frame`、composer 文档粘贴路由、`insertQuote(text, summary?)` 与继续生成入口；`ui-settings` 的 `openSettings` 增加可选 `sectionId`；primitives 的 `Modal` 增加 `tone`、`QuotePreview` 增加 `summary`，并新增图标。插件注册的 `conversation.input.left` / `sidebar.right.pane.tab` / `.title` / `settings.plugin.item` / `plugins.bundle.config`、`openTab` / `openResource`、`useSessions(...byId[id].cwd)` / `projectionValues`、`configForms.get` 与 `DiffBlock` / `diffTotals` / `MarkdownText` / `Tooltip` / `Toast` / `SettingsForm` 契约均未改。 |
| Host Git / subprocess | `dsh-subprocess` 把错误类型移到 `error.ts`，新增 `SubprocessError` 与稳定错误码；预中止的 spawn 改为抛 `AbortError`，空 argv 抛 `SUBPROCESS_INVALID_ARGV`。`resolveExecutable`、`spawn`、`CollectedOutput` 与平台原始拒绝值保持，插件继续按独立 argv 调用 `git`。`dsh-subprocess-local` 只改 Linux 进程组探测与 terminal 错误分类，Git 不经 PTY。 |
| 凭据 / 目录 / 工作树 | `dsh-credentials` 仅给 `CredentialInfo` 增加可选 `masked`，key/ref 契约不变；`dsh-credentials-deepseek-account` 的重写属宿主账户实现，插件只经 `ctx.credentials` 的 key/ref 契约调用。`dsh-working-directory` 新增 `WorkingDirectoryError` 错误码与 `working-directory/access` waterfall，`get` / `set` 形状不变。`dsh-experimental-worktree` 增加归档清理、`plugin:worktree/created` 记录与 `retainOnArchive`，`create(agent, request, signal)` 不变，插件继续结构探测并委托该服务，本地回退不受影响。`dsh-workspace` 只新增归档后续事件；`dsh-fs` 只新增 `FS_ALREADY_EXISTS` 与 `fsErrorFromErrno`，`resolve` / `lstat` / `writeText` 形状不变。 |
| Agent / Session / LLM | `dsh-agent` 删除 `parentAgent` 选项、`isOwnedBy` 与 `roots()`；插件只用 `agents.get` 与 `agent.session`。Session Controller 的 snapshot 新增 `historyWasPartial` / `historyLoadStatus`、`loadOlder` 选项与 `consumeOlder`，并新增 `conversationContinuation` 投影；`SessionSummary.cwd` 与 `projectionValues` 未改。`dsh-llm` 的公开生成接缝 `stream` / `GenerateOptions` / `text-delta` 不变；只收紧 `LlmError` 构造器的错误码类型并新增 `fromFailure`，其 tool-update 投影内部改写不经插件。 |
| 共享运行时 | Cordis `4.1.0`、cosmokit `1.9.0` 与 schemastery `3.19.0` 与 rc.1 相同，仍落在 `>=4.0.2 <5` / `>=3.18.2 <4` 基础范围内，不新增 OR 子句。 |
| Node / 安装树 | rc.2 仍声明 Node `>=24.9.0`；`0.2.2` 车道已统一使用 Node `24.9.0`，本轮只把 `0.2.2-rc.2` 加入该车道名单。 |

**未进入 peer OR 的新包。** rc.1 → rc.2 没有新增或删除任何包；`@deepseek-ai/dsh-client-ui-context-menu` 等自更早版本发布的包继续由宿主组合提供，插件不导入它们。

**发布包验证。** `@deepseek-ai/dsh@0.2.2-rc.2` 于 2026-11-12 上架 npm（dist-tag `next`，`latest` 仍为 `0.2.2-rc.1`），本插件声明的十七个 DSH peer（含可选 `dsh-credentials`）均在同一版本发布。发布包与源码标签一致：`dsh-client-ui-primitives@0.2.2-rc.2` 的 `Menu` 函数签名只保留 `anchorRef` / `anchorPoint`，`lib/` 中不再出现 `getAnchorRect`；rc.1 的同一签名仍读取该回调。因此 [`src/compat/dsh-menu.tsx`](../../src/compat/dsh-menu.tsx) 的签名探测在两个发布包上分别选择 `rect` 与 `ref`，也不会被 `0.2.2-alpha.3` 至 `rc.1` 内部同名的 `anchorRef` 选项误导。

**逐车道与浏览器证据。** 升级矩阵 CI 对全部二十四个精确版本复跑通过。`verify (0.2.2-rc.2)` 车道在 Node `24.9.0` 上完成 bootstrap、upgrade、install、`pnpm peers check`、`compat:check`、测试、文档检查、构建、artifact 与 pack：80 个测试文件、1047 项单测（含新增 `tests/dsh-menu.client.spec.tsx` 的 4 项）与 7 项 artifact 检查通过，打包结果包含 `lib/types/compat/dsh-menu.d.ts`。开发 pin `0.2.0-rc.2` 上本地运行 `pnpm compat:check`、`pnpm test`（1047）、`pnpm docs:check`、`pnpm build`、`pnpm test:artifact`（7）与 `pnpm pack` 通过。隔离浏览器 fixture 在开发 pin 与 `0.2.2-rc.2` 上各 28 项通过（fixture 浏览器，不含完整 DSH 宿主与真实账号）。

## 2026-11-17 适配：0.2.2-rc.3

本轮先比较本地上游标签，再验证 npm 发布包。可复现 diff：

```sh
git diff dsh-v0.2.2-rc.2 dsh-v0.2.2-rc.3 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess packages/workspace packages/experimental/worktree packages/fs vendor
```

上述命令在上游仓库运行。标签对应 commit：rc.2 为 `ddac96760b6edf8fa0fe17cbdcf0b512f4c12b2c`，rc.3 为 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`。全仓 diff 为 515 文件（+10988/−669），插件接缝目录内 142 文件（+942/−352）；除 manifest 版本号重发外，只有 `ui-workspace`、`ui-sidebar`、`ui-primitives` 与两个 directory-picker 包有实质改动，`vendor/` 无变化。这是一次带新实验能力的小版本：新增导入 DeepSeek 官网对话导出为会话的 `@deepseek-ai/dsh-deepseek-chat-import`（46 个新文件）、配套 Client 插槽与入口，并修正 Windows 安装器重启状态；兼容判断只覆盖插件实际使用的接缝。

| 接缝 | rc.2 → rc.3 与处置 |
| --- | --- |
| primitives / 图标 | `dsh-client-ui-primitives` 只新增 `upload-outline` 美术与 `IconUploadOutlineRegular` / `IconUploadOutlineMedium` 导出，供新导入面板使用；Git 使用的 `Button`、`Input`、`Menu`、`Tag`、`Modal`、`Switch`、`Toast`、`Tooltip`、`Pill`、`DiffBlock`、`diffTotals`、`MarkdownText` 与已用 glyph 全部保留，`Menu` 仍只读 `anchorRef` / `anchorPoint`，[`src/compat/dsh-menu.tsx`](../../src/compat/dsh-menu.tsx) 的签名探测不变。 |
| Client 插槽 / 会话侧栏 / 工作区 | `ui-sidebar` 新增 `sidebar.session.action`（`hoc`）插槽，`ui-workspace` 新增 `workspace.picker` Component Factory、`workspace.picker.directoryFlow` 洞与 `WorkspacePickerFactory`，两者都由新导入面板占用。它们是新增项：插件不导入这两个包、不注册这些 slot，既有 `conversation.input.left`、`sidebar.right.pane.tab` / `.title`、`settings.plugin.item`、`plugins.bundle.config` 契约不变。 |
| 插件直接调用的 Client 包 | `ui-conversation`、`ui-session`、`ui-settings`、`ui-settings-plugins`、`ui-sidebar-right`、`ui-renderer`、`ui-slots`、`client-connection`、`client-locale`、`client-resources`、`api-session-controller` 均只有 manifest 版本号重发；`dsh-api-session-controller` 的发布 `lib/typert.host.js` 另含一条新实验包的类型图条目（见下文发布包验证），插件导入的 `/client` 入口不变。`openTab` / `openResource`、`useSessions(...byId[id].cwd)` / `projectionValues`、`configForms.get` 调用不变。 |
| Host Git / subprocess / 凭据 | `dsh-subprocess`、`dsh-subprocess-local`、`dsh-credentials`、`dsh-settings`、`dsh-llm`、`dsh-agent-default-model`、`dsh-workspace`、`dsh-fs`、`dsh-working-directory` 与 `experimental/worktree` 只有版本号重发；`resolveExecutable` / `spawn`、独立 argv、凭据 key/ref 契约与 worktree 结构探测均未改。 |
| 共享运行时 | Cordis `4.1.0`、cosmokit `1.9.0`、schemastery `3.19.0` 与 rc.2 相同（`vendor/` 无 diff），落在 `>=4.0.2 <5` / `>=3.18.2 <4` 基础范围内，不新增 OR 子句。 |
| Node / 安装树 | rc.3 仍声明 Node `>=24.9.0`；`0.2.2-rc.3` 加入 `0.2.2` 的 Node `24.9.0` 车道名单，旧宿主继续使用 `22.19.0`。 |

**未进入 peer OR 的新包。** rc.2 → rc.3 的插件 peer 集合没有新增或删除。新实验包 `@deepseek-ai/dsh-deepseek-chat-import` 由宿主组合自带，插件不导入，因此不进入 peer OR。

**发布包验证。** `@deepseek-ai/dsh@0.2.2-rc.3` 于 2026-11-13 上架 npm（dist-tag `next`，`latest` 仍为 `0.2.2-rc.1`），本插件声明的十七个 DSH peer（含可选 `dsh-credentials`）均在同一版本发布。逐个下载 rc.2 与 rc.3 的发布 tarball 逐文件比对：十七个 DSH peer 中十五个的 `lib/` 与 rc.2 逐字节一致，只有 `package.json` 的版本号不同；`dsh-api-session-controller` 的 `lib/typert.host.js` 只在该类型图里新增一条 `deepseekChatImport/owner-only` 错误码；`dsh-client-ui-primitives` 的全部差异都在 `lib/index.js` 与图标声明中——即新增的两个 `upload-outline` glyph，其余 367 个 `lib/` 文件一致；`@deepseek-ai/dsh` 自身的 `lib/` 26 个文件一致，只有文档与 manifest 不同。`dsh-client-ui-primitives@0.2.2-rc.3` 的 `Menu` 声明仍为 `anchorRef` / `anchorPoint`，`lib/` 中 `getAnchorRect` 出现 0 次（rc.2 同样为 0），插件使用的 `Button`、`Input`、`Menu`、`Tag`、`Modal`、`Switch`、`Toast`、`Tooltip`、`Pill`、`DiffBlock`、`diffTotals`、`MarkdownText` 与九个 Medium/Regular glyph 导出全部保留，[`src/compat/dsh-menu.tsx`](../../src/compat/dsh-menu.tsx) 在该版本继续选择 `ref` 输入。

**逐车道与浏览器证据。** 隔离矩阵的 `0.2.2-rc.3` 车道在 macOS arm64 / Node `24.18.0` / pnpm `11.7.0` 上以 `--online-install` 重建安装树并完成 bootstrap、upgrade、install、`pnpm peers check`、`compat:check`、测试、文档检查、构建、artifact 与 pack 全部门禁：80 个测试文件、1047 项单测与 7 项 artifact 检查通过；车道安装的开发依赖 pin 为 `0.2.2-rc.3`，宿主运行时钉到 Cordis `4.1.0` / loader `1.1.0` / include `1.1.0` / group `1.1.0` / timer `1.2.0` / cosmokit `1.9.0` / schemastery `3.19.0`，打包产物 `dsh-electron-dsh-plugin-git-0.2.10.tgz` 的 sha256 为 `62cd2a8e0eb0fb1e007b2bb78700cec0df4b517479774c4fc440cb5dd701678f`。开发 pin `0.2.0-rc.2` 上本地运行 `pnpm compat:check`、`pnpm test`（80 个文件、1047 项）、`pnpm docs:check`（64 个 Markdown 文件、960 个链接）、`pnpm build`、`pnpm test:artifact`（7）与 `pnpm pack` 通过。本轮没有 `src/` 代码改动；主 CI 在开发 pin 上于 macOS、Ubuntu 与 Windows 运行 `pnpm test:e2e` 浏览器 fixture 并全部通过，但没有在 `0.2.2-rc.3` 车道上重跑该 fixture（矩阵工作流只跑单元、文档、构建与产物门禁）。完整 DSH Web/Desktop 组合与真实远程账号不由本地签收。CI 的升级矩阵对唯一清单里的二十五个精确版本复跑 bootstrap、upgrade、install、peers、compat、测试、文档检查、构建、artifact 与 pack，全部通过；其中 `verify (0.2.2-rc.3)` 车道使用 Node `24.9.0`。

## 2026-11-18 适配：0.2.2-rc.4

本轮先比较本地上游标签，再验证 npm 发布包。可复现 diff：

```sh
git diff dsh-v0.2.2-rc.3 dsh-v0.2.2-rc.4 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess packages/workspace packages/experimental/worktree packages/fs vendor
```

上述命令在上游仓库运行。标签对应 commit：rc.3 为 `38a6a5c965aa99ab525161efb7cc5cf1fe62fced`，rc.4 为 `3f321d32bfe382212a8ed8785c1d47a5a300aa23`。全仓 diff 为 395 文件（+579/−429），插件接缝目录内 117 文件（+153/−117），其中 110 个只有 manifest 版本号重发，`vendor/` 无变化。这是一次围绕 DeepSeek 内容安全审核的小版本：`llm-deepseek` 把 DeepSeek 的 `refusal` 停止原因由 `MALFORMED_RESPONSE` 改为 `CONTENT_REFUSED`，并在失败前上报已计费 usage，上游同时补了一篇升级指南；另修正实验性 liveshare 隧道 worker 在 Electron 宿主下的 Node 模式。兼容判断只覆盖插件实际使用的接缝。

| 接缝 | rc.3 → rc.4 与处置 |
| --- | --- |
| 提交信息 / LLM | `dsh-llm` 只在 `LLM_FAILURE_CODES` 新增 `CONTENT_REFUSED` 一行，`GenerateOptions`、`LlmRuntime.stream`、`Message` / `MessageId` / `TextBlock`、`text-delta` 与 `finish` 调用不变；`dsh-agent-default-model` 只有版本号重发。插件不导入失败码枚举、也不按码分支：RPC 适配层把任意生成错误映射为 `git/internal` 并透出错误消息，因此拒绝流改为 `CONTENT_REFUSED` 后仍走既有失败路径，无需 `src/compat/` 分支。 |
| Client 包 / 插槽 | `ui-conversation`、`ui-session`、`ui-settings`、`ui-settings-plugins`、`ui-sidebar-right`、`ui-renderer`、`ui-slots`、`ui-primitives`、`client-connection`、`client-locale`、`client-resources` 与 `api-session-controller` 均只有 manifest 版本号重发；`Menu` 锚点接口与插件使用的 primitives / glyph 导出不变，`openTab` / `openResource`、`useSessions(...byId[id].cwd)`、`configForms.get` 调用不变。 |
| Host Git / subprocess / 凭据 / 设置 / 工作区 | `dsh-subprocess`、`dsh-subprocess-local`、`dsh-credentials`、`dsh-settings`、`dsh-workspace`、`dsh-fs`、`dsh-working-directory` 与 `experimental/worktree` 只有版本号重发；`resolveExecutable` / `spawn`、独立 argv、凭据 key/ref 契约与 worktree 结构探测均未改。 |
| liveshare 隧道 worker | 实验包修正 Electron 宿主下 worker 的 `ELECTRON_RUN_AS_NODE` 继承；插件不导入、不注册该包，处置为无动作。 |
| 共享运行时 | Cordis `4.1.0`、cosmokit `1.9.0`、schemastery `3.19.0` 与 rc.3 相同（`vendor/` 无 diff），落在 `>=4.0.2 <5` / `>=3.18.2 <4` 基础范围内，不新增 OR 子句。 |
| Node / 安装树 | rc.4 仍声明 Node `>=24.9.0`；`0.2.2-rc.4` 加入 `0.2.2` 的 Node `24.9.0` 车道名单，旧宿主继续使用 `22.19.0`。 |

**未进入 peer OR 的新包。** rc.3 → rc.4 的插件 peer 集合没有新增或删除；新增实验能力的承接包由宿主组合自带，插件不导入。

**发布包验证。** `@deepseek-ai/dsh@0.2.2-rc.4` 于 2026-11-17 上架 npm（UTC 17:03，dist-tag `next`，`latest` 仍为 `0.2.2-rc.1`），本插件声明的十七个 DSH peer（含可选 `dsh-credentials`）均在同一波次发布。逐个下载 rc.3 与 rc.4 的发布 tarball 逐文件比对（36 个 tarball 的 sha1 与 sha512 全部与 registry `dist` 摘要一致）：十八个包中十六个除 `package.json` 的版本号与同批 DSH pin 外零差异；`dsh-client-ui-primitives` 整包除 manifest 外逐字节相同，`Menu` 声明与 rc.3 完全一致（`lib/` 中 `getAnchorRect` 仍为 0 处，仍读 `anchorRef` / `anchorPoint`），插件使用的 12 个值导出、6 个类型导出与 9 个 glyph 全部保留；`dsh-api-session-controller` 的 `lib/typert.host.js` 未再变化。`dsh-llm` 是唯一有代码差异的 peer：只在 `LLM_FAILURE_CODES` 新增 `CONTENT_REFUSED`（`lib/index.js`、`lib/types/error.d.ts`、`lib/types/error.js`、`src/error.ts` 各一行，另两个 sourcemap 重算），插件导入的 `GenerateOptions` / `LlmRuntime` / `Message` / `MessageId` / `TextBlock` 全部存在，十八个包的运行时与类型导出集合零增删。`@deepseek-ai/dsh` 自身的 `lib/` 26 个文件一致，只新增 `docs/upgrade-guide/v0.2.2-rc.3/deepseek-refusal-code/` 的两篇指南并更新指南索引，运行时依赖仍为 91 个、包集合未变。十八个包声明的 cordis `~4.1.0` / schemastery `~3.19.0` 下限与 rc.3 完全相同。

**逐车道与浏览器证据。** 隔离矩阵的 `0.2.2-rc.4` 车道在 macOS arm64 / Node `24.18.0` / pnpm `11.7.0` 上以 `--online-install` 重建安装树并完成 bootstrap、upgrade、install、`pnpm peers check`、`compat:check`、测试、文档检查、构建、artifact 与 pack 全部门禁：80 个测试文件、1047 项单测与 7 项 artifact 检查通过；车道安装的开发依赖 pin 为 `0.2.2-rc.4`，宿主运行时钉到 Cordis `4.1.0` / loader `1.1.0` / include `1.1.0` / group `1.1.0` / timer `1.2.0` / cosmokit `1.9.0` / schemastery `3.19.0`，打包产物 `dsh-electron-dsh-plugin-git-0.2.11.tgz` 的 sha256 为 `d06d036458ac802c68518f0176d71b0beb352261c717e168174d15e0c80bdfda`。开发 pin `0.2.0-rc.2` 上本地运行 `pnpm compat:check`、`pnpm test`（80 个文件、1047 项）、`pnpm docs:check`（64 个 Markdown 文件、968 个链接）、`pnpm build`、`pnpm test:artifact`（7）与 `pnpm pack` 通过。本轮没有 `src/` 代码改动；主 CI 在开发 pin 上于 macOS、Ubuntu 与 Windows 运行 `pnpm test:e2e` 浏览器 fixture 与三条验收回放并全部通过，但没有在 `0.2.2-rc.4` 车道上重跑该 fixture（矩阵工作流只跑单元、文档、构建与产物门禁）；完整 DSH Web/Desktop 组合与真实远程账号不由本地签收。CI 的升级矩阵对唯一清单里的二十六个精确版本复跑 bootstrap、upgrade、install、peers、compat、测试、文档检查、构建、artifact 与 pack，全部通过；其中 `verify (0.2.2-rc.4)` 车道使用 Node `24.9.0`。

## 2026-11-18 适配：0.2.2-rc.5

本轮先比较本地上游标签，再验证 npm 发布包。可复现 diff：

```sh
git diff dsh-v0.2.2-rc.4 dsh-v0.2.2-rc.5 -- packages/client packages/api packages/core/agent packages/core/agent-default-model packages/session/working-directory packages/credentials packages/llm packages/settings packages/subprocess packages/workspace packages/experimental/worktree packages/fs packages/web packages/bundle apps/web packages/extensions docs .agents vendor
```

上述命令在上游仓库运行。标签对应 commit：rc.4 为 `3f321d32bfe382212a8ed8785c1d47a5a300aa23`，rc.5 为 `9c2670d3bce5275e0d1610272958121af87787bb`。全仓 diff 为 433 文件（+917/−594），上述命令覆盖的目录内 174 文件（+646/−324）：插件接缝目录 116 文件（+165/−134），其中 110 个只有 manifest 版本号重发，其余 6 个全部落在 `ui-settings-web-search`；`packages/web` 27 文件（+279/−111），`packages/bundle`、`apps/web`、`packages/extensions`、`docs` 与 `.agents` 合计 31 文件（+202/−79）；`vendor/` 无变化。这是一次围绕网页搜索默认提供方的小版本：共享基础组合不再固定 `web.searchProvider`，`dsh-web` 改为按模型请求的路由选择搜索提供方（DeepSeek 路由用 Messages 搜索，其他路由用 DeepSeek Search API），`tool-web` 把该路由作为 `llmProvider` 传入，`web-search-deepseek` 接受结果项自带的 `snippet`，设置页在自动选择时显示说明，上游同时补了一篇升级指南 `docs/upgrade-guide/v0.2.2-rc.4/web-search-deepseek-model-default/`；另有一条只改测试的 liveshare 凭据期限修正。兼容判断只覆盖插件实际使用的接缝。

| 接缝 | rc.4 → rc.5 与处置 |
| --- | --- |
| 网页搜索（组合 / `dsh-web` / `tool-web` / `web-search-deepseek` / 设置页） | 本插件不导入 `@deepseek-ai/dsh-web`、`dsh-tool-web`、`dsh-web-search-deepseek` 或 `ui-settings-web-search`，不注册搜索 / 获取提供方，也不构造 `WebSearchRequest`：`dsh-web` 新增的路由优先选择、`WebSearchRequest.llmProvider` 字段与结果项级摘要解析都在本插件表面之外。基础组合移除 `searchProvider` 只改变宿主 `web` 行的配置，处置为无动作。 |
| 提交信息 / LLM | `dsh-llm` 与 `dsh-agent-default-model` 只有 manifest 版本号重发；`GenerateOptions`、`LlmRuntime.stream`、失败码枚举与流式调用不变。 |
| Client 包 / 插槽 | `ui-conversation`、`ui-session`、`ui-settings`、`ui-settings-plugins`、`ui-sidebar-right`、`ui-renderer`、`ui-slots`、`ui-primitives`、`client-connection`、`client-locale`、`client-resources` 与 `api-session-controller` 均只有 manifest 版本号重发；`Menu` 锚点接口与插件使用的 primitives / glyph 导出不变，`openTab` / `openResource`、`useSessions(...byId[id].cwd)`、`configForms.get` 调用不变。`ui-settings-web-search` 的改动属于另一个设置页，插件不消费。 |
| Host Git / subprocess / 凭据 / 设置 / 工作区 | `dsh-subprocess`、`dsh-subprocess-local`、`dsh-credentials`、`dsh-settings`、`dsh-workspace`、`dsh-fs`、`dsh-working-directory` 与 `experimental/worktree` 只有版本号重发；`resolveExecutable` / `spawn`、独立 argv、凭据 key/ref 契约与 worktree 结构探测均未改。 |
| liveshare | 只有 `owner-credential-horizon.host.spec.ts` 改为从真实时钟推导凭据期限；插件不导入、不注册该包，处置为无动作。 |
| 共享运行时 | Cordis `4.1.0`、cosmokit `1.9.0`、schemastery `3.19.0` 与 rc.4 相同（`vendor/` 无 diff），落在 `>=4.0.2 <5` / `>=3.18.2 <4` 基础范围内，不新增 OR 子句。 |
| Node / 安装树 | rc.5 仍声明 Node `>=24.9.0`；`0.2.2-rc.5` 加入 `0.2.2` 的 Node `24.9.0` 车道名单，旧宿主继续使用 `22.19.0`。 |

**未进入 peer OR 的新包。** rc.4 → rc.5 的插件 peer 集合没有新增或删除；网页搜索提供方与设置页包由宿主组合自带，插件不导入。

**发布包验证。** `@deepseek-ai/dsh@0.2.2-rc.5` 于 2026-11-18 上架 npm（UTC 13:17，dist-tag `next`，`latest` 仍为 `0.2.2-rc.1`），本插件声明的十七个 DSH peer（含可选 `dsh-credentials`）均在同一波次（UTC 12:50–13:17）发布。逐个下载 rc.4 与 rc.5 的发布 tarball 逐文件比对（36 个 tarball 的 sha1 与 sha512 全部与 registry `dist` 摘要一致，36/36；`dist.fileCount` 也与解包常规文件数 36/36 一致，共 4718 个文件记录）：十八个包中十七个除 `package.json` 的版本号与同批 DSH pin 外零差异，每个 peer 的 `lib/` 与 `src/` 逐文件 sha256 全部相同；`dsh-client-ui-primitives` 整包除 manifest 外逐字节相同，`Menu` 声明与 rc.4 完全一致（`lib/` 中 `getAnchorRect` 仍为 0 处，仍读 `anchorRef` / `anchorPoint`），插件使用的 12 个值导出、6 个类型导出与 9 个 glyph 全部保留；`dsh-api-session-controller` 的 `lib/typert.host.js` 与 rc.4 字节一致；`dsh-llm` 本轮无代码变化（`CONTENT_REFUSED` 失败码保留，`GenerateOptions` / `LlmRuntime` / `Message` / `MessageId` / `TextBlock` 全部存在）。十八个包的运行时与类型导出集合零增删。`@deepseek-ai/dsh` 自身的 `lib/` 26 个文件与 `src/` 10 个文件一致，只有 `docs/config-catalog*`、`docs/subsystems/web*`、`docs/upgrade-guide/README.md` 五处文档更新并新增 `docs/upgrade-guide/v0.2.2-rc.4/web-search-deepseek-model-default/` 两篇指南，运行时依赖仍为 91 个、包集合未变。十八个包声明的 cordis `~4.1.0` / schemastery `~3.19.0` 下限与 rc.4 完全相同，插件现有 `>=4.0.2 <5` / `>=3.18.2 <4` 基础范围无需新增 OR 子句。

**逐车道与浏览器证据。** 隔离矩阵的 `0.2.2-rc.5` 车道在 macOS arm64 / Node `24.18.0` / pnpm `11.7.0` 上以 `--online-install` 重建安装树并完成 bootstrap、upgrade、install、`pnpm peers check`、`compat:check`、测试、文档检查、构建、artifact 与 pack 全部门禁：80 个测试文件、1046 项单测与 7 项 artifact 检查通过；车道安装的开发依赖 pin 为 `0.2.2-rc.5`，宿主运行时钉到 Cordis `4.1.0` / loader `1.1.0` / include `1.1.0` / group `1.1.0` / timer `1.2.0` / cosmokit `1.9.0` / schemastery `3.19.0`，打包产物 `dsh-electron-dsh-plugin-git-0.2.13.tgz` 的 sha256 为 `b8186b5e4eaa8a06609c8fade886ecd0e6c77fb90bb6ba0f9716121508954adc`。开发 pin `0.2.0-rc.2` 上本地运行 `pnpm compat:check`、`pnpm test`（80 个文件、1046 项）、`pnpm docs:check`（65 个 Markdown 文件、986 个链接）、`pnpm build`、`pnpm test:artifact`（7）与 `pnpm pack` 通过。本轮没有 `src/` 代码改动；CI 的升级矩阵从唯一清单选取其余受支持版本，`0.2.2-rc.5` 车道使用 Node `24.9.0`。完整 DSH Web/Desktop 组合与真实远程账号不由本地签收。

## 已验证并承诺支持的版本

唯一版本清单位于 [`src/compat/dsh-version.ts`](../../src/compat/dsh-version.ts)：

- `0.2.2-rc.5`
- `0.3.0-rc.1`

每个 `@deepseek-ai/dsh-*` peer dependency 使用由清单生成的精确 OR 范围。`engines.dsh` 声明与 peer OR 完全相同的精确 OR；两个受支持宿主都会读取它，`pnpm compat:check` 强制两者与唯一清单一致。开发依赖与提交锁文件统一 pin 到 `0.2.2-rc.5`。主 CI 使用冻结锁文件与 `pnpm peers check` 验证此开发 pin；DSH 兼容矩阵 CI 从唯一清单选取 `0.3.0-rc.1`，重新解析依赖并运行 peer 检查、兼容检查、测试、文档检查、构建与 artifact 检查。手动 dispatch 可将矩阵指向一个尚未承诺支持的精确 prerelease，以候选模式验证。兼容代码按服务和导出结构选择旧、新接口，不按版本号分支。
本地可用 `node scripts/run-dsh-matrix.mjs --offline <仓库外新目录>` 按唯一清单逐车道复制当前源码、沿用 `upgrade-dsh.mjs`、冻结安装和正式门禁，记录每车道退出码与日志。离线模式只读取公开版本元数据，安装及其 Node 脚本禁止网络，并使用独立 store/cache；缺失的离线元数据或包会使该车道保持未验证。需要联网安装时，须另获授权后显式使用 `--online-install`，不改变主工作树 pin/锁文件。`compat:check` 的声明检查不能替代这些车道。

跨版本运行时：`0.2.2-rc.5` 使用 Cordis `4.1.0` / schemastery `3.19.0`；`0.3.0-rc.1` 使用 Cordis `4.2.0` / schemastery `3.20.0`，分别由 `~4.1.0 || ~4.2.0` 与 `~3.19.0 || ~3.20.0` 接受。下文历史运行时不代表当前承诺范围。


`dsh-client-ui-primitives` 的发布 bundle 导入 `diff`，但上游没有将其声明为运行时依赖。本插件将 `diff`（`>=9 <10`）声明为 peer。alpha.2 的 bundle 还导入 `simple-icons@16.31.0`，同样未声明运行时依赖；本插件将 `simple-icons`（`>=16.31.0 <17`）声明为 peer，并以 `16.31.0` 做开发依赖 pin。这样严格依赖解析器也能满足上游 bundle 的导入。

`@deepseek-ai/dsh-credentials` 的 peer OR 覆盖 [`src/compat/dsh-version.ts`](../../src/compat/dsh-version.ts) 中 `CREDENTIALS_SEAM_DSH_RELEASES` 声明的 canonical 子集；当前两个受支持版本均包含完整 seam。该 peer 仍标记 `peerDependenciesMeta.optional`，缺失时远程平台边界把 seam 结构性探测为 `credentials-missing` 的 `off`（见[远程平台 RPC](remote-platform-rpc.md)）。

## 0.1.5-rc.3 接口差异评估

晋级 `0.1.5-rc.3` 前，对比了本插件直接使用的十七个上游包在 `0.1.5-rc.2` 与 `0.1.5-rc.3` 的发布 manifest、`lib/` 运行时 bundle 与类型声明。这是一次仅含 manifest 修订的重发：

- **全部 `lib/` 文件字节一致。** `dsh-subprocess`、`dsh-settings`、`dsh-llm`、`dsh-api-session-controller`、Client UI 各包与 `dsh-client-store` 的运行时和 `.d.ts` 在两个版本间没有任何差异，既有结构探测原样工作。
- **宿主运行时由 caret 改为精确 pin。** `dsh-settings@0.1.5-rc.3` 与 `dsh@0.1.5-rc.3` 把 Cordis、schemastery 写成精确 `4.0.2` / `3.18.2`，不再使用 `^4.0.2` / `^3.18.2`。解析到的是同一对副本，本插件 Cordis peer `>=4.0.2 <5` 与 schemastery 依赖 `>=3.18.2 <4` 均接受。升级脚本和兼容门禁原先把下限写成 `^` / `~` 才接受，已扩展为同时接受精确 pin，否则该车道无法切版本、门禁会把合法宿主判成违规。
- **车道专用包在该版本不存在。** `dsh-util-code-language` 与 `dsh-client-shortcuts` 从 `0.1.7-rc.2` 起才发布；升级脚本按 `npm view` 探测在 rc.3 车道移除这两项 devDependencies，开发 pin 的清单与锁文件不受影响。

候选验证于 2026-10-13 在开发机完成。`DSH_COMPAT_MODE=warn` 安装 `0.1.5-rc.3` 后，`pnpm compat:check`、`pnpm test`（215）、`pnpm docs:check`、`pnpm build` 与 `pnpm test:artifact` 全部通过，随后将版本写入唯一清单与 peer OR。

## alpha.2 接口差异评估

晋级 `0.1.6-alpha.2` 前，对比了本插件直接依赖的 alpha.1 与 alpha.2 发布 manifest 和声明文件，并用候选依赖执行构建与回归：

- `dsh-api-session-controller` 调整 Session 管理契约：列表不再暴露 `current` 选择字段，快照移除了 transient queue；选择与生命周期改由 Session 引用和状态接口表达。本插件只根据注入的 `sessionId` 通过稳定的 `useSessions(...byId[id].cwd)` 取工作目录，因此移除了对 `current` 的结构假设。
- `dsh-client-ui-settings` / `dsh-client-ui-settings-plugins` 从 `0.1.6-alpha.2` 起退役 `settings.plugin.item`。该插槽在 `0.1.5-rc.2` 与 `0.1.6-alpha.1` 仍由「插件」分区的 `configurable` 标签页声明。新宿主把社区插件配置放到插件管理页的 `plugins.bundle.config`，键为包名 `@dsh-electron/dsh-plugin-git`，表单出现在该组合包详情页的描述与组件列表之间。`settings.plugins.tab` 只剩功能标签外壳，不是 Git 的配置入口。适配层在 [`src/compat/dsh-client-settings.ts`](../../src/compat/dsh-client-settings.ts) 同时注册两个 slot；宿主没声明的那个保持挂起，因此各已声明版本只显示自己拥有的一面。
- `dsh-client-ui-slots`、`dsh-client-ui-renderer` 与 `dsh-client-ui-conversation` 增加 Factory、显式 Session scope target 等机制，且调整了多个 Conversation 插槽契约。Git 用到的 `conversation.input.left`、`sidebar.right.pane.tab`、`sidebar.right.pane.tab.title` 和这两个设置贡献的注册运行时形态可以继续工作；对设置插槽名的声明差异经小型结构接口隔离。
- `dsh-subprocess` 保留插件实际使用的 `resolveExecutable` 与 `spawn`。alpha.2 增加的 terminal activity 能力与本插件无关；右侧栏 `openTab` / `openResource` 也保留当前调用形态。

主要风险因此集中在 Client slot 消费与依赖包导入，而非 Git Host 的进程调用。候选验证首次发现 primitives bundle 新增未声明的 `simple-icons` runtime import；补齐 peer 后，alpha.2 下 Host/Client 类型构建、测试及 artifact 检查通过。

## 0.1.7-alpha.1 接口差异评估

晋级 `0.1.7-alpha.1` 前，对比了插件直接使用的上游 npm 发布包 `0.1.6-alpha.2` 与 `0.1.7-alpha.1` 的公开声明、manifest 和运行时 bundle：

- **必须适配：设置服务与配置 schema 迁移。** `dsh-client-ui-settings` 删除 `settingsScope.bind({ namespace })` 与 `SettingsScope` 类型，新增 `configForms.get(entryId)` / `ConfigForm`。Git 的提交信息设置卡片依赖旧服务进行快照订阅和 revision-fenced mutate；未适配时新的服务注入永不启动，设置卡片消失。插件现在分别注入 `settingsScope` 与 `configForms`，都接入同一个结构化卡片控制器。新 `mutate` 返回 `boolean`、旧版返回 `void`；控制器根据订阅后的快照判断写入是否落地，兼容两种结果。
- **必须适配：Host 设置由独立 section 转为插件 Config 投影。** `dsh-settings` 移除了 `installSection`，改为从插件 `Config` 的 `.volatile()` 字段生成表单，应用的插件配置引用提供实时值。0.1.7 的提交信息配置字段需要 `volatile`，Host 配置表单自动生成关闭，Client 自有页面通过补丁行 id `dsh-plugin-git`（Loader 条目的 `options.id`）读取整个 Config，并将写操作映射到 `commitMessage.*` 路径。插件管理页的 `plugins.bundle.config` 键仍是包名 `@dsh-electron/dsh-plugin-git`，两者不是同一个字符串。`.volatile()` 从 schemastery `3.18.3`（0.1.7-alpha.1）起提供，`3.18.4`（0.1.7-alpha.2 与 0.1.7-rc.1）同样提供。0.1.5-rc.2、0.1.6-alpha.1 与 0.1.6-alpha.2 的宿主解析到 schemastery `3.18.2`，模块求值期无条件调用 `.volatile()` 会抛出 `volatile is not a function`，插件入口无法加载。适配层先探测该方法是否存在：没有就保持普通字段，旧版仍走 `installSection`。本包对 schemastery 的依赖范围是 `>=3.18.2 <4`，两个宿主副本都满足。
- **必须适配：volatile 字段的运行时值是稳定引用。** schemastery 3.18.3 把 `.volatile()` 字段解析成带 `get()` 的引用；字段缺省时引用仍然存在，`get()` 才返回 `undefined`。提交信息生成若把 `systemPrompt` 当成字符串调用 `trim`，会抛出 `prompt.trim is not a function`。`mode`、`provider`、`model` 与 `maxDiffBytes` 同样是引用，直接传给 LLM 或字节上限会读到对象。读取端用 `Symbol.for('cosmokit.volatile.write')` 识别引用并在每次生成时取 `get()` 快照，因此设置页的修改下一次生成就能生效；旧宿主的普通字符串和数字原样返回。
- **设置 UI 的配置面。** `dsh-client-ui-settings-plugins` 只提供 Settings 插件页框架；`settings.plugins.tab` 留给功能标签。Git 不注册该标签。社区插件配置走 `plugins.bundle.config`，官方宿主平面插件才使用 `plugins.item`。读写仍由 `settingsScope` 或 `configForms` 探测承担。
- **需适配：primitives 图标导出重命名。** `dsh-client-ui-primitives` 将固定尺寸图标（如 `IconChevronDownOutline14`、`IconBranchOutline16`）改为带权重名的 glyph（如 `IconChevronDownOutlineMedium`）。Git 通过本地兼容层先找旧导出，再映射至新 Medium glyph；Menu API 保持可用。同期 `Toast` 新增 `tone` 与 `actions` props，`src/compat/dsh-toast.tsx` 承接该差异（见[远程平台续作验收](#远程平台续作验收)）。
- **当前调用保持兼容：Git 服务与主要 Client 扩展点。** `dsh-subprocess` 保留 `resolveExecutable` / `spawn` 声明；右侧栏插件调用的 `openTab` / `openResource` 和注册所需 SidebarRight tab/resource 类型未改变。
- **上游 bundle 漏声明运行时依赖。** `dsh-client-store@0.1.7-alpha.1` bundle 导入 `zustand` 和 `immer`，但 manifest 未声明它们；严格依赖解析器运行测试时无法解析模块。本包补充 `zustand`（`>=4.4.7 <5`）和 `immer`（`>=10.1.1 <11`）peer，并以匹配上游的开发版本验证。
- **Cordis 跟随宿主副本，不抬高 peer 下限。** 0.1.5-rc.2 到 0.1.6-alpha.2 的宿主是 Cordis `4.0.2`；0.1.7-alpha.1 要求 `^4.0.3`。peer 保持 `>=4.0.2 <5`，因此 4.0.2 宿主仍满足声明。开发 pin 与矩阵车道分别钉到该 DSH 版本声明的精确 Cordis，避免同一棵树里出现两份 Cordis。
- **Session 与 LLM 风险检查：** Session Controller 重组了 subagent catalog 到 projection baseline 的接口，移除若干 catalog 专用成员；插件不调用这些接口，只按 `sessionId` 从 `useSessions(...).byId[id].cwd` 取工作目录。LLM 类型有所扩充/重排，插件依赖的 `GenerateOptions`、`Message`、`MessageId` 与 `TextBlock` 通过候选版构建验证。

候选版本的直接依赖安装后，类型构建、测试及 artifact 检查用于验证上述兼容判断。新的 `ConfigForms.get` 以宿主 Loader 条目的 `options.id` 作为查找键；插件通过补丁行 id `dsh-plugin-git` 读取 Config 表单，旧版仍使用 `git-commit-message` 独立设置 namespace。

## 0.1.7-alpha.2 与 0.1.7-rc.1 接口差异评估

晋级这两个版本前，对照了本地标签 `dsh-v0.1.7-alpha.1`、`dsh-v0.1.7-alpha.2`、`dsh-v0.1.7-rc.1`，以及 npm 发布包的 manifest 与运行时 bundle。插件直接调用的服务在这三段之间没有破坏性改动，已有结构探测继续工作：

- **设置、进程、LLM、侧栏与插槽保持原调用。** `dsh-settings`、`dsh-subprocess`、`dsh-llm`、右侧栏、slots、设置 UI，以及 `useSessions(...).byId[id].cwd`、`modelCatalog`、`currentSelection` 的源码未改。图标导出名不变。`Tooltip` 增加可选 `gap`，`Modal` 增加可选 `onKeyDownCapture`；本插件不传这些参数。Session 分页的 `turnWindow` 与 Conversation 的 preparing/start 工具阶段本插件不调用。
- **schemastery 3.18.4 仍用 `volatile`。** 0.1.7-alpha.1 带 3.18.3；alpha.2 与 rc.1 带 3.18.4。`.volatile()` 与 cosmokit volatile 引用都还在。适配层继续按方法是否存在标记字段，并按 `Symbol.for('cosmokit.volatile.write')` 读取快照。
- **rc.1 宿主按 peer 范围决定是否加载插件。** `app-boot` 的兼容预检用 `semver.satisfies`（含 prerelease）检查每个 `@deepseek-ai/dsh-*` peer。精确 OR 范围里没有该运行时版本时，宿主禁用插件。把 `0.1.7-alpha.2` 与 `0.1.7-rc.1` 写入唯一清单后，peer 范围覆盖这两个宿主。
- **宿主运行时下限从 caret 改为波浪号。** alpha.1 发布 Cordis `^4.0.3` 与 schemastery `^3.18.3`。alpha.2 与 rc.1 发布 Cordis `~4.0.4` 与 schemastery `~3.18.4`。矩阵车道把这两份依赖钉到该范围的精确版本。本包 Cordis peer 仍是 `>=4.0.2 <5`，schemastery 依赖仍是 `>=3.18.2 <4`，因此 4.0.2 / 3.18.2 的旧宿主仍然可加载。
- **没有新的未声明 bundle 依赖。** `dsh-client-store` 仍导入 `zustand` 与 `immer`；primitives bundle 仍导入 `diff` 与 `simple-icons`。已有 peer 覆盖这四个包。

## 0.1.7-rc.2 接口差异评估

晋级 `0.1.7-rc.2` 前，对照了本地标签 `dsh-v0.1.7-rc.1` 与 `dsh-v0.1.7-rc.2`，以及 npm 上 primitives 的发布 bundle。插件直接调用的服务没有需要新版本分支的破坏性改动，已有结构探测继续工作：

- **设置、进程、schema、图标与侧栏导航保持原调用。** `dsh-settings` 与 `dsh-subprocess` 源码未改。`.volatile()` 与 cosmokit volatile 引用仍在，schemastery 仍是 `3.18.4`。Git 用的 Medium glyph 名称未改。`openTab` / `openResource`、`useSessions(...).byId[id].cwd`、`currentSelection()` 未改。`GenerateOptions` 增加可选 `toolHistory`；`Menu`、`Modal`、`Tooltip` 与 `Button` 只增加可选参数。`SidebarRightTabActions.bindCommands` 与 `refreshShortcut` 由宿主提供，Git 页面不实现该接口。
- **宿主运行时下限不变。** rc.2 仍发布 Cordis `~4.0.4` 与 schemastery `~3.18.4`。矩阵车道继续钉这两份依赖的精确下限。Cordis peer 与 schemastery 依赖下限不抬高。
- **rc.2 的 primitives bundle 新增未声明的 DSH 运行时导入。** `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `lib/index.js` 顶层导入 `@deepseek-ai/dsh-util-code-language`。该包只在 `0.1.7-rc.2` 发布，上游只把它写成 devDependency。右侧栏类型同时引用只在该版本发布的 `@deepseek-ai/dsh-client-shortcuts`。这两个名字不能写进与支持清单相同的 peer OR：`app-boot` 用宿主版本满足每一个 `@deepseek-ai/dsh-*` peer，而 `.pnpmfile.cjs` 会把这类依赖改写成当前 pin；开发 pin `0.1.5-rc.2` 上这两个包不存在。升级脚本只在 `npm view` 能看到目标精确版本时，把它们写入该车道的 devDependencies。开发 pin 的清单和锁文件不加这两项。已有的 `diff`、`simple-icons`、`zustand` 与 `immer` peer 继续覆盖更早的未声明导入。

## 0.2.0-rc.1 与 0.2.0-rc.2 接口差异评估

晋级这两个版本前，对照了本地标签 `dsh-v0.1.7-rc.2`、`dsh-v0.2.0-rc.1`、`dsh-v0.2.0-rc.2`，以及 npm 发布包。`0.1.7-rc.2` 之后没有 0.1.8 / 0.1.9。两候选均以 `DSH_COMPAT_MODE=warn` 通过兼容检查、测试、构建与 artifact 检查；写入清单后对全部九个精确版本重建安装树并正式门禁通过。已有结构探测继续工作，没有新增 `src/compat/` 分支。

- **必须处理：peer OR。** 每个 `@deepseek-ai/dsh-*` 包随发行版 lockstep 升到 `0.2.0-rc.1` / `0.2.0-rc.2`。`app-boot` 仍用 `semver.satisfies`（含 prerelease）预检；精确 OR 没有这两个版本时新宿主禁用插件。清单加入后 peer 范围覆盖这两个宿主。
- **插件直接调用的服务源码未改。** `dsh-subprocess` 的 `resolveExecutable` / `spawn`、`dsh-settings.configure({ auto: false })`、`dsh-llm` 的 `GenerateOptions` 与 `stream` `text-delta`、`configForms.get`、slots `conversation.input.left` / `sidebar.right.pane.tab`、`useSessions(...).byId[id].cwd`、`openTab` / `openResource` 方法签名均保持。`Button`、`Menu`/`MenuEntry`（含 `type: 'label'` 与 `text`）、`Tooltip` 的 `label` / `side` / `delayMs`，以及 Git 使用的五个 Medium glyph 仍导出；primitives 只增加可选参数与 `MenuGroup`。
- **宿主运行时下限不变。** 两个 0.2.0 发行版仍发布 Cordis `~4.0.4` 与 schemastery `~3.18.4`。矩阵车道钉该范围的精确下限。本包 Cordis peer 与 schemastery 依赖下限不抬高。
- **0.2.0-rc.2 右侧栏内部重构（rc.1 仍为旧模型）。** 公开类型 `SidebarRightBinding` 被删除；`ISidebarRight.mounted` 从「seat 已 bind 的 session」改为「屏幕上的 session」，并在 React 渲染前发布。本插件不导入 `SidebarRightBinding`、不读 `mounted`、不调 `bind`，只调用 `openTab` 与 `openResource`。无 session 选中时仍抛 `sidebarRight: no session surface is mounted`。仓库测试使用 fake，不覆盖真实 `mounted` 时序。
- **0.2.0 新增包不进入 peer OR。** `@deepseek-ai/dsh-client-product-analytics`、`dsh-otel`、`dsh-experimental-schedule-bundle` 与 `dsh-client-ui-settings-session-log` 仅从 0.2.0-rc.1 发布。conversation 对 product-analytics 是类型侧 `import type {}` 与 devDependency；候选类型构建与测试未要求安装该包。把它们写成与支持清单相同的 peer OR，会让旧宿主的 `app-boot` 预检失败。
- **车道专用包继续按发布探测。** `dsh-util-code-language` 与 `dsh-client-shortcuts` 在 `0.1.7-rc.2`、`0.2.0-rc.1` 与 `0.2.0-rc.2` 均有发布。开发 pin 现为 `0.2.0-rc.2`，提交锁文件包含这两项；它们仍不进入 peer OR。升级脚本只在 `npm view` 看到目标精确版本时把它们写入该车道的 devDependencies，切到更早发行版时再移除。0.2.0 的 primitives 发布 bundle 仍顶层导入 `dsh-util-code-language`，并额外导入 `dsh-util-workspace-path`；后者由传递依赖装上，不进入 peer OR。已有的 `diff`、`simple-icons`、`zustand` 与 `immer` peer 继续覆盖更早的未声明导入。

## 官方 DiffBlock 接入

Git Client 从 primitives 的公开入口复用 `DiffBlock`，不导入官方 `ui-deliverables` 的私有 `FileDiff` 源码，也不要求改动 DSH 宿主。官方完整 `changes-review` 页面绑定会话回合的变更记录，不能直接代替 Git 的 index/HEAD/worktree 比较；本插件保留原有 `git.diff` 地址与取数适配，只删除自写的 patch 行渲染与样式。渲染职责见[架构总览](../architecture/overview.md)。

`0.1.5-rc.2` 的组件把 old/new 片段中的每行当作移除/添加；自 `0.1.6-alpha.1` 起，组件比较片段并保留共享上下文。`src/compat/dsh-diff.ts` 用公开纯函数 `diffTotals` 对相同文本的计数探测该行为：支持上下文时传完整 hunk，否则只传由上下文隔开的修改片段，避免把未修改行当成更改。旧版的 `files(count)` labels 与新版的 code/wrap/unwrap labels 同时提供，中文和英文都由 Git 字典拥有。支持清单和开发 pin 不变。

新增的 `tests/dsh-diff.client.spec.ts` 在矩阵每个车道使用该车道实际安装的官方组件计数，验证共享上下文不会增加编辑数；详情面板与并发面板测试直接渲染官方组件，覆盖复制控件、折叠、地址恢复、再次导航与结果隔离。新增 adapter 规格用临时仓库的真实 Git patch 验证增删、暂存/工作区、Unicode 路径、二进制、重命名与缺少末尾换行，并拒绝截断输出。

本次迁移对开发 pin `0.2.0-rc.2` 运行完整测试、构建与产物检查；其余八个支持版本分别在临时目录重建安装树，通过兼容门禁、78 项相关回归、构建与产物检查。实际开发安装树、manifest 与 lockfile 保持原 pin。未进行真实 Web/Desktop 浏览器交互验证。

## 0.2.1-alpha.1 与 0.2.1-alpha.2 接口差异评估

`0.2.1-alpha.2` 与 `0.2.1-alpha.1` 均已写入 [`src/compat/dsh-version.ts`](../../src/compat/dsh-version.ts) 与 peer OR。开发 pin 与锁文件仍保持 `0.2.0-rc.2`，候选验证不会改变默认开发基线。

对照本地标签 `dsh-v0.2.0-rc.2`、`dsh-v0.2.1-alpha.1`、`dsh-v0.2.1-alpha.2` 的公开源码与 npm 发布包后，和本插件有关的差异如下。工作目录与 worktree 只在 `0.2.1-alpha.2` 出现；`0.2.1-alpha.1` 没有这两个包，该版本宿主不携带有效目录投影，插件继续回落到会话头 `cwd`。

- **必须适配：有效目录不再等于会话头 `cwd`。** `0.2.1-alpha.2` 的 `ctx.workingDirectory` 把原始项目路径留在会话头，把有效目录记成投影 `workingDirectory`，并由 Session Controller 的控制帧推到客户端 `projectionValues`。`useSessions(...byId[id].cwd)` 仍是原始项目路径，不会随 `working-directory/change` 更新。插件在投影值为非空字符串时使用它，否则继续用会话头 `cwd`。旧宿主没有该键，行为与原来一致。
- **必须适配：写操作不能停在上一个检出。** 目录变化时，该会话的 Client 控制器中止旧绑定的 `/git` RPC 与尚未发出的写操作；已发出的工作树创建使用独立请求信号等待结果，避免其自身的目录投影取消成功回执，控制器卸载仍取消创建。宿主在 `agents.get` 与 `workingDirectory.get` 都能调用、且会话 agent 仍活着时，拒绝仓库根与该有效目录检出不一致的写请求。没有这两个服务、没有活 agent，或请求没带 `sessionId` 时，仍使用调用方给出的仓库路径。不使用进程级 `process.cwd()`。
- **优先协作上游，按设置启用本地 worktree 创建。** 本插件结构性探测 `ctx.worktrees.create`；上游运行时存在时，创建委托它执行，并由上游调用 `workingDirectory.set`。未挂载上游且 `git-worktrees.enabled` 为真时，本插件提供本地 `git worktree add -b` 创建；两者皆无时关闭创建。本插件不注册竞争模型工具，也不删除、修剪分支或检出。创建模式、检出池配置与动态 tab 生命周期以[架构总览的 Worktree 边界](../architecture/overview.md)为准。它用 `git worktree list --porcelain -z`（旧 Git 回退到换行形式）发现全部来源的检出，区分主检出与 linked checkout。用户选择「在此会话中使用」时，宿主只对列表中的路径调用 `workingDirectory.set`。目录服务不存在，或请求中的会话没有活 agent 时，进入操作不可用，本地创建仍可执行；上游创建需要活 agent。Changes / Diff / Graph / Commit 仍可用。
- **插件直接调用的其他服务没有新的版本分支。** `dsh-subprocess` 的 `resolveExecutable` / `spawn` 签名保持。`0.2.1-alpha.2` 的 subprocess-local 只调整 Windows 终端 host，Git 的管道 spawn 不依赖它。右侧栏 `openTab` / `openResource` 保持；内部 reveal 规则有调整，本插件不读 `mounted`。设置 slot `settings.plugin.item` 与 `plugins.bundle.config` 仍在。`GenerateOptions` 与 `stream` 的 `text-delta` 仍是提交信息生成所用的形状；`prepareCall` 增加的可选参数本插件不传。Conversation 的 `bindDraftMirror` 改名为 `bindDraftPersistence`，改名随 `0.2.1-alpha.1` 落地，Git 不使用该回调。
- **alpha.1 相对 0.2.0 的其余差异均为新增而非破坏。** Session Controller 增加可选 `listWorkSliceMs` 部署项；Conversation 增加 `ToolArgs`/`PartialArguments` 工具参数视图、`DraftInput` 草稿类型与 `requestDraftInitialization`；primitives 增加 `InlineEditor` 导出。插件不调这些接口；`conversation.input.left` 契约、`useSessions(...byId[id].cwd)` / `projectionValues` 形状、Medium glyph、`diffTotals` / `DiffBlock` 标签、`Menu` / `Tooltip` 在两侧均保持。alpha.1 bundle 没有新增未声明的运行时导入，车道专用包 `dsh-util-code-language` 与 `dsh-client-shortcuts` 在该版本均有发布。
- **不能写进 peer OR 的新包。** `@deepseek-ai/dsh-working-directory`、`@deepseek-ai/dsh-tool-working-directory`、`@deepseek-ai/dsh-experimental-worktree` 与 `@deepseek-ai/dsh-experimental-tool-worktree` 从 `0.2.1-alpha.2` 起才存在。把它们写成与支持清单相同的 peer OR 会让旧宿主的 `app-boot` 预检失败。插件用方法形状探测 `agents`、`workingDirectory` 与 `worktrees`，不从这些包导入。

候选验证分两次在开发机完成。2026-10-10 以 `DSH_COMPAT_MODE=warn` 分别安装 `0.2.1-alpha.1` 与 `0.2.1-alpha.2` 后，两条车道的 `pnpm compat:check`、`pnpm test`（207）、`pnpm docs:check`、`pnpm build` 与 `pnpm test:artifact` 都通过；当时只将经过接口评估与 Web 会话验证的 `0.2.1-alpha.2` 纳入支持清单。2026-10-13 以 `DSH_COMPAT_MODE=warn` 重新安装 `0.2.1-alpha.1`，`pnpm compat:check`、`pnpm test`（215）、`pnpm docs:check`、`pnpm build` 与 `pnpm test:artifact` 再次全部通过，`0.2.1-alpha.1` 随之写入唯一清单与 peer OR。候选安装树对上游 `@deepseek-ai/cordis-plugin-include@~1.0.10-alpha.1` 与 `@deepseek-ai/cordis-plugin-group@~1.0.5-alpha.1` 有 peer 警告；那两个包不是本插件的 peer。开发 pin 与锁文件保持 `0.2.0-rc.2`。

同日用本地源码检出的 DSH `0.2.1-alpha.2`（`d743267388`）启动了 Web 浏览器会话。隔离的 `DSH_HOME` 把本分支构建产物以本地链接装进 `web` profile；当时 `0.2.1-alpha.2` 尚不在支持清单中，加载前授予了 `@dsh-electron/dsh-plugin-git@0.2.4` 对这一精确宿主版本的豁免。会话工作区是主检出里的子目录。Git 更改面板读到父仓库分支 `main`，列出主检出的未跟踪文件，并在「其他检出」中给出链接工作树和「在此会话中使用」。点选之后，会话头 `cwd` 仍是该子目录，有效目录投影变为链接工作树；面板改为 `feature · 链接的工作树`，只显示该工作树自己的未跟踪文件。在面板里暂存这个文件时，写入落在链接工作树，主检出的未跟踪文件保持未暂存；取消暂存后两边都回到验证开始时的状态。再选回主检出后，面板恢复主检出的文件，有效目录投影变为主检出根，会话头 `cwd` 不变。同一工作区里另一个尚未切换的空白会话，其有效目录投影仍停在子目录。宿主侧边栏只显示当前空白会话，所以这一隔离没有在界面上点选复核。没有启动 Desktop，也没有配置模型，因此没有覆盖提交信息生成。

## 0.2.1-alpha.3 接口差异评估

晋级 `0.2.1-alpha.3` 前，对照了本地标签 `dsh-v0.2.1-alpha.2` 与 `dsh-v0.2.1-alpha.3` 的公开源码，以及 npm 发布包的 manifest 与运行时 bundle。本插件直接调用的服务没有破坏性改动，已有结构探测继续工作，没有新增 `src/compat/` 分支：

- **必须处理：peer OR 与运行时下限。** 每个 `@deepseek-ai/dsh-*` 包 lockstep 升到 `0.2.1-alpha.3`；`app-boot` 的兼容预检要求精确 OR 覆盖该版本。宿主运行时声明的下限从 Cordis `~4.0.5-alpha.1` / schemastery `~3.18.5-alpha.1` 抬到 `~4.0.5-alpha.2` / `~3.18.5-alpha.2`，兼容门禁按声明下限检查实际解析副本，因此 Cordis peer 与 schemastery 依赖各追加一条 `|| ~*-alpha.2` 子句；旧子句保留，alpha.1/alpha.2 车道仍解析到 `4.0.5-alpha.1` / `3.18.5-alpha.1`。
- **插件直接调用的服务源码未改。** `dsh-subprocess`、`dsh-subprocess-local`、`dsh-settings`、`dsh-agent-default-model`、`dsh-working-directory`、`dsh-util-code-language`、`dsh-client-locale`、`dsh-client-ui-sidebar-right`、`dsh-client-ui-settings-plugins` 等包的 `src/` 没有差异，只 bump 版本与 locale。`ctx.agents.get`、`workingDirectory.get` / `set`、`ctx.worktrees.create` 的调用形状保持；worktree 服务内部把 `--no-lazy-fetch` 参数换成 `GIT_NO_LAZY_FETCH` 环境变量，不经本插件接口。
- **Client 侧差异均为新增或本插件未读字段的收缩。** `SessionSummary.cwd` 与 `projectionValues` 保持，`sessions.create` 只增加可选 `agentPreset`；`connection` 的 `ConnectionHandle.rpc` 保持，`/client` 入口拆成 browser/node 两份构建而 types 路径不变，`OperatorPeer` 改名 `Peer` 属宿主内部重构；Conversation 增加 `conversation.user.text`、`conversation.images.content`、`conversation.hero.options` 等插槽，`conversation.input.left` 契约不变；primitives 移除 `projectUserText` / `UserTextReferences`（本插件未使用），新增 `HoverCardGroup`，`DiffBlock` / `diffTotals` / `SettingsForm` / `Menu` / `Tooltip` / `Button` / `Modal` / `Input` / `Tag` / `Switch` 与全部 Medium glyph 保持导出；`ConfigFormSnapshot` 移除 `mode` 字段，本插件只读 `status` / `writable` / `revision` / `value`；`ui-slots` 增加 `inline` 选项与 keyed hook 的 `member` 形参；`dsh-llm` 增加可选的 `imageRequestTarget` 与 `LlmNativeAuth` 等字段，`GenerateOptions` 与 `stream` 的 `text-delta` 未改；`ui-session` 自身的 client inject 增加 `remoteAccess`，属宿主组合而非本插件声明。
- **不能写进 peer OR 的新包。** `@deepseek-ai/dsh-api-remote-access` 从 `0.2.1-alpha.3` 起才发布；写成与支持清单相同的 peer OR 会让旧宿主的 `app-boot` 预检失败。本插件不从该包导入。
- **没有新的未声明 bundle 依赖。** primitives、client-store、conversation、sidebar-right、connection、ui-session、ui-settings、ui-renderer、ui-slots 与 session-controller 的发布 bundle 顶层导入清单与 alpha.2 逐项一致；已有的 `diff`、`simple-icons`、`zustand` 与 `immer` peer 继续覆盖未声明导入。schemastery `3.18.5-alpha.2` 保留 `.volatile()` 与 cosmokit volatile 引用语义，适配层原样工作。

候选验证于 2026-10-15 在开发机完成。`DSH_COMPAT_MODE=warn` 安装 `0.2.1-alpha.3` 后，`pnpm compat:check`、`pnpm test`（299）、`pnpm docs:check`、`pnpm build` 与 `pnpm test:artifact` 全部通过；候选安装树对上游 `@deepseek-ai/cordis-plugin-include@~1.0.10-alpha.2` 与 `@deepseek-ai/cordis-plugin-group@~1.0.5-alpha.2` 有 peer 警告，那两个包不是本插件的 peer。随后在 alpha.3 安装树上以正式门禁重跑 `pnpm compat:check` 通过，开发 pin 与锁文件恢复 `0.2.0-rc.2`。

## 0.2.1-alpha.4 接口差异评估

晋级 `0.2.1-alpha.4` 前，对照了本地标签 `dsh-v0.2.1-alpha.3` 与 `dsh-v0.2.1-alpha.4` 的公开源码，以及 npm 发布包的 manifest 与运行时 bundle。本插件直接调用的服务没有破坏性改动，已有结构探测继续工作：

- **必须处理：peer OR、`engines.dsh` 与插件准入预检。** 每个 `@deepseek-ai/dsh-*` 包 lockstep 升到 `0.2.1-alpha.4`。`app-boot` 兼容预检与 `plugin-manager` 改为先读插件 manifest 的 `engines.dsh`：该字段存在时由它单独判定准入，不再逐一检查 peer；字段缺失时回退原有的 `@deepseek-ai/dsh-*` peer `semver.satisfies`（含 prerelease）检查。本插件新增 `engines.dsh` 声明，内容与 peer 精确 OR 完全一致，`pnpm compat:check` 校验两者与唯一清单同步；旧宿主忽略该字段，准入行为不变。上游 `PluginCompatibility.peers` 改名 `requirements`，属宿主内部结构，本插件不消费。
- **插件直接调用的服务源码未改。** `dsh-subprocess`、`dsh-settings`、`dsh-llm`、`dsh-api-session-controller`、`dsh-client-connection`、`dsh-client-ui-session`、`dsh-client-ui-sidebar-right`、`dsh-client-ui-slots`、`dsh-client-ui-primitives`、`dsh-client-ui-settings` / `-plugins`、`dsh-client-locale`、`dsh-client-resources`、`dsh-client-store`、`dsh-agent-default-model`、`dsh-util-code-language`、`dsh-working-directory` 与 `dsh-experimental-worktree` 在 alpha.3→alpha.4 间只有 manifest 版本 bump。`resolveExecutable` / `spawn`、`configForms.get`、`useSessions(...byId[id].cwd)` / `projectionValues`、`openTab` / `openResource`、`GenerateOptions` 与 `stream` 的 `text-delta`、`conversation.input.left`、Medium glyph、`diffTotals` / `DiffBlock` 标签等接缝全部保持。
- **`ui-conversation` 输入机内部重构。** alpha.4 把斜杠命令从触发词文本改为编辑器内 command chip，`InputEvent` / `DraftSnapshot` 相应调整并新增 `resolveClaim`。Git 只占用 `conversation.input.left` 插槽，不实现 `InputTriggerController`，该插槽契约与渲染路径未变。
- **`dsh-subprocess-local` 的 Linux 容器选择重构为可失效重探的选择器。** 仅影响 Linux 上 systemd scope 决策与 terminal 启动路径；本插件经 `dsh-subprocess` 以独立 argv 调用 `git`，不经 PTY，接口未变。
- **宿主运行时下限不变。** alpha.4 仍声明 Cordis `~4.0.5-alpha.2` 与 schemastery `~3.18.5-alpha.2`；既有 `|| ~*-alpha.2` 子句已覆盖，不再追加。
- **不能写进 peer OR 的新包。** plugin-market 家族（`dsh-plugin-market`、`dsh-client-ui-plugin-market`、`dsh-util-plugin-market-index`、`dsh-experimental-plugin-market-bundle`）从 `0.2.1-alpha.4` 起才发布；写成与支持清单相同的 peer OR 会让旧宿主预检失败。本插件不从这些包导入。
- **没有新的未声明 bundle 依赖。** 对本插件消费的十七个上游包逐一比对 alpha.3 与 alpha.4 tarball 的运行时顶层导入，清单逐项一致；`diff`、`simple-icons`、`zustand` 与 `immer` peer 继续覆盖既有未声明导入。schemastery `3.18.5-alpha.2` 的 `.volatile()` 与 cosmokit volatile 引用语义不变，适配层原样工作。

候选验证于 2026-10-16 在开发机完成。`DSH_COMPAT_MODE=warn` 安装 `0.2.1-alpha.4` 后，`pnpm compat:check`、`pnpm test`（299）、`pnpm docs:check`、`pnpm build` 与 `pnpm test:artifact` 全部通过；随后在候选安装树上以正式门禁重跑 `pnpm compat:check` 通过，开发 pin 与锁文件恢复 `0.2.0-rc.2`。

同日在开发机用发布的 `@deepseek-ai/dsh@0.2.1-alpha.4` npm 包启动隔离 `DSH_HOME` 的 Web 宿主做实机验证：`dsh plugin --profile web add` 装入本分支构建的 tarball，准入预检直接读取新增的 `engines.dsh` 并通过，组合树出现 `dsh-plugin-git` 行；启动无告警，客户端 bundle 正常供给。浏览器会话中 Git 三个侧栏页（Changes / Diff / Graph / Worktrees）按真实仓库状态渲染，暂存与取消暂存写操作落在正确仓库根，插件管理页该 bundle 的配置卡正常渲染。未配置模型，未覆盖提交信息生成。

## 0.2.1-alpha.5 ~ 0.2.1-rc.2 接口差异评估

晋级 `0.2.1-rc.2` 时一并审查了 `0.2.1-alpha.5` 与 `0.2.1-rc.1` 两个中间发布，对照本地标签 `dsh-v0.2.1-alpha.4` 至 `dsh-v0.2.1-rc.2` 的公开源码，以及 npm 发布包的 manifest、类型声明与运行时 bundle。本插件直接调用的服务没有破坏性改动，已有结构探测继续工作，没有新增 `src/compat/` 分支：

- **必须处理：peer OR 与 `engines.dsh`。** 每个 `@deepseek-ai/dsh-*` 包 lockstep 升至 `0.2.1-rc.2`；唯一清单、peer 精确 OR 与 `engines.dsh` 各追加 `0.2.1-alpha.5`、`0.2.1-rc.1`、`0.2.1-rc.2` 三个版本。`engines.dsh` 准入语义不变。
- **宿主运行时下限回到正式版。** alpha.5 仍声明 Cordis `~4.0.5-alpha.2` 与 schemastery `~3.18.5-alpha.2`；rc.1 与 rc.2 改用正式版 `~4.0.5` / `~3.18.5`。稳定副本 `4.0.5` / `3.18.5` 已落在 Cordis peer `>=4.0.2 <5` 与 schemastery 依赖 `>=3.18.2 <4` 的基础范围内，未新增 OR 子句；既有 `|| ~*-alpha.1/2` 子句继续服务 alpha 车道。
- **插件直接消费的包只有版本 bump。** `dsh-subprocess`、`dsh-subprocess-local`、`dsh-settings`、`dsh-llm`、`dsh-api-session-controller`、`dsh-client-connection`、`dsh-client-locale`、`dsh-client-resources`、`dsh-client-store`、`dsh-client-shortcuts`、`dsh-client-ui-conversation`、`dsh-client-ui-primitives`、`dsh-client-ui-renderer`、`dsh-client-ui-session`、`dsh-client-ui-settings` / `-plugins`、`dsh-client-ui-slots`、`dsh-client-ui-layout`、`dsh-experimental-worktree`、`dsh-util-code-language` 与 `dsh-working-directory` 在 alpha.4→rc.2 间 `src/` 与类型声明无接口差异。仅有的两处 artifact 差异：`dsh-client-ui-sidebar-right` 面板样式补 `overflow:clip`（对应 alpha.5 修复 Page Up 使界面左偏的问题）与 `dsh-client-ui-dockkit` 的 `DockLayout` JSDoc 澄清，均不改变插件消费的 API。`resolveExecutable` / `spawn`、`configForms.get`、`useSessions(...byId[id].cwd)` / `projectionValues`、`openTab` / `openResource`、Medium glyph、`diffTotals` / `DiffBlock`、`conversation.input.left`、`ctx.worktrees.create` 形状探测等接缝全部保持。
- **rc 波次新增能力均不经本插件接缝。** 上游新增 `conversation.input.model.label` 插槽、`working_directory` 工具、插件启用/停用/更新后的依赖同步与热重载、自定义插件索引源等；均不改变本插件声明的插槽或服务契约。官方实验性 Git Worktrees 组合包 `dsh-experimental-tool-worktree` 自 `0.2.1-alpha.3` 起发布，其挂载的 `ctx.worktrees` 运行时本插件已通过 `isUpstreamWorktrees` 结构探测委托。
- **不能写进 peer OR 的新包。** `dsh-client-ui-deepseek-model-label-1017` 从 `0.2.1-rc.2` 起才发布；写成与支持清单相同的 peer OR 会让旧宿主预检失败，本插件不导入。lane 专用包 `dsh-util-code-language` 与 `dsh-client-shortcuts` 在三个候选版本均已发布，升级脚本原样探测保留。
- **没有新的未声明 bundle 依赖。** 对本插件消费的二十三个上游包逐一比对 alpha.4 与 rc.2 tarball 的运行时顶层导入，清单逐项一致；`diff`、`simple-icons`、`zustand` 与 `immer` peer 继续覆盖既有未声明导入。schemastery 正式版 `3.18.5` 的 `.volatile()` 与 cosmokit volatile 引用语义不变，适配层原样工作。

候选验证于 2026-10-17 在开发机完成。`DSH_COMPAT_MODE=warn` 下分别以 `0.2.1-alpha.5`、`0.2.1-rc.1`、`0.2.1-rc.2` 三条车道安装，`pnpm compat:check`、`pnpm test`（299）、`pnpm docs:check`、`pnpm build` 与 `pnpm test:artifact` 全部通过；晋级清单写入后在 `0.2.1-rc.2` 安装树上以正式门禁重跑 `pnpm compat:check` 通过，开发 pin 与锁文件恢复 `0.2.0-rc.2`。

## 0.2.1-rc.3 接口差异评估

晋级前对照了本地标签 `dsh-v0.2.1-rc.2` 与 `dsh-v0.2.1-rc.3`（发行提交 `d02ea370ee`），以及 23 个直接 DSH 开发依赖的 npm manifest、公开类型声明和 `lib/` 发布产物。已有结构适配层继续工作，没有新增版本分支：

- **准入声明需扩展。** 唯一支持清单、`engines.dsh` 与全部 DSH peer OR 追加 `0.2.1-rc.3`；optional credentials peer 同步追加到 `CREDENTIALS_SEAM_DSH_RELEASES`。宿主仍优先读取 `engines.dsh`，早期宿主继续检查 peer OR。开发 pin 保持 `0.2.0-rc.2`。
- **Host 与凭据接缝保持。** `dsh-subprocess` / `-local`、`dsh-settings`、`dsh-llm`、`dsh-agent-default-model` 和 `dsh-credentials` 的发布运行时与类型声明均未改变。`resolveExecutable` / `spawn`、volatile 配置引用、LLM `GenerateOptions` / `text-delta`、凭据 key/ref 契约保持；上游 working-directory 与 experimental worktree 的源码也未改变。
- **导航入口自定义是宿主新增能力。** Conversation 新增 `conversation.session.header.views.actions`，右侧栏新增 `sidebar.right.tab.guide.actions` 与 guide pin 状态；取消固定与选中分离。Git 的 `conversation.input.left`、`sidebar.right.pane.tab` / `.title`、tab type / guide 注册和 `openTab` / `openResource` 契约未改，插件贡献自动进入宿主既有注册表，无需依赖新包 `dsh-client-ui-entry-customization`。该包仅从 rc.3 发布，不能加入覆盖旧版本的 peer OR。
- **Client 其他变化不改变 Git 调用。** Conversation 的 `MessageSubmissionState` 新增必需 `newSession` 与可选 `agentPreset`，draft 初始化新增可选 `whenDraftExists`，header 注入新增 pin/action hooks；插件不构造这些对象。Session Controller 仅修改 `SessionSummary` 的 JSDoc，`useSessions(...byId[id].cwd)` 与 `projectionValues` 保持。primitives 的 `Menu` 新增可选 `minWidthFromAnchor`、`MenuItemButton` 新增可选 `current`，Tooltip 增强视口避让并允许 `left`，图标新增 glyph；Git 使用的 props、导出名及 `MarkdownText` / `DiffBlock` 均保留。
- **官方模型发现改由 provider 负责。** rc.3 将 DeepSeek API Key 路线接入官方 `/models` 列表，并调整账户路线与共享 listing 缓存；插件通过 `modelCatalog()` / 默认模型服务选择模型，不消费这些 provider 的内部缓存或配置结构。模型目录与生成接口保持原调用，不新增固定模型 id 或网络调用。
- **安装树保持同一发行波次。** rc.3 仍声明 Cordis `~4.0.5` 与 schemastery `~3.18.5`，现有范围接受精确副本。23 个包的发布 bundle 顶层外部导入集合与 rc.2 一致；既有 `diff`、`simple-icons`、`zustand`、`immer` peer 继续覆盖未声明导入。

验证于 2026-10-25 在 macOS 开发机完成：

- **候选与正式准入。** rc.3 先在未列入清单时以 `DSH_COMPAT_MODE=warn` 通过 `pnpm compat:check`、`pnpm test`（528）、`pnpm docs:check`、`pnpm build` 与 `pnpm test:artifact`（4）；晋级后以正式门禁重跑同一组检查，全部通过。该版本另通过 `pnpm test:e2e` 的 7 项浏览器认证流程测试。
- **原有全部版本回归。** 对其余 17 个已支持精确版本逐一使用 `scripts/upgrade-dsh.mjs` 重建安装树，并以正式门禁运行上述五项检查，全部通过。`0.1.5-rc.2` 至 `0.2.0-rc.1` 各通过 527 项测试，另 1 项凭据构造器差分测试按设计跳过，且断言 optional credentials 包确实未安装；`0.2.0-rc.2` 至 `0.2.1-rc.2` 各通过 528 项。每条车道均通过 4 项 artifact 检查，服务测试使用临时真实 Git 仓库与已安装的 subprocess runtime。
- **真实 Web 组合与发布包。** 用本地 rc.3 构建的 CLI 在隔离 `DSH_HOME` 的 `web` profile 安装本插件 tarball，未经兼容豁免即可启动。浏览器中 Git、Git 图谱与远程入口正常注册；临时仓库显示正确分支与未跟踪文件，暂存、官方 DiffBlock 展示、取消暂存及图谱均正常，磁盘 Git 状态与面板一致，测试文件恢复为未跟踪状态。
- **覆盖边界与恢复。** 没有启动原生 Desktop，没有在 Linux / Windows 上执行本次矩阵；未配置真实模型，未覆盖官方 `/models` 网络发现或真实 LLM 提交信息生成；认证端到端测试使用隔离 fixture，不调用真实 GitHub 账号。验证完成后开发清单、锁文件和安装树恢复 `0.2.0-rc.2`，临时候选 pin 不提交。

## Session 日志的回读边界（降级不可读）

宿主持久化读路径拒绝解释包含未知必需事件的日志：`dsh-session-persistence` 对不在 `KNOWN_SESSION_EVENT_TYPES` 且未标 `ignorable` 的事件直接拒绝。`0.2.1-alpha.3` 起写入方新增 `job/registered` / `job/settled` 两个必需事件（后台作业登记，agent 的 bash 调用即产生）；因此凡在 ≥ `0.2.1-alpha.3` 宿主上运行过这类作业的会话，回到 `0.2.1-alpha.2` 及更早版本（含 `0.2.0-rc.2`）打开时，历史加载以 `SESSION_QUERY_PERSISTENCE_FAILED` 失败。这是上游刻意的前向兼容防护，与本插件的支持声明无关——插件不读 Session 日志，宿主该行为不受插件影响。症状与解法见 [troubleshooting 条目](../troubleshooting/session-log-newer-harness.md)。

## 静态一致性门禁

上游 DSH 包把同级依赖写成 caret，例如 `^0.1.5-rc.2`。这个范围接受同一 core 上更后的 prerelease，pnpm 在 `autoInstallPeers` 下会装成 registry 里当前最高的匹配版本。只钉住根清单时，锁文件仍会混入 `0.1.5-rc.3`、`0.1.7-alpha.1` 或更旧的 `0.1.1-rc.2`。`.pnpmfile.cjs` 在每次安装时把传递依赖、可选依赖和 peer 里的全部 `@deepseek-ai/dsh-*` 改成当前精确版本。目标版本优先取 `DSH_COMPAT_VERSION`，否则取根 devDependency 的唯一 pin。根清单自己的 devDependency pin 和多版本 peer OR 范围保持不变。

`pnpm compat:check` 在构建之前检查：

1. peer dependencies 与 `engines.dsh` 是否与精确版本清单一致；
2. 每个 DSH peer 是否有对应开发依赖；
3. 所有 DSH 开发依赖是否 pin 在同一已支持版本；
4. 当前 `node_modules` 中每个已声明的 DSH 包是否存在且解析到该 pin；
5. `pnpm-lock.yaml` 的 `packages` 段里，每个 `@deepseek-ai/dsh-*` 是否都等于该 pin；出现任何其他版本即失败；
6. 已安装的 `@deepseek-ai/dsh-settings` 所声明的 Cordis 与 schemastery caret 或波浪号下限，是否就是当前解析到的精确版本，且本包的 Cordis peer 与 schemastery 依赖范围接受这个副本。

第 6 项挡住「DSH 包是旧版本、Cordis / schemastery 却被漂到新版本」的安装。那种树上类型检查和单测可以通过，真实宿主加载插件时仍会失败。schemastery 依赖保持 `>=3.18.2 <4`，并另列 `|| ~3.18.5-alpha.1 || ~3.18.5-alpha.2 || ~3.18.6-alpha.1 || ~3.18.6-alpha.2` 以接受 0.2.1 / 0.2.2 候选宿主的 prerelease 副本；Cordis peer 同样在 `>=4.0.2 <5` 之外接受 `~4.0.5-alpha.1`、`~4.0.5-alpha.2`、`~4.0.6-alpha.1` 与 `~4.0.6-alpha.2`。仓库用 `pnpm-workspace.yaml` 的 `overrides` 把当前车道钉到该版本声明的精确副本；Cordis 由开发依赖的精确版本钉住。升级脚本在切换车道时同时改这两处，波浪号下限里的 prerelease 也算精确 pin。

主 CI 使用已提交锁文件中的开发 pin，冻结安装后运行兼容门禁、测试、文档检查、构建与 artifact 检查，并保留 pnpm 11 默认的 24 小时发布冷却。开发 pin 若发布未满 24 小时，把该 pin 在锁文件中的精确 `@deepseek-ai/dsh-*` 版本写入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，并整表替换旧 pin，让冻结安装能解析已提交锁文件。pnpm 11.7 对同一个包名只认第一条 `name@version`，追加新 pin 不会覆盖旧条目。这不是给未列入清单、也不是给混装的 prerelease 开白名单。`.github/workflows/upgrade.yml` 通过 `scripts/check-dsh-compat.mjs --list-non-default` 从唯一版本清单中动态生成非开发 pin 的矩阵，避免再复制维护版本数组。每个车道切换至对应精确版本后非冻结安装；该 job 设置 `pnpm_config_minimum_release_age=0`，因为这条车道要安装刚发布的 prerelease，豁免不写入 `pnpm-workspace.yaml`。随后运行同一组门禁。两条工作流均不会静默改变支持清单。

该检查保证锁文件中的 DSH 包是同一个版本，不承诺非 DSH 的宿主依赖树没有上游 peer 警告。全宿主依赖图的整合验证需由上游组合仓库负责。

## 候选版本验证与晋级

`.github/workflows/upgrade.yml` 在 PR、main 更新和每周定时执行时回归其余全部受支持版本。手动运行时可传入一个精确 prerelease 版本，以 `DSH_COMPAT_MODE=warn` 验证未列候选；候选模式不修改清单或 peer 声明。

候选车道成功是升级证据，不会自动扩大支持承诺。晋级时应审查上游接口差异与验证结果，然后更新唯一清单和 peer 范围；开发 pin 可按需调整，非默认矩阵由脚本自动随清单扩展。开发 pin 是本地和锁文件的稳定基线；主 CI 验证该 pin，升级矩阵持续回归所有其他承诺版本。

本插件使用标准 Cordis 服务、`ctx.subprocess` 和 Client 类型/服务契约，没有替换宿主 provider 或扩大权限的运行时行为，因此当前只设置仓库与 CI 兼容门禁，不在插件启动时拒绝未知宿主版本。若将来引入依赖不稳定上游内部结构或影响安全边界的行为，应重新评估运行时门禁。

## 相关决策

- [ADR-0003：以精确版本清单承诺 DSH 兼容性](../decisions/ADR-0003-dsh-compatibility-contract.md)

## 远程平台续作验收

Remote 的可选 seam 使用本地结构契约（`src/remote/credentials-types.ts`），生产源码/发布声明不要求旧宿主解析不存在的 credentials 包。新车道通过 optional peer/dev pin 与已发布构造器差分测试核对 key/ref 语法；旧车道不要求此 peer 拥有开发 pin，矩阵需检查真实安装树中该包缺失。主车道与完整矩阵的本次结果记录在[远程集成计划](../plans/active/remote-platform-integration.md)，不以开发 pin 的通过替代逐车道证据。

远程正文与评论通过 `src/compat/dsh-markdown.tsx` 使用宿主的 `MarkdownText`。适配层只要求所有车道共有的 `text` / `labels` 类型，并单独传递可选的 `variant: 'compact'` 展示提示：支持该参数的宿主保留紧凑排版，较早实现忽略提示、使用默认排版，不影响内容和本地化代码控件。`tests/dsh-markdown.client.spec.tsx` 在每个车道渲染实际安装的官方组件；远程页面不再内嵌 diff，相关遗留样式也不应进入产物，原有“使用宿主 DiffBlock、不打包私有 renderer”的 artifact 断言保持有效。

错误反馈与写操作结果通过 `src/compat/dsh-toast.tsx` 使用宿主的 `Toast`。`0.1.7` 起该组件解构 `tone` 与 `actions`；`0.1.5`/`0.1.6` 副本只读 `{ text, icon, anchor, holdMs, onDone }`，多余 props 被静默丢弃。适配层按组件源码是否引用 `actions` 探测：丢弃 `tone` 只是色调降级，可接受；但 `actions` 承载复制错误详情与解除写阻断（reconcile）的唯一入口，探测为不支持时改经 portal 渲染等价的浮动 `role="alert"` 横幅与真实按钮，并保持 `holdMs`（含 `Infinity` 常驻）语义。警告图标经 `src/compat/dsh-icons.tsx` 在 `IconWarningOutline16` 与 `IconWarningOutlineRegular` 间桥接。
