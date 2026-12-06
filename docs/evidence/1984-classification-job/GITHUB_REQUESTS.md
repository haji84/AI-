# GitHubからの分類依頼

PR #1985の既存workflow `gai-code-builder-zbook.yml` を `workflow_dispatch` APIで実行する。
`ref` は `codex/1984-classification-job`、`inputs.mode` は `classification-request`、
`inputs.request_json` は次の形式のJSON文字列。main反映とIssue投稿だけの自動起動は未実施。

```json
{"requestId":"my-quality-request-01","runs":[{"engine":"measured-check","passed":7,"total":7,"externalApiCalls":0}]}
```

所有者haji84による当該リポジトリ・ブランチの依頼のみを受け付ける。
依頼IDは小文字英数字から始まる64文字以内の英数字・`_`・`-`。
入力は64KiB以内、1000記録以内。各記録は上の4項目だけで、件数は非負の整数表記、
totalは正数、passedはtotal以下。費用欠測、重複名、重複JSONキー、不明な項目を拒否する。
externalApiCallsは入力された過去の測定値であり、有料APIを実行する指示にはならない。

既存の配備済み共有CLI・テストをcommit/hash固定で使用し、既存資源制御を通してJob化する。
結果はGitHub Actionsの実行サマリーと`goriq-classification-job`成果物へ自動保存する。
同一バージョンで同じ依頼ID・データを再送すると追加起動0。
同一IDのデータ変更、基準リビジョン変更、成果物改変は拒否し、元Jobを上書きしない。
再試行/別依頼の判断には既存の失敗記録と予算を保持する。

`classification` は従来の固定入力モードとして残る。そのモードにrequest_jsonを渡した場合は、
入力を黙って無視せず拒否する。サービス導入モードは分類依頼では実行しない。
新規認証・権限・モデル推論は不要。製品全体の署名付き受入と本番反映は別の条件に従う。
