中文 | [English](README.en.md)

# development/ —— 工程实践

收录**如何开发、测试、构建与发布本包**：环境、工作流、测试约定、构建链路与发布流程。

- 收：工具链版本、常用命令、测试与 fixture 约定、CI/CD 说明、发布流程。
- 不收：包的运行时行为与配置（→ 根 `README.md`）、架构设计（→ [`../architecture/`](../architecture/README.md)）、发布计划的执行状态（→ [`../plans/active/`](../plans/active/README.md)）。

## 快速入口

工具链：Node.js `^24.22.3 || >=26.13.1`，pnpm 11（`packageManager` 钉定）。

`prepare` 脚本即 `pnpm run build`（`tsc` 声明 + 两个 bundle 面）：git 方式安装本包时由 pnpm 在安装方现场执行它；本仓库 checkout 内请显式运行 `pnpm build`。

| 目的 | 命令 |
| --- | --- |
| 安装（锁文件严格模式） | `pnpm install --frozen-lockfile` |
| 单元与客户端规格 | `pnpm test` |
| 隔离浏览器 E2E | `pnpm test:e2e`（见[运行说明](browser-e2e.md)） |
| 构建产物 bundle/manifest 断言 | `pnpm test:artifact` |
| 构建（类型 + bundle） | `pnpm build` |
| DSH 版本契约检查 | `pnpm compat:check` |
| 文档机器校验 | `pnpm docs:check` |
| 设置版本号 | `pnpm version:set <version>`（也接受 `major`/`minor`/`patch` 等 bump 关键字） |
| 提升版本号 | `pnpm version:major` / `pnpm version:minor` / `pnpm version:patch` |

CI 在 `.github/workflows/ci.yml`（PR 与 main push 跑测试；tag push 不触发 CI），发布流水线见下节，执行状态见 [npm-first-release 计划](../plans/completed/npm-first-release.md)。贡献者的环境搭建、门禁清单与文档义务见 [`CONTRIBUTING.md`](../../CONTRIBUTING.md)。

DSH 版本 pin 由[兼容契约](../reference/dsh-compatibility.md)管理。安装依赖后运行 `pnpm compat:check`；主 CI 用冻结锁文件验证开发 pin，并要求锁文件里的传递 DSH 包也是这个版本。开发 pin 发布未满 24 小时时，用该 pin 的精确包**替换** `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`（pnpm 11.7 对同名包只认第一条版本）。`.github/workflows/upgrade.yml` 回归其余已支持版本，只在该 job 关闭 pnpm 的 24 小时发布冷却。手动 dispatch 可传入精确 prerelease 版本评估候选，该流程不会更改支持清单。

## 发布流程

版本号只经 `pnpm version:*` 改动：这些脚本带 `--no-git-tag-version --no-git-checks`，**不**自动提交、也不打 tag。

```sh
# 1. 把 CHANGELOG.md 的 Unreleased 条目移到新版本号之下，同步 CHANGELOG.zh.md，
#    并在 CHANGELOG.i18n.yaml 中重新登记双方 sha
pnpm version:patch   # 或 version:set <version> / version:major / version:minor
git add package.json CHANGELOG.md CHANGELOG.zh.md CHANGELOG.i18n.yaml \
  README.md README.zh.md README.i18n.yaml
git commit -m "chore(release): <version>"
git tag v<version>
git push origin HEAD --follow-tags
```

发布提交同时负责把 [`CHANGELOG.md`](../../CHANGELOG.md) 的 `[Unreleased]` 条目落到新版本号之下，并把 `[Unreleased]` 的比较链接指向该 tag；当 [`README.md`](../../README.md) 安装一节中出现版本号时，同一个提交负责同步它并重新登记 `README.i18n.yaml`。

tag 必须是 `v` + `package.json` 的版本，否则 Release 在等待 CI 前就会失败。`.github/workflows/release.yml` 由 `v*` tag 推送触发，但不重复执行测试：它按 tag 的精确 commit SHA 查询该提交在 `main` 分支上 `event=push` 的 `ci.yml` 运行，等待并复用成功结果；PR CI、其他分支运行或失败的 main CI 都不能作为发版依据。没有符合条件的成功结果时终止，超时为 30 分钟。确认 CI 成功后：

1. `pnpm install --frozen-lockfile` 恢复构建环境；
2. `pnpm pack --pack-destination dist` 产出唯一 tarball；
3. `npm publish <tarball> --access public --provenance` 发布到 npm；
4. `gh release create --verify-tag --generate-notes`，GitHub Release 附同一个 tarball。

因此 tag 本身不触发 CI，只复用该提交已有的 main CI。若 main CI 失败，先修复并重跑 CI，再重新运行 Release 工作流；不要重新打 tag。

### npm 认证：token 首发 → OIDC 常态

npm 的 Trusted Publisher 只能在包已存在后绑定，因此首发用 token、后续走 OIDC。工作流同一步骤按 secret 是否存在自动二选一，无需改工作流：

| 阶段 | 认证 | 前置 |
| --- | --- | --- |
| 首发 | 仓库 secret `NPM_TOKEN`（Automation token，publish 权限）写入 `$RUNNER_TEMP` 下的临时 npmrc | 包在 npm 上尚不存在，无法绑定 Trusted Publisher |
| 之后 | OIDC trusted publishing（`id-token: write`，无长期凭据） | 在 npmjs.com 为该包绑定 Trusted Publisher（仓库 `cherrchen/dsh-plugin-git` + workflow 文件名 `release.yml`），随后删除 `NPM_TOKEN` |

- 工作流显式安装 npm `>=11.5.1`：Node 24.x 自带的 npm 11 需确认满足 trusted publishing 的版本下限；
- 两种模式都带 `--provenance`（公开仓库 + `id-token: write`），发布记录可校验来源；
- 运行日志中的 `::notice title=npm auth::` 标注本次实际使用的模式；
- 失败重跑：在 Actions 里重新运行该 tag 的工作流；npm 同版本不可重复发布（E403），已发版本只能靠新版本号推进。

测试约定：使用机器可读 Git 输出与临时仓库；客户端规格用 jsdom + `@testing-library/react`；Graph 布局的 fixtures 与不变量见 [`../reference/git-graph-layout.md`](../reference/git-graph-layout.md#测试与-invariants)。
