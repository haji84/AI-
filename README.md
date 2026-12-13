# Unified AI Creator Studio

Phase 1 application foundation for a guarded AI software-development
organization.

[スマホのChatGPTからGORIQに分類を頼む](docs/evidence/1984-classification-job/GITHUB_REQUESTS.md#スマホのchatgptから頼む)

### GORIQにコードの開発を頼む

GORIQの「新規開発」画面（`/jarvis/new-development`）で作りたいものを相談し、設計ボードにGoal・仕様・設計・技術・完了条件を記入する。例えば「一覧の絞り込みを追加して」と頼み、完了条件に「該当する項目だけが表示される」「条件を消すと全件に戻る」と1行ずつ書く。内容を確定して「開発開始」を押すと、同じ画面で受付、実行の予約、停止理由を確認できる。

実行には、その端末で利用を認めたBuilderが必要になる。変更候補が保存されたら「変更ファイルと検証記録を確認」で対象ファイルと候補に対応する検証結果を読める。

ローカルの新規関数を試す場合、端末管理者が既存のOllama専用設定で、本体と別の作業ツリー（detached HEAD）、インストール済みのモデル、作成を許可するソース1件を指定する。文字列を受け取り文字列を返す関数には、ホストの `GORIQ_LOCAL_NODE_CASES_JSON` に `goalDigest`、`baseRevision`、`sourcePath`、`testPath`、`exportName`、`cases` を固定する。`cases` は入力と期待値の組の配列。ソースは `src/` 以下の新規 `.ts` または `.mjs`、テストは `tests/` 直下の新規 `.test.mjs` を使う。

実装前に別プロセスでテストの失敗を確認し、生成後にソースとテストの両方をハッシュで照合する。「独立検証の証拠待ち」では同じ候補を保持する。正式受入には対象ファイルに応じた独立検証と署名が必要になる。

既存ファイルをまとめて直す場合は、[複数ファイルの独立検証とローカル組み込み](docs/evidence/1944-practical-delivery/README.md#tracked-integration)を使う。対象とテストを固定しておけば、署名が届いたあとに同じJobで組み込みまで進められる。

## Operating model
JARVIS/AI Company follows the goal-directed autonomous development protocol in `AGENTS.md`: Goal Controller/decomposition drives discovery, planning, capability routing, implementation, testing, verification, autonomous recovery, Goal-progress evaluation, and write-back. ChatGPT/Work, Codex, local models, code engines, and future providers are replaceable capabilities rather than fixed owners of planning or implementation. GitHub remains repository governance state and GitHub Actions provides deterministic quality evidence. Human approval remains mandatory for approval-scoped and non-bypassable actions.

## Start here
1. Read `AGENTS.md`.
2. Read `PROJECT_STATE.md`.
3. Read the assigned GitHub issue.
4. Work only inside the issue scope.
5. Continue autonomously through allowed implementation, verification, diagnosis, recovery, and write-back; stop only at a required Human Gate/Human Assistance condition or another protocol stop condition.

## Toolchain

- Node.js 24 LTS (`>=24.19.0 <25`)
- pnpm 11.19.0
- Next.js 16 App Router
- React 19
- TypeScript
- ESLint
- Node.js built-in test runner

## Local development

```text
pnpm install
pnpm dev
```

The development server is available at `http://127.0.0.1:3000`. Verify the
running application in another terminal:

```text
pnpm healthcheck
```

The health endpoint is `GET /api/health` and returns HTTP 200 with
`{ "status": "ok" }`.

## Compass MCP v1

Compass is a local persistent goal/state handoff service for Codex and future
agents. Runtime data defaults to `.compass/compass.db` and is intentionally not
tracked by git. Set `COMPASS_DB_PATH` to use another local database path.

Start the local stdio server directly:

```text
pnpm compass:mcp
```

The v1 tool surface is:

```text
get_goal
set_goal
get_state
update_state
get_next_action
set_next_action
record_verification
write_back
get_history
```

The intended work loop is:

```text
GOAL -> STATE -> RETRIEVE -> PLAN -> ACT -> VERIFY -> WRITE BACK -> NEW STATE
```

Installing the MCP server does not force an agent to follow that loop. Agent
instructions must explicitly require reading goal/state before work and writing
back verified results after work.

### Register Compass in Codex

Codex supports local STDIO MCP servers started by a command. Use absolute paths
for a user-wide registration so the server does not depend on the current shell
directory. Replace the placeholders below with local paths and do not commit
machine-specific paths.

```text
codex mcp add compass --env COMPASS_DB_PATH=<absolute-db-path> -- node <absolute-repo-path>/src/compass/server.ts
codex mcp list
codex mcp get compass
```

Restart the Codex client after adding the server. Remove the registration with:

```text
codex mcp remove compass
```

`PROJECT_STATE.md` remains the repository governance state required by
`AGENTS.md`. Compass SQLite is the source of truth only for Compass goal/state
and handoff history. Compass v1 does not silently synchronize or overwrite
`PROJECT_STATE.md`.

## Standard commands

| Purpose | Command |
| --- | --- |
| Install | `pnpm install` |
| Develop | `pnpm dev` |
| Lint | `pnpm lint` |
| Test | `pnpm test` |
| Build | `pnpm build` |
| Production start | `pnpm start` |
| Health check | `pnpm healthcheck` |
| Compass MCP | `pnpm compass:mcp` |

## Application structure

- `src/app/`: application pages and layout
- `src/app/api/`: backend Route Handlers
- `src/compass/`: local Compass persistence, tool contract, and stdio adapter
- `tests/`: Node.js tests
- `scripts/`: operational verification scripts
