# GORIQ #1944 practical-delivery evidence

The highest Goal remains full GORIQ delivery under #681/#921 and owner comment7210866259. All341 requirements and historical holds remain. These increments do not prove product completion.

`source-checks.json` and `source-logs.zip` retain the initial affected source regressions. `merged-source-checks.json`, `pr-1954-ci.zip` and `main-a34795c-ci.zip` preserve authenticated exact PR/main CI artifacts, signatures, six raw checks and cleanup audits for the Codex-authored changes in PR1954. Their CI keys/Goals are disposable CI identities, not an owner execution trust root.

`native-chatgpt-handoff.json` records an actual owner-authorized Codex → existing native ChatGPT conversation → Codex readback, followed by actual reply persistence/readback in conversation1955. The unique identifier, fresh response, native timestamps and zero manual human relay are observed. The first resident-Chrome attempt failed `CHATGPT_LOGIN_REQUIRED`; it was stopped before changing strategy. One successful native exchange does not prove an unattended GORIQ transport consumer. Private conversation/message IDs remain in the ignored local record; this repository stores their hashes and the nonsecret reply.

## Tracked integration

既存の `tracked-source-repair-v1` は、既存ソース最大8件、固定回帰テスト1件、必要な場合だけ要件対応表を扱う。端末管理者は変更前のハッシュ、修正箇所、基点、テスト、実行期限、独立署名者の公開鍵とそのハッシュをマニフェストに固定する。本文やモデルの出力から実行権限を作らない。

1. 組み込みを行う場合は、同じ基点の別の空き作業ツリーを detached HEAD で用意し、その絶対パスをホストの `integrationWorkspace` に指定してからマニフェストのハッシュを固定する。作業中のブランチ、基準版、モデル作業先、再試行先、検証者、秘密情報の保管先と分ける。指定しない既存の案件は従来の成果物のみを残す。
2. GORIQは変更前に固定テストの失敗を確認し、変更後に全ファイルを読み戻す。既定では `receiptFile` に `.request.json` を付けたファイルに、テストを含む候補、Job、変更前後のハッシュ、必須検査を保存する。別の候補で上書きしない。
3. GitHubの既存CIで調べる場合は、その依頼の全ファイルだけを基点の直後のコミットにし、検証対象と無関係な差分を含めない。認証済みの読み取り環境では `inspectGitHubVerifierEvidence({requestBytes, pins, provider})` で、下記の署名用 pins から `publicKeyPem` と `verifierId` を除いた値を使える。戻り値は原本とログの照合結果で、署名済み受領証には使えない。六つの検査に加えて画面や実機が必要な候補は、全項目を検証できる独立環境で扱う。
4. 既存の独立署名者が下記の条件を満たして発行した受領証を指定先で検出すると、既存の監視処理が再開を要求する。GORIQは署名、Goal、Job、候補、全検査の合格、停止指示と有効期限を確認し、指定の作業ツリーに全ファイルを組み込む。中断した場合は同じ版の未変更ファイルと既に一致する内容のみ再開可能。別の編集があれば保持して停止する。最後に別プロセスで候補のハッシュを再確認する。

この処理の完了範囲は隔離したローカル成果物。コミット、push、mainへのマージや配備は行わない。不採用の候補はその作業ツリーに残し、元の基点を使い続ける。運用鍵を開発担当に渡さない。公開の試験用鍵を実運用に登録しない。

### GitHub 検証結果の自動取り込み

独立署名者による一括出力を使う場合は、ホストがマニフェストを固定する前に `verifier` と各 `recoveryAttempts[]` に以下の絶対パスを指定する。既存の公開鍵固定、実行範囲、停止条件は引き続き必要。以下のパスは形式例。

| 項目 | 例 | 用途 |
|---|---|---|
| `githubRequestFile` | `/host/outgoing/job-1-attempt-1.json` | GORIQが作る依頼。独立署名側の `requestFile` へ同じバイト列を渡す。 |
| `receiptFile` | `/host/incoming/job-1-attempt-1/receipt.json` | 独立署名側の `outputDirectory` 一式が届く先。監視対象。 |

依頼は受信フォルダーの外に置く。各Job・各試行で別の未使用の受信フォルダー名を割り当てる。上の例では `incoming` まで用意し、その下の `job-1-attempt-1` は作成しない。独立署名者の出力を、承認済みの経路でフォルダー単位で一括公開する。署名者の専用領域を開発担当と共有しない。端末間の転送、権限付与、署名者の起動はこの設定では行わない。

監視が検出すると、同じJobで署名と依頼原本、検査別の6件の記録、保存したZIP・アップロードログ・出所記録のハッシュを照合する。合格時は指定済みの組み込み先で読み戻す。正式な不合格結果は既存の再試行条件に従う。不完全な結果、別候補、期限切れは採用しない。画面・端末検査を要する変更はこの6項目限定の形式では受け付けない。応答がない場合は保留を維持する。

## Existing-CI verifier adapter

`scripts/jarvis-github-verifier-receipt.mjs` reads authenticated GitHub provenance through the already installed Mac GitHub CLI. It checks the exact request, reviewed base, published candidate tree, unchanged trusted CI tools, hosted job, uploading step, artifact bytes, distinct CI instrumentation, complete six-check logs, signature, expiry and cleanup before issuing a **new** actual-Goal receipt through an independently held signer. Real failed checks remain FAIL; incomplete execution grants no receipt. It creates no Goal, attempt budget, credential, workflow, daemon or permission.

The trusted lead calls `runGuardedGitHubOperator(configPath, assertCurrent, expectedConfigSha256)` in the isolated Mac process. The Mac-only check and `GORIQ_VERIFIER_OPERATOR_ISOLATED=1` remain necessary. The old standalone `--execute-operator` invocation now refuses to open the key because it has no live approval or budget reader. Never use a hard-coded approval callback. A current guard must return a promise resolving to `undefined` only after successful checks and throw on a denial, missing observation or uncertainty.

The config has exactly `outputDirectory`, `pins`, `privateKeyFile`, `requestFile`, `workspaces`; the exact pin schema is enforced by `validatePins` in the script. Keep the request, immutable output bundle and independently held private key outside all Builder/candidate/verifier checkouts. The output parent must already exist with the operator's private ownership. The original raw CI evidence and distinct CI identity remain preserved with the new receipt's provenance.

The existing lead must enforce **current canonical Goal/Job/candidate, stop/pause, approval, expiry and consumed budgets before invoking the operator and again before publishing or consuming its receipt**. Static pins or a valid evidence signature never resume stopped work or grant execution/release authority. The existing Resident admission/authority guards remain authoritative; this adapter does not replace them. Activation is incomplete until that real caller integration is evidenced.

The normal protected PR CI is reusable only when its authenticated synthetic merge maps to exactly the request base and candidate and has the same candidate tree. Otherwise the adapter refuses that mapping. Existing explicit-dispatch evidence remains supported; the adapter does not dispatch or silently rerun workflows.

## Device exchange

既存の [Taildrop](https://tailscale.com/docs/features/taildrop) が有効な同一所有者の端末に限る。端末登録、共有設定やACLの変更、課金サービスの起動は行わない。送信元と宛先の固定値は既存クライアントのノードIDをそれぞれSHA-256化した値。端末名やIPアドレスで相手を選ばない。Macの受信フォルダーと独立署名者の専用領域は分ける。受信フォルダーの全ファイルを列挙しない。

1. 両端の信頼済みホストで同じ実行中のGoal・Job・候補と消費済み予算を読めることを確認する。Macは開発担当から分離された署名者と共有正本へのアクセスが必須。旧承認の再利用、開発担当による自己署名、秘密鍵・認証情報の転送は禁止。未承認のデータは送らない。
2. 承認対象は `goalId`、`jobId`、`changeSetId`、1始まりの `attempt`、`taskScopeId`、`expiresAt`、`requestSha256`、対象マニフェストの `executionContractDigest`、`verifierId`、`publicKeySha256`、`builderDevice`、`operatorDevice`。Macでは独立管理する設定ファイルの `configSha256` も固定する。値の出所は承認されたホストに限定する。受信データから実行範囲を作らない。
3. `scripts/jarvis-verifier-device-exchange.mjs` の `exchangeWaitingRepair` に、既存Brokerの共有実行経路が保存した署名待ちのJobを渡す。既存の `bindBrokerResidentAuthority` に渡す信頼済みの依存関係は以下の形になる。例中の `lead` は正本と承認済み実行環境を持つ呼び出し側であり、ここで新規作成しない。

```js
bindBrokerResidentAuthority({
  authority, runtimeFor,
  async exchangeVerification({ authority, goalId, jobId, attempt }) {
    const approvedScope = await lead.readApprovedAttempt(goalId, jobId, attempt)
    return exchangeWaitingRepair({
      authority, goalId, approvedScope, env, inbox, signal,
      assertApproved: context => lead.assertCurrentApprovalAndBudget(context)
    })
  }
})
```

4. Macの独立ホストは同じ試行の `exchangeOnOperator({ authority, scope, configPath, inbox, requestFile, outputDirectory, workspaces, assertApproved, signal })` を呼ぶ。設定と依頼のハッシュ、現行権限、GitHubの原本、検査結果を照合してから署名する。検査後のCI証拠の有効期間は短い。承認済みの鍵と両端の準備を先に済ませる。署名前、公開前、返送前に再確認する。
5. ZBookは返送された10点の固定形式のデータを検査し、一括公開する。配信完了は再検査を要求するだけで、採否は従来の検証処理が決める。1試行につき同じ完了通知から再開するのは1回まで。予算は同じ実行枠から差し引く。重複送信を防ぐため、送信前に依頼の隣へ `.taildrop`、送信成功時だけ `.taildrop.sent` を保存する。応答が不明な時は受信端末と照合するまで再送しない。待機時は個別ファイルだけを確認し、期限・中断指示で停止する。

この構成例は有効化の証拠にならない。設定を外すと従来のファイル監視経路を使用する。停止するときは既存の権限を停止し、依頼、署名、試行、転送記録を保存する。

## Dedicated Mac enrollment

今回の限定承認は [#1984 の着手記録](https://github.com/haji84/AI-/issues/1984#issuecomment-7674457345) で追跡する。実証は1 Job、最大2候補、開始から2時間以内、専用鍵1組、追加API料金0円、配備なし。過去の承認の再利用、作業の再開や端末変更による期限の延長は行わない。公開記録や環境変数には権限を与える効力がない。

1. 独立管理者が [Macの標準ユーザー](https://support.apple.com/guide/mac-help/add-a-user-or-group-mchl3e281fc9/mac) と、開発用Builder・ランナーの実効UIDを確認する。署名者用のログイン環境には開発者から書き換えられない審査済みのコード、Node、GitHub CLI、既存の読み取り認証、既存の端末間転送が必要。共有ランナーや開発者のアカウントに鍵を置かない。Macの署名者として以下の読み取り検査を行える。3つの数値はホスト側で独立に確認したUIDとする。

```sh
node scripts/jarvis-verifier-enrollment.mjs --check-only "$operatorUid" "$builderUid" "$runnerUid"
```

2. 既存の信頼済みホストから同モジュールを呼ぶ。共通引数は `{ stores, authorityPath, workspaces, grant, assertApproved, signal }`。認証済みCoordinatorの `GitHubFencedCheckpointStores` に既存のGoalと変更履歴が取り込まれ、両端で同じ停止指示・試行履歴・予算を読めること。認証済みの初期取り込みが無い場合はここで止める。この処理は共有ブランチ、認証鍵、権限を新設しない。
3. `grant` は既存の承認記録のURLを示す `approval`、`taskScopeId`（`issue:1984`）、`goalId`、`goalDigest`、`runId`、`notBefore`、`expiresAt`、`verifierId`、`operatorUid`、`builderUid`、`runnerUid`、両端の `operatorDevice` と `builderDevice`、制限値 `maxJobs=1, maxCandidates=2, keyPairs=1, additionalApiYen=0, deploy=false` を含む。時刻はミリ秒付きUTC。ホストは `assertApproved({ scope, operation, publicKeySha256 })` で現行の承認原本、UID・端末・実行環境、残予算、対象操作、登録時の指紋の一致を再確認する。不明な場合は例外で拒否し、確認成功時のみ非同期で `undefined` を返す。
4. 実Job開始前にMacで `enrollMacVerifier` を1回実行。専用ホーム内の `.goriq-signer-<承認URLのSHA-256>/operator.pem` にのみ秘密鍵を作成する。既存スロットや中断跡があれば再作成しない。公開鍵だけを送る。送信が不明なら受信側と照合し、記録を削除せず保留する。
5. Macから独立した認証経路で受け取った公開鍵指紋をZBookで確認し、共通引数に `inbox`、`publicKeyFile`、`approvedPublicKeySha256` を加えて `registerVerifierPin` を呼ぶ。受信ファイル名や同梱情報から指紋を決めない。返された2項目を既存マニフェストの `verifier` に設定し、上記の端末間転送と署名処理に同じ承認範囲を適用する。受信フォルダーに鍵の登録先、依頼の原本、出力先を置かない。

CLIの事前検査は鍵の作成・署名を行わない。鍵を登録しただけではJobを開始・承認できない。権限停止時は既存の実行制御で停止し、登録と転送の証跡を保持する。

## Historical activation boundary (expired)

The new Mac signer/public pin and optional isolated test authentication remain **HUMAN_APPROVAL_PENDING**. No genuine signer was provisioned or read, no new credential or service was activated, and no GORIQ model candidate has been produced in this phase. The requested limited scope expires2026-11-28T14:59:59Z, at most2 Jobs and2 candidates per Job, preserving existing spent budgets and all older stops.

The frozen real next defect is the runtime verifier's HTTP307 candidate-body disclosure to a different origin, reproduced using only isolated loopback servers and a noncredential fixture string. Its source is intentionally not Codex-patched, so GORIQ can perform an actual useful repair once the genuine scoped execution route is ready. A bounded repair is not evidence that every product requirement is satisfied.

Rollback is the complete source increment through Git, including any affected traceability entries. Preserve source/model attempts, original raw evidence, audit files and signed receipts. No production setting, account, service, ACL or schema migration is part of this source change.
