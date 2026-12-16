# Roadmap

## GORIQ · #681 / #921 · GORIQ-ZBOOK-20261216-MEM-v1.1

所有者承認済みの開発順。既存 P0–P10 の証拠条件と下記の履歴を維持する。
[正本](docs/JARVIS_PRODUCT_SPEC.md) の OWN-002〜043 と [実技表](docs/evidence/681-mem-v11/README.md) を照合する。
実技合格で要件の未検証部分を埋めない。効果が見られない改善は撤回し、旧版と同条件で再評価する。

- 1 保全・記憶・承認（G-01/02、M-01/02、P-02〜04、D-05〜07）。案件と所有者を分離し、訂正後の日本語検索、競合、削除、再起動と復元を実証。 前提は正本の保全と承認範囲の確認。
- 2 所有者の分身、専門家、対等な相棒、第二の脳として、本人の意図と独立判断を区別。承認済み目的の下位目標を提案し、検証・復旧まで実行（P-01〜06、A-01〜03）。 前提は第1段階の訂正と権限境界。
- 3 PCとスマホで正しい案件の「昨日の続き」を一度だけ完遂。T01–03・12–14は訂正の根拠と成果を端末間で確認し、無断実行ゼロ（D-01〜07）。 前提は案件の識別と端末ごとの実行権。
- 4 T04–11で仕事の実成果、独立検証、複数AIの個別履歴・反論・教育・異動・継承・所有者参加と移譲審査を確認（S-01〜06）。 前提は独立評価と仕事ごとの受入条件。
- 5 不足発見→調査→隔離実験→独立な未知課題比較→保存・共有または復元。学習方法も評価し、街の描画は業務より低優先（R-01〜04、V-01/02）。 前提は未学習の評価課題と復元できる基準版。
- 6 T15の24時間から段階延長し、無指示運転1年は実際の経過、停止、復旧、介入、費用で判定。監督必須時間と任意参加を区別。 前提は第1〜3段階の停止・復旧・実機証拠。
- 7 収益・投資回収・不振時の条件を私用設定に従い検証し、調査・制作・購買体験・納品・保守・撤退まで準備。早期の独立試作可（B-01〜04、C-01〜04、U-01/02）。 前提は私用情報の隔離。比較計算は並行し、配布は実利用者試験後。
- 8 独自モデルと学習方法を比較研究し、外部AI停止時の品質を実測。所有者専用情報を隔離して商品化。購入者試験と権利審査、販売承認を分離。 前提は第5段階の比較試験と第7段階の権利確認。

## Phase 0 - AI Company foundation
Repository governance, agents, issue/PR contracts, CI, kill switch, scheduled-task prompts, human gates, and a dry-run issue.

## Phase 1 - Creator Studio foundation
Application shell, project model, storage abstraction, job model, provider interfaces.

## Phase 2 - Image generation
## Phase 3 - Image editing
## Phase 4 - Sketch to image
## Phase 5 - Video generation
## Phase 6 - Video editing
## Phase 7 - Voice and subtitles
## Phase 8 - AI automatic editing
## Phase 9 - Provider/model management
## Phase 10 - Mobile optimization
## Phase 11 - PC/mobile synchronization
## Phase 12 - Integration testing
## Phase 13 - Release

No phase advances until its acceptance criteria and required human gates are satisfied.

---

# General Autonomous AI implementation roadmap

This roadmap is the current implementation order for the one-front-door General Autonomous AI. Detailed architecture remains evolvable; the contracts below are intended to preserve extensibility rather than freeze implementation choices prematurely.

## Cross-cutting requirements from the first phase

- **Verifier / Eval:** every implementation phase must run through unit/integration checks and the strongest available real-device E2E. Completion requires evidence, not executor self-report.
- **Security:** task-scoped delegated authority, credential isolation, Human Gates for irreversible/privileged work, prompt-injection defenses, auditability, anomaly detection, and circuit breakers remain in force.
- **Observability:** execution traces, structured failure reasons, task history, evidence, worker/runtime identity, and relevant resource/connectivity state are recorded.
- **Rollback:** material changes remain reversible and self-improvement candidates must preserve a known-good path.
- **Offline-First:** network availability is an optional capability enhancer, not a survival condition. Offline-capable work continues locally; online-required work waits and resumes after recovery.

## Initial real-device strategy

Initial devices:
1. **ZBook:** Windows/GPU/local-model/PC and filesystem work; resident/long-running execution.
2. **MacBook:** macOS/local-model/development/reproduction; resident/long-running execution.
3. **iPhone:** OS-managed mobile worker for sensors, GPS, camera, local state/inference/cache, foreground and supported background/deferred execution. It is not modeled as an unrestricted resident daemon.

Android is intentionally **not** part of the initial active-device set. A later phase must prove that Android can join by adding an adapter/capability manifest and passing the same contract/offline/recovery/device-E2E tests without changing Goal Loop core.

## Implementation order

### GAI Phase 0 - Common Architecture / Worker Contract
Define device-neutral Goal/Task/Worker/Capability/Execution/Result/Evidence/Checkpoint/Verification/Memory/Sync boundaries. Planner asks for capabilities; routing selects concrete workers.

### GAI Phase 1 - Advanced Verifier / Eval Foundation
Build structured Goal/DoD, planner, router, worker-contract, capability, device-E2E, offline, recovery, sync, security, and regression evaluation primitives. Expand them continuously rather than postponing verification to a late phase.

### GAI Phase 2 - Common Worker Runtime
Unify identity, capability registration, task reception/execution, local state, checkpoint hooks, health, result reporting, security context, and verifier hooks behind one runtime contract.

### GAI Phase 3 - Initial ZBook / MacBook / iPhone Workers
Promote existing ZBook/MacBook worker assets into the common runtime and implement the iPhone adapter according to iOS-managed execution constraints.

### GAI Phase 4 - Goal Loop to Worker Integration
Connect Goal/DoD -> Planner -> Capability requirement -> Router -> Worker -> Evidence -> Verifier without hard-coded device selection in the Goal Loop.

### GAI Phase 5 - Durable Task Runtime
Add persistent queue/state, dependency tracking, leases/idempotency, checkpoint/resume, retry/timeout, cancellation, crash recovery, and orphan-task recovery.

### GAI Phase 6 - Offline-First Runtime
Add connectivity state, local source of truth, persistent offline queue, local context/cache/model capability handling, and WAITING_FOR_CONNECTIVITY semantics while local-capable work continues.

### GAI Phase 7 - Sync / Conflict Resolution
Synchronize Goal/Task/Result/Memory/Skill/Evidence/log state after recovery. Critical task state must not rely on naive last-write-wins when causal/ownership/verifier evidence is available.

### GAI Phase 8 - Self-Healing / Recovery
Classify failures, repair or choose alternatives, retry within policy, re-verify, and escalate only genuine blockers/Human Gates.

### GAI Phase 9 - Planner Enhancement
Plan from Goal, DoD, Current State, Gap, constraints, capabilities, connectivity, resources, risk, and evidence. Replan work around temporary offline/resource limits.

### GAI Phase 10 - World / Resource Model
Track real worker availability, platform, resources, connectivity, power, installed capabilities, workload, execution constraints, and relevant environment state.

### GAI Phase 11 - Memory Integration
Integrate working, episodic, semantic, and procedural memory with local/shared persistence and offline synchronization.

### GAI Phase 12 - Skill System
Convert repeatedly verified execution patterns into reusable skills with explicit capability/platform/network/tool requirements and regression evaluation.

### GAI Phase 13 - PC / iPhone / Browser Capability Integration
Expose device control, browser, filesystem, Office/development and mobile capabilities through the same execution spine and verification model.

### GAI Phase 14 - Android Later-Adapter Proof
Add AndroidWorkerAdapter -> capability registration -> Worker Contract Eval -> Offline Eval -> Recovery Eval -> real-device E2E. Goal Loop core must remain unchanged.

### GAI Phase 15 - Self-Healing UI
Recover from UI changes through accessibility/semantic lookup/vision and bounded alternate interaction paths, with outcome verification.

### GAI Phase 16 - Local Device Mesh
Enable authenticated local-network peer coordination so devices can exchange bounded tasks/results without public Internet where platform constraints permit.

### GAI Phase 17 - Dynamic Multi-Agent Runtime
Dynamically compose only the internal roles needed for a goal while presenting one user-facing AI and retaining the same task/security/verifier boundaries.

### GAI Phase 18 - Continual Learning
Use verified outcomes to improve routing, planning, recovery, model/tool selection, and transfer while preserving held-out evaluation and regression rejection.

### GAI Phase 19 - Self-Improvement
Allow bounded changes to prompts/policies/planner/router/recovery/skills/code only through sandbox -> tests -> device E2E -> regression eval -> canary -> monitored promotion with rollback.

### GAI Phase 20 - Production Autonomy
Unify the complete RC2 loop: locked Goal -> success criteria/DoD -> current-state/gap discovery -> decomposition -> plan -> risk-derived gates -> capability routing -> execution -> test/verification -> Goal-progress evaluation. Failure does not end the Goal: diagnose -> record failure signature/evidence -> recovery planning -> targeted fix, research, replan, alternate implementation/architecture/capability, decomposition, or rollback -> retest/reverify -> continue until verified Goal completion or a genuine safety/authority/resource/no-safe-strategy stop condition. Human Assistance is distinct from Human Gate and is requested only after safe autonomous resolution paths are exhausted.

## Phase advancement rule

Each GAI phase advances through:

`Goal/Gap -> Plan -> Implement -> Unit/Integration -> available real-device E2E -> Verifier/Eval -> Goal-progress evaluation -> if FAIL/NOT-ACHIEVED: diagnosis -> recovery/replan/alternate strategy -> retest -> if PASS: write-back -> next Goal action/phase`

A green CI harness is evidence that the harness works; it must not be misreported as a real-device or real-model result unless that execution actually occurred.
