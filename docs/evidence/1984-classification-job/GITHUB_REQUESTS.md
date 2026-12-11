# GitHubからの分類依頼

## スマホのChatGPTから頼む

いつものChatGPTの会話で、公開してよい対象名と測定値だけを送る。

> GORIQで分類して。Mugiは12件中12件、Kiriは9件中7件合格。外部APIはどちらも使っていない。

結果は依頼した会話で読める。受付IDを指定しなければ、GORIQが作成済みのIssue番号から決める。「さっきの結果は？」と聞かれたら、ChatGPTは元のIssueと実行結果を読み直す。

新しい会話では、このページを一度渡して「この手順でGORIQの分類を受け付けて」と頼む。

## Issueに投稿する

ChatGPTは所有者haji84として `haji84/AI-` に新しいIssueを1件作る。タイトルは
`[GORIQ CLASSIFY] ` で始め、本文には下の形式のJSONだけを書く（コードフェンスや説明文は不要）。
既存workflowの `issues: opened/reopened` から既存ZBookへ渡し、同じ分類Jobを実行する。
Issue作成者とイベント実行者の両方が所有者であることを確認し、PRを拒否する。
通常Issue・編集イベント・Issueコメントは分類を起動しない。

```json
{"runs":[{"engine":"measured-check","passed":7,"total":7,"externalApiCalls":0}]}
```

本文に `requestId` がなければ受付IDは `issue.<Issue番号>` になる。従来の明示IDも使える。対象の半角識別子は原文を保ち、測定値が足りない場合は投稿前にその項目だけ確認する。

チャットは作成したIssue番号を控え、[読戻し手順](https://github.com/haji84/AI-/issues/1984#issuecomment-7607882962)に沿って、そのIssueのJobが完了するまで待つ。成果物のIssue番号・元本文・受付IDを照合し、実際の合格・不合格を同じ会話に返す。送信結果が不明な場合は本人の直近のIssueと本文を照合する。対応する依頼が特定できるまで再投稿は保留する。

受理後の状態・分類結果・依頼元Issue番号・本文hashはActions summaryと成果物へ保存する。
同じデータ・同じソース版でIssueを閉じて再度開くと、完了済みJobを再利用し追加処理0。
不正な依頼は失敗として表示し、AIや有料経路へ切り替えない。
新しい測定依頼は新しいIssueで受け付ける。結果をもう一度見るときは元の実行を開く。

## 既存のworkflow_dispatch API

PR #1985の既存workflow `gai-code-builder-zbook.yml` を `workflow_dispatch` APIで実行する。
`ref` は `codex/1984-classification-job`、`inputs.mode` は `classification-request`、
`inputs.request_json` は次の形式のJSON文字列。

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
