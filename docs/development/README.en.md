[中文](README.md) | English

# development/ — Engineering practice

Holds **how this package is developed, tested, built, and released**: environment, workflow, testing conventions, build chain, and release process.

- Keep: toolchain versions, common commands, testing and fixture conventions, CI/CD notes, release process.
- Exclude: runtime behavior and configuration (→ root `README.md`), architecture design (→ [`../architecture/`](../architecture/README.md)), execution status of the release effort (→ [`../plans/active/`](../plans/active/README.md)).

## Quick entry

Toolchain: Node.js `^24.22.3 || >=26.13.1`, pnpm 11 (pinned via `packageManager`).

The `prepare` script is `pnpm run build` (tsc declarations plus both bundle faces): a git install of this package runs it on the installing machine. Inside a checkout, run `pnpm build` explicitly.

| Purpose | Command |
| --- | --- |
| Install (strict lockfile) | `pnpm install --frozen-lockfile` |
| Unit and Client specifications | `pnpm test` |
| Isolated browser E2E | `pnpm test:e2e` ([instructions](browser-e2e.en.md)) |
| Build-artifact bundle/manifest assertions | `pnpm test:artifact` |
| Build (types + bundle) | `pnpm build` |
| DSH compatibility contract check | `pnpm compat:check` |
| Documentation machine check | `pnpm docs:check` |
| Set the version | `pnpm version:set <version>` (also accepts bump keywords such as `major`/`minor`/`patch`) |
| Bump the version | `pnpm version:major` / `pnpm version:minor` / `pnpm version:patch` |

CI runs in `.github/workflows/ci.yml` (tests on PRs and main pushes; tag pushes do not trigger CI); the release pipeline is below, and its execution status lives in the [npm-first-release plan](../plans/completed/npm-first-release.md). Contributor setup, the gate list, and the documentation duty are in [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

DSH release pins are governed by the [compatibility contract](../reference/dsh-compatibility.md). Run `pnpm compat:check` after installing dependencies. Main CI validates the development pin with a frozen lockfile and requires every transitive DSH package in that lockfile to be the same version. When that pin is younger than 24 hours, **replace** `pnpm-workspace.yaml` `minimumReleaseAgeExclude` with its exact packages (pnpm 11.7 honors only the first version per package name). `.github/workflows/upgrade.yml` covers the other supported releases and is the only job that disables pnpm's 24-hour release cooldown. Manually dispatch it with an exact prerelease to evaluate a candidate without changing the support list.

## Release process

The version only changes through `pnpm version:*`: those scripts pass `--no-git-tag-version --no-git-checks`, so they **never** commit or tag on their own.

```sh
# 1. Move CHANGELOG.md's Unreleased entries under the new version, sync CHANGELOG.zh.md,
#    and re-record both hashes in CHANGELOG.i18n.yaml
pnpm version:patch   # or version:set <version> / version:major / version:minor
git add package.json CHANGELOG.md CHANGELOG.zh.md CHANGELOG.i18n.yaml \
  README.md README.zh.md README.i18n.yaml
git commit -m "chore(release): <version>"
git tag v<version>
git push origin HEAD --follow-tags
```

The release commit is also what moves the [`CHANGELOG.md`](../../CHANGELOG.md) entries out of `[Unreleased]` and points the `[Unreleased]` compare link at the new tag; when a version number appears in the [`README.md`](../../README.md) installation section, the same commit moves it and re-records `README.i18n.yaml`.

The tag must be `v` + the `package.json` version; otherwise Release fails before waiting for CI. `.github/workflows/release.yml` is triggered by a `v*` tag push but does not repeat the tests: it queries `ci.yml` runs with `event=push` on `main` for the tag's exact commit SHA, waits for, and reuses a successful result. PR runs, other-branch runs, and failed main runs cannot authorize a release. It stops when no qualifying successful run exists and times out after 30 minutes. Once CI succeeds:

1. `pnpm install --frozen-lockfile` restores the build environment;
2. `pnpm pack --pack-destination dist` produces the single tarball;
3. `npm publish <tarball> --access public --provenance` publishes to npm;
4. `gh release create --verify-tag --generate-notes` attaches that same tarball to the GitHub Release.

The tag itself therefore triggers no CI and only reuses the commit's existing main CI. If main CI fails, fix it and rerun CI before rerunning the Release workflow; do not move the tag.

### npm auth: token for the first release, then OIDC

npm can only bind a Trusted Publisher once the package exists, so the first release uses a token and later ones use OIDC. A single workflow step picks one of the two automatically, based on whether the secret exists — no workflow change is needed to switch:

| Phase | Auth | Prerequisite |
| --- | --- | --- |
| First release | Repository secret `NPM_TOKEN` (Automation token with publish access) written into a temporary npmrc under `$RUNNER_TEMP` | The package does not exist on npm yet, so no Trusted Publisher can be bound |
| Afterwards | OIDC trusted publishing (`id-token: write`, no long-lived credential) | A Trusted Publisher bound to this package on npmjs.com (repository `cherrchen/dsh-plugin-git` + workflow filename `release.yml`), then delete `NPM_TOKEN` |

- The workflow installs npm `>=11.5.1` explicitly: confirm that the npm 11 bundled with Node 24.x meets the trusted-publishing floor;
- Both modes pass `--provenance` (public repository + `id-token: write`), so published artifacts carry a verifiable source;
- The run log marks the mode actually used with `::notice title=npm auth::`;
- After a failure, re-run the workflow for that tag from the Actions UI; npm rejects republishing an existing version (E403), so shipped versions only move forward through a new version number.

Testing conventions: machine-readable Git output and temporary repositories; client specs use jsdom + `@testing-library/react`; the Graph layout fixtures and invariants are described in [`../reference/git-graph-layout.md`](../reference/git-graph-layout.md#测试与-invariants).
