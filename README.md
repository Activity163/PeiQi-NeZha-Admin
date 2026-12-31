# Nezha Admin Frontend（PeiQi-NeZha 精简定制版）

本仓库基于官方 [`nezhahq/admin-frontend`](https://github.com/nezhahq/admin-frontend) `v2.10.0`（上游基线 `fbd63f3`）定制，面向 `Activity163/PeiQi-NeZha-Panel` 的单管理员精简面板。上游历史完整保留，定制改动叠加在其上。

## 精简范围

保留：登录、仪表盘/服务器、服务监控、终端与文件管理（由服务器入口进入）、计划任务、告警规则、通知、通知组、服务器分组、个人资料，以及系统设置下的 `settings`、`database`、`online-user`、`waf` 四个子页。

移除：成员管理（`/dashboard/settings/user`）、API Token、MCP OAuth 授权与管理、DDNS、NAT、服务器转移、备份、动态前端管理，以及 OAuth2 第三方登录/绑定入口。对应的死路由页面、死 API 模块、孤儿组件与测试已一并清理；设置页不再提供主题管理、成员 NAT 域名名单、自定义 DNS 与 MCP 开关，数据库确认框不再跳转已删除的备份页。

一键安装命令只面向 `linux/amd64`：云端 Release 仅提供 `linux/amd64` 预编译包，因此界面只生成 Linux x86_64 安装命令，并保留 `NZ_DISABLE_AUTO_UPDATE=true`、`NZ_DISABLE_NAT=true` 等环境变量，不再提供 macOS/Windows 选项。

## 本地开发与验证

要求 Node.js 24、pnpm `12.29.0`（与 CI 一致，依赖锁文件为仓库根目录的 `pnpm-lock.yaml`，`lockfileVersion: '9.0'`）。

```bash
pnpm install --frozen-lockfile
pnpm run lint     # oxlint
pnpm run build    # tsc -b && vite build，产物在 dist/
pnpm test         # vitest run，单元/组件测试位于 src/test/
```

## CI 与产物同步

本仓库只保留一个最小 CI：`.github/workflows/ci.yml`。它在 `ubuntu-latest` 上以只读 `contents: read` 权限运行，使用 `actions/checkout@v4`（`persist-credentials: false`）、`pnpm/action-setup@v4`（pnpm `12.29.0`）、`actions/setup-node@v4`（Node `24`，`cache: pnpm`），依次执行 `pnpm install --frozen-lockfile`、`pnpm run lint`、`pnpm run build`、`pnpm test`。上游面向官方发布的 release、CodeQL/E2E、自动格式化提交和官方 Frontend CI workflow 均已移除；本仓库 CI 不发布 Release、不上传产物、不推送任何远程仓库。

`pnpm run build` 生成的 `dist/` 是纯静态管理前端资源（`index.html` 与 `assets/`）。发布时由主控在本地把 `dist/` 内容同步到 `Activity163/PeiQi-NeZha-Panel` 内嵌的管理前端静态资源目录并随 Panel 构建，不需要把 `dist/` 或 `node_modules/` 提交进本仓库。

---

以下为上游原有说明。

# Nezha Admin Frontend

## Bootstrap

```bash
npx swagger-typescript-api -p http://localhost:8008/swagger/doc.json -o ./src/types -n api.ts --no-client --union-enums
```

## End-to-end tests

Playwright suite lives in `tests/e2e/` and runs in CI via
`.github/workflows/e2e.yml`. The workflow checks out the backend
(`nezhahq/nezha` master), starts it on `127.0.0.1:8008`, then runs
`npm run e2e` here.

> 精简版说明：上游的 `e2e.yml` workflow 已在本仓库移除，以下内容仅作为上游遗留的本地参考；`tests/e2e/` 仍保留，但本仓库 CI 不运行 Playwright，其中直接依赖已删除路由的用例（如 API Token、成员 NAT 域名）已清理。

### Run locally

First install browsers once:

```bash
npm run e2e:install
```

Then start the backend separately. The shape the CI workflow uses is:

```bash
# in a checkout of nezhahq/nezha
mkdir -p cmd/dashboard/admin-dist cmd/dashboard/user-dist
printf '<!doctype html><title>admin e2e</title>\n' > cmd/dashboard/admin-dist/index.html
printf '<!doctype html><title>user e2e</title>\n' > cmd/dashboard/user-dist/index.html
go install github.com/swaggo/swag/cmd/swag@latest
"$(go env GOPATH)/bin/swag" init --pd -d cmd/dashboard -g main.go -o cmd/dashboard/docs
go build -o /tmp/nezha-dashboard ./cmd/dashboard

NZ_LISTENHOST=127.0.0.1 NZ_LISTENPORT=8008 \
  NZ_JWTSECRETKEY=e2e-jwt-secret-key-min-32-chars-long-ok \
  NZ_AGENTSECRETKEY=e2e-agent-secret-32-bytes-long-ok \
  NZ_SITENAME=nezha-e2e GIN_MODE=release \
  /tmp/nezha-dashboard -c data/config.yaml -db data/sqlite.db
```

Then back in this repo:

```bash
npm run e2e            # Vite dev server starts automatically
npm run e2e -- --ui    # interactive runner for debugging
```

### Reusing a running stack

If you already have Vite (`npm run dev`) and the backend up:

```bash
E2E_SKIP_WEBSERVER=1 E2E_BASE_URL=http://localhost:5173 npm run e2e
```

Override credentials for a non-default admin account with `E2E_ADMIN_USER`
and `E2E_ADMIN_PASS`.

### Triaging a CI failure

The workflow uploads two artifacts on failure:

- `playwright-report` — HTML report; open `index.html` locally.
- `dashboard-log` — full backend stdout/stderr for the test run.