# JARVIS Product Specification

## Authority and completion

Parent Goal / DoD: [Issue #681](https://github.com/haji84/AI-/issues/681). This file is the sole product Requirement Ledger; `docs/jarvis-requirements.json` is its machine-readable mirror. Every requirement below must occur exactly once in both. Historical JARVIS v1 acceptance is retained as historical scope, not proof of this expanded program. Owner instruction: 2026-09-16 JST. Audit baseline: `5c8702a` (full SHA recorded during verification).

Completion requires every row to be VERIFIED with all required evidence classes, or PLATFORM_LIMITED with cited real platform restriction, implemented safe fallback, documentation and displayed UI capability. PARTIAL / MISSING / IMPLEMENTED_UNVERIFIED never count as complete. CODE or green CI cannot substitute for PHYSICAL or RECOVERY. Unavailable hardware, missing login, or unimplemented software is not a platform limitation. No AGI claim: #321 / R1–R20 remains a separate research track.

Statuses: VERIFIED, IMPLEMENTED_UNVERIFIED, PARTIAL, MISSING, PLATFORM_LIMITED. Evidence classes: CODE, UNIT, INTEGRATION, SECURITY, PHYSICAL, RECOVERY. Null last_verified_commit means the entire requirement has not been verified; source mappings do not imply execution. Prior Issue links are evidence leads pending direct review, not validated evidence records.

## Architecture and safety

Home Coordinator is a transferable logical role independent of physical host. GORIQ has no permanent Main PC: the currently available trusted nodes plus durable Goal/Task/State/Memory/Evidence collectively form the active GORIQ body. MacBook, ZBook, Nubia, iPhone, future PCs and later Android Fleet members participate through capability/resource contracts appropriate to each platform. Coordinator/Executor/Storage/Verifier/Gateway/Owner-Input/Sensor-Edge roles may move when health, load or connectivity changes. No re-enrollment, key replacement or destructive migration is authorized by this reconciliation. Router public port forwarding, Funnel, public Broker and public Remote Gateway remain prohibited. See `docs/architecture/goriq-distributed-node-fabric.md`.

One user-visible JARVIS dynamically composes Planner, Executor, Verifier, Researcher, Device/Browser/PC/Mobile Worker, Recovery, Memory, Skill, Security and Auditor roles as needed. Work/Codex supplies model reasoning; no additional paid AI API path. Credentials, permissions, billing, irreversible/destructive operations and security/governance changes retain Human Gates. Routine low/medium work continues within authorized execution; bounded retries (maximum 3 per issue), durable next action and fail-visible behavior remain required.

### Distributed self-complementing node fabric (Owner decision 2026-09-28 JST)

After the current Mac stabilization is completed and verified, distributed-node completion is prioritized as: MacBook + ZBook two-node failover and scheduling → Nubia as the first full Android/mobile-edge canary → iPhone within iOS limits → automatic addition of future high-performance PCs → preserved Android 38-device Fleet later. Android 38-device physical connection is intentionally deferred from the current completion milestone.

The distributed runtime must reuse the existing Worker Runtime, Durable Task Runtime, Offline-First Runtime, Sync/Conflict Resolution, Local Device Mesh, Recovery, World/Resource Model and Capability Router rather than creating parallel control planes. Task ownership uses lease + idempotency + execution epoch + fencing token, and every durable Task declares MIGRATABLE / RESTARTABLE / PINNED / SIDE_EFFECTING semantics. See `docs/architecture/goriq-distributed-node-fabric.md` for the normative architecture and acceptance matrix.

## Phase ownership (Issue #681 P0–P10)

- P0: ledger, all-ID audit, mapping and conservative gap classification.
- P1: private remote access, ZBook main host first.
- P2: power/network recovery.
- P3: device live view / remote assist.
- P4: 100-device fleet, platform workers and zero/one-touch enrollment.
- P5: frozen JARVIS UI.
- P6: voice / context / gesture / phone remote.
- P7: autonomous completion, memory and offline-first loop.
- P8: security / privacy / resilience audit.
- P9: physical end-to-end acceptance.
- P10: release / owner-ready operations.

A phase assignment owns the remaining work; it does not mark the phase exit passed. Work independent of a physical gate may proceed, but the blocked exit stays open. Product release additionally requires no routine GitHub, terminal, manual startup, repeated enrollment or owner “continue” prompts.

## Delivery reconciliation (2026-09-23 JST, #1188)

All 244 main IDs are retained; 96 CORE/GOV/MIG/DEV-AX IDs from #783/#784 and the owner architecture addendum are restored from staged #905. Source presence, execution-path acceptance and physical evidence are separate delivery_audit fields. Staged references are commit-pinned external links, not claims of main or production implementation. Existing VERIFIED rows retain only their original evidence scope. Counts are not product-completion percentages. See docs/evidence/1188-requirements-windows.md.

## Requirements

### NET-001

```json
{
  "id": "NET-001",
  "title": "外出先スマホのWi-FiをOFFにし4G/5G→private encrypted network→ZBook→JARVIS→Broker/Remote Gateway→Home Wi-Fi Workersへ接続",
  "description": "外出先スマホのWi-FiをOFFにし4G/5G→private encrypted network→ZBook→JARVIS→Broker/Remote Gateway→Home Wi-Fi Workersへ接続。Router Port Forwarding禁止。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-access-lib.mjs",
    "scripts/jarvis-remote-preflight.mjs",
    "docs/architecture/jarvis-remote-access.md"
  ],
  "test_refs": [
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-managed-process.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md"
  ],
  "status": "PARTIAL",
  "blocker": "子Issue #683でWindows spawn/backoffとprivate-ingress判定を修正。Tailscale/OS startup・cellular/実機復旧Evidenceは未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P1/P2: Windows非対話起動・battery policy診断を完成し、OS/account gate準備と実機接続・復旧Evidenceを取得する。独立するP3以降のソフトウェア作業を継続。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### NET-002

```json
{
  "id": "NET-002",
  "title": "Tailscale等のPrivate Overlayを利用しPublic Funnelを使用しない",
  "description": "Tailscale等のPrivate Overlayを利用しPublic Funnelを使用しない。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-access-lib.mjs",
    "scripts/jarvis-remote-preflight.mjs",
    "docs/architecture/jarvis-remote-access.md"
  ],
  "test_refs": [
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-managed-process.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md"
  ],
  "status": "PARTIAL",
  "blocker": "子Issue #683でWindows spawn/backoffとprivate-ingress判定を修正。Tailscale/OS startup・cellular/実機復旧Evidenceは未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P1/P2: Windows非対話起動・battery policy診断を完成し、OS/account gate準備と実機接続・復旧Evidenceを取得する。独立するP3以降のソフトウェア作業を継続。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### NET-003

```json
{
  "id": "NET-003",
  "title": "Android Fleetは特定PCを恒久Gatewayとせずtrusted LAN/private routeから接続",
  "description": "Android各端末へPrivate Overlay導入を必須にせず、利用可能なtrusted Gateway/Coordinator NodeがLAN Worker群を橋渡しする。ZBook固定依存を禁止し、NubiaでNode Contractを先行実証後、保存済みAndroid 38台を同一Fleet Contractへ後日追加する。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-access-lib.mjs",
    "scripts/jarvis-remote-preflight.mjs",
    "docs/architecture/jarvis-remote-access.md",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "scripts/jarvis-remote-access.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行private-ingressはZBook中心の経路を持つ。Gateway/Coordinatorの複数Node failover、Nubia canary、38台後続Fleetの実機Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac安定化完了後、MacBook+ZBookのGateway/Coordinator failoverを実証し、Nubiaを最初のAndroid distributed nodeとして追加する。38台Androidはその後のFleet拡張で接続する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### NET-004

```json
{
  "id": "NET-004",
  "title": "Internet/Wi-Fi切断から再登録なしで自動復帰",
  "description": "Internet/Wi-Fi切断から再登録なしで自動復帰。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-access-lib.mjs",
    "scripts/jarvis-remote-preflight.mjs",
    "docs/architecture/jarvis-remote-access.md"
  ],
  "test_refs": [
    "scripts/jarvis-remote-access.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P1: Internet/Wi-Fi切断から再登録なしで自動復帰。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### NET-005

```json
{
  "id": "NET-005",
  "title": "Owner authenticationを維持",
  "description": "Owner authenticationを維持。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/app/owner-auth.ts",
    "src/app/api/jarvis/broker.ts"
  ],
  "test_refs": [
    "tests/owner-auth.test.ts"
  ],
  "evidence_refs": [
    "NETSEC-885-CODE",
    "NETSEC-885-UNIT",
    "NETSEC-885-INTEGRATION",
    "NETSEC-885-SECURITY"
  ],
  "status": "VERIFIED",
  "blocker": null,
  "platform_limit": null,
  "fallback": null,
  "next_action": "Maintain regression coverage; reopen if owner authentication, worker signing, nonce/replay, or clock protection regresses.",
  "last_verified_commit": "4040e22a61b1069213de5ee159a80cdf7846dc7e",
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "SEE_SCOPED_EVIDENCE",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### NET-006

```json
{
  "id": "NET-006",
  "title": "Signed worker request/resultを維持",
  "description": "Signed worker request/resultを維持。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-auth-ecdsa.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [
    "NETSEC-885-CODE",
    "NETSEC-885-UNIT",
    "NETSEC-885-INTEGRATION",
    "NETSEC-885-SECURITY"
  ],
  "status": "VERIFIED",
  "blocker": null,
  "platform_limit": null,
  "fallback": null,
  "next_action": "Maintain regression coverage; reopen if owner authentication, worker signing, nonce/replay, or clock protection regresses.",
  "last_verified_commit": "4040e22a61b1069213de5ee159a80cdf7846dc7e",
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "SEE_SCOPED_EVIDENCE",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### NET-007

```json
{
  "id": "NET-007",
  "title": "Nonce/replay/clock protectionを維持",
  "description": "Nonce/replay/clock protectionを維持。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-auth-ecdsa.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [
    "NETSEC-885-CODE",
    "NETSEC-885-UNIT",
    "NETSEC-885-INTEGRATION",
    "NETSEC-885-SECURITY"
  ],
  "status": "VERIFIED",
  "blocker": null,
  "platform_limit": null,
  "fallback": null,
  "next_action": "Maintain regression coverage; reopen if owner authentication, worker signing, nonce/replay, or clock protection regresses.",
  "last_verified_commit": "4040e22a61b1069213de5ee159a80cdf7846dc7e",
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "SEE_SCOPED_EVIDENCE",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-001

```json
{
  "id": "HOST-001",
  "title": "恒久Main Hostを置かず利用可能なtrusted node全体をGORIQ本体とする",
  "description": "GORIQはZBook、MacBookその他の単一物理PCを恒久Main Hostとしない。現在利用可能なtrusted node群とdurable Goal/Task/State/Memory/EvidenceがGORIQ本体として振る舞い、Coordinatorは移動可能な論理roleとする。",
  "phase": "P1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-host.mjs",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/install-jarvis-remote-autostart-windows.ps1",
    "scripts/jarvis-managed-process.mjs",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-managed-process.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md"
  ],
  "status": "PARTIAL",
  "blocker": "個別Host自動起動・復旧部品は存在するが、恒久Main HostなしのCoordinator failover、Task ownership移管、Mac/ZBook実機停止・復旧Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "現在のMac安定化を完了・検証後、MacBook+ZBookの2-node構成でCoordinator failover、Task再配置、再同期、再統合を実装・実機検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-002

```json
{
  "id": "HOST-002",
  "title": "MacBookは固定本体ではなく独立Node・Coordinator候補として参加",
  "description": "MacBookは補助Hostに固定せず、ZBook等と同じtrusted Node Contractに参加する。能力・負荷・データ所在・接続状態に応じてCoordinator/Executor/Storage/Verifier等の論理roleを保持または解放し、停止・復旧時は自動再構成する。",
  "phase": "P2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/jarvis-remote-access.md",
    "scripts/install-jarvis-remote-launchdaemon-macos.sh",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Mac resident runtimeは安定化進行中。固定本体を前提としないNode role移動と実機failoverは未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac安定化完了後、Mac停止/復旧を含む2-node failoverと自動role再割当を実機検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-003

```json
{
  "id": "HOST-003",
  "title": "Windows起動後にdashboard、Broker、Remote Gateway、supervisor、private network entry、health monitoringが手動起動なしで稼働",
  "description": "Windows起動後にdashboard、Broker、Remote Gateway、supervisor、private network entry、health monitoringが手動起動なしで稼働。",
  "phase": "P2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-host.mjs",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/install-jarvis-remote-autostart-windows.ps1",
    "scripts/jarvis-managed-process.mjs",
    "scripts/inspect-jarvis-startup-windows.ps1",
    "scripts/install-jarvis-production-windows.ps1",
    "scripts/jarvis-windows-install-paths.mjs"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-managed-process.test.mjs",
    "scripts/jarvis-windows-install-paths.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md",
    "docs/audit/jarvis-windows-unattended.md",
    "docs/evidence/786-native-startup.md"
  ],
  "status": "PARTIAL",
  "blocker": "#786 native session-0 task, two READY Workers and private URL HTTP200 observed after explicitly approved Tailscale unattended setting. Physical reboot/AC-loss/crash recovery remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Coordinate actual Windows reboot and remote/network/crash acceptance. Routine Tailscale recovery has standing owner approval; preserve credentials, enrollment and unchanged firewall.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-004

```json
{
  "id": "HOST-004",
  "title": "プロセス異常終了時にbounded exponential backoffで自動再起動",
  "description": "プロセス異常終了時にbounded exponential backoffで自動再起動。",
  "phase": "P2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-host.mjs",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/install-jarvis-remote-autostart-windows.ps1",
    "scripts/jarvis-managed-process.mjs",
    "scripts/install-jarvis-production-windows.ps1",
    "scripts/jarvis-windows-install-paths.mjs"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-managed-process.test.mjs",
    "scripts/jarvis-windows-install-paths.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md",
    "docs/evidence/786-native-startup.md"
  ],
  "status": "PARTIAL",
  "blocker": "#786 native session-0 task, two READY Workers and private URL HTTP200 observed after explicitly approved Tailscale unattended setting. Physical reboot/AC-loss/crash recovery remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Coordinate actual Windows reboot and remote/network/crash acceptance. Routine Tailscale recovery has standing owner approval; preserve credentials, enrollment and unchanged firewall.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-005

```json
{
  "id": "HOST-005",
  "title": "Internet/Wi-Fi復帰後に自動再接続",
  "description": "Internet/Wi-Fi復帰後に自動再接続。",
  "phase": "P2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-host.mjs",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/install-jarvis-remote-autostart-windows.ps1",
    "scripts/jarvis-managed-process.mjs"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-managed-process.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md"
  ],
  "status": "PARTIAL",
  "blocker": "子Issue #683でWindows spawn/backoffとprivate-ingress判定を修正。Tailscale/OS startup・cellular/実機復旧Evidenceは未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P1/P2: Windows非対話起動・battery policy診断を完成し、OS/account gate準備と実機接続・復旧Evidenceを取得する。独立するP3以降のソフトウェア作業を継続。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-006

```json
{
  "id": "HOST-006",
  "title": "短時間停電はZBook battery/UPSでの継続を考慮",
  "description": "短時間停電はZBook battery/UPSでの継続を考慮。",
  "phase": "P2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/jarvis-power-recovery.md",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/inspect-jarvis-startup-windows.ps1"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-windows-unattended.md"
  ],
  "status": "PARTIAL",
  "blocker": "#685 adds strict read-only owner/task/action/battery readiness. Current machine is not ready; physical reboot, credential validity and AC recovery remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Prepare the one-time owner Task Scheduler gate; continue independent P3 software work, then collect actual reboot/network/power evidence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-007

```json
{
  "id": "HOST-007",
  "title": "AC断→復電→BIOS/UEFI AC Restore→Windows Boot→Tailscale unattended→JARVIS automatic startup→Broker/Gateway→Android reconnect→Remote access recovery",
  "description": "AC断→復電→BIOS/UEFI AC Restore→Windows Boot→Tailscale unattended→JARVIS automatic startup→Broker/Gateway→Android reconnect→Remote access recovery。",
  "phase": "P2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-host.mjs",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/install-jarvis-remote-autostart-windows.ps1",
    "scripts/inspect-jarvis-startup-windows.ps1"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-windows-unattended.md"
  ],
  "status": "PARTIAL",
  "blocker": "#685 adds strict read-only owner/task/action/battery readiness. Current machine is not ready; physical reboot, credential validity and AC recovery remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Prepare the one-time owner Task Scheduler gate; continue independent P3 software work, then collect actual reboot/network/power evidence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### HOST-008

```json
{
  "id": "HOST-008",
  "title": "BIOS設定が必要な場合はコードで可能と偽らず一度だけ必要なHuman Gateを明示",
  "description": "BIOS設定が必要な場合はコードで可能と偽らず一度だけ必要なHuman Gateを明示。",
  "phase": "P2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/jarvis-power-recovery.md",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/inspect-jarvis-startup-windows.ps1"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-remote-access.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-windows-unattended.md"
  ],
  "status": "PARTIAL",
  "blocker": "#685 adds strict read-only owner/task/action/battery readiness. Current machine is not ready; physical reboot, credential validity and AC recovery remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Prepare the one-time owner Task Scheduler gate; continue independent P3 software work, then collect actual reboot/network/power evidence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-001

```json
{
  "id": "FLEET-001",
  "title": "最大100台を一元管理",
  "description": "最大100台を一元管理。 ADR 0013のfleet groupsで管理する。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: 最大100台を一元管理。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-002

```json
{
  "id": "FLEET-002",
  "title": "100台分の手入力を不要にする",
  "description": "100台分の手入力を不要にする。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: 100台分の手入力を不要にする。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-003

```json
{
  "id": "FLEET-003",
  "title": "固定端末登録URL→server側fresh短時間token→Worker enrollment→完了",
  "description": "固定端末登録URL→server側fresh短時間token→Worker enrollment→完了。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx",
    "scripts/jarvis-broker.ts",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/MainActivity.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/EnrollmentBootstrap.kt",
    "scripts/jarvis-private-worker-ingress.ts",
    "src/jarvis/private-worker-ingress.ts"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts",
    "tests/jarvis-launch-enrollment.test.ts",
    "android/jarvis-worker/app/src/test/java/ai/jarvis/worker/EnrollmentBootstrapTest.kt",
    "tests/jarvis-private-worker-ingress.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-launch-enrollment.md",
    "docs/evidence/779-installation-rollout.md"
  ],
  "status": "PARTIAL",
  "blocker": "#779: approved installation TLS provisioned; configured APK build and exact merged commit main CI passed. Existing Mac signing job is queued; published APK remains 0.4.1. Android LAN connection times out with an explicit Windows Node TCP block. Separate scoped firewall approval and real enrollment/reopen verification remain required.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Restore existing Mac signer, verify configured signed APK, obtain separate LAN-only TCP 8792 firewall approval, then install without clearing data and verify actual Wi-Fi enrollment/signed heartbeat/reopen within valid authorization.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-004

```json
{
  "id": "FLEET-004",
  "title": "既存Androidを簡単登録",
  "description": "既存Androidを簡単登録。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx",
    "scripts/jarvis-broker.ts",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/MainActivity.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/EnrollmentBootstrap.kt",
    "scripts/jarvis-private-worker-ingress.ts",
    "src/jarvis/private-worker-ingress.ts"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts",
    "tests/jarvis-launch-enrollment.test.ts",
    "android/jarvis-worker/app/src/test/java/ai/jarvis/worker/EnrollmentBootstrapTest.kt",
    "tests/jarvis-private-worker-ingress.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-launch-enrollment.md",
    "docs/evidence/779-installation-rollout.md"
  ],
  "status": "PARTIAL",
  "blocker": "#779: approved installation TLS provisioned; configured APK build and exact merged commit main CI passed. Existing Mac signing job is queued; published APK remains 0.4.1. Android LAN connection times out with an explicit Windows Node TCP block. Separate scoped firewall approval and real enrollment/reopen verification remain required.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Restore existing Mac signer, verify configured signed APK, obtain separate LAN-only TCP 8792 firewall approval, then install without clearing data and verify actual Wi-Fi enrollment/signed heartbeat/reopen within valid authorization.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-005

```json
{
  "id": "FLEET-005",
  "title": "新品/初期化済みAndroidはOSが許せばQR Zero-Touch/Device Owner provisioning",
  "description": "新品/初期化済みAndroidはOSが許せばQR Zero-Touch/Device Owner provisioning。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: 新品/初期化済みAndroidはOSが許せばQR Zero-Touch/Device Owner provisioning。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-006

```json
{
  "id": "FLEET-006",
  "title": "既存使用中Androidにも可能な範囲でone-touch onboarding",
  "description": "既存使用中Androidにも可能な範囲でone-touch onboarding。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx",
    "scripts/jarvis-broker.ts",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/MainActivity.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/EnrollmentBootstrap.kt",
    "scripts/jarvis-private-worker-ingress.ts",
    "src/jarvis/private-worker-ingress.ts"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts",
    "tests/jarvis-launch-enrollment.test.ts",
    "android/jarvis-worker/app/src/test/java/ai/jarvis/worker/EnrollmentBootstrapTest.kt",
    "tests/jarvis-private-worker-ingress.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-launch-enrollment.md",
    "docs/evidence/779-installation-rollout.md"
  ],
  "status": "PARTIAL",
  "blocker": "#779: approved installation TLS provisioned; configured APK build and exact merged commit main CI passed. Existing Mac signing job is queued; published APK remains 0.4.1. Android LAN connection times out with an explicit Windows Node TCP block. Separate scoped firewall approval and real enrollment/reopen verification remain required.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Restore existing Mac signer, verify configured signed APK, obtain separate LAN-only TCP 8792 firewall approval, then install without clearing data and verify actual Wi-Fi enrollment/signed heartbeat/reopen within valid authorization.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-007

```json
{
  "id": "FLEET-007",
  "title": "各Nodeにidentity/signing/capability/resource/platform/connectivity/healthを保持",
  "description": "各Nodeはstable identity/signingに加え、CPU/GPU/accelerator、RAM、OS/architecture、現在負荷、storage/data locality、network route、power/battery、thermal、sensor/camera/location、background制約、tool capability、health/lastSeenを可能な範囲でmanifest化する。不明値は推測しない。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx",
    "docs/architecture/goriq-distributed-node-fabric.md",
    "src/gai/device-capability-runtime.ts",
    "src/gai/world-resource-model.ts",
    "src/orchestrator/owner-fleet-capability-pool.ts"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts",
    "tests/gai-device-capability-runtime.test.ts",
    "tests/gai-world-resource-model.test.ts",
    "tests/owner-fleet-capability-pool.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "identity/capability基盤は存在するが、全Node共通resource manifestとreturn/rebalance用更新契約の統合・実機Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "MacBook+ZBookでresource manifestを統一し、Nubiaでmobile-edge manifestを実証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-008

```json
{
  "id": "FLEET-008",
  "title": "再起動・切断後は再Enrollmentなしで復帰",
  "description": "再起動・切断後は再Enrollmentなしで復帰。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts",
    "src/jarvis/enrollment.ts",
    "src/app/jarvis/enroll/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: 再起動・切断後は再Enrollmentなしで復帰。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-009

```json
{
  "id": "FLEET-009",
  "title": "端末交換フロー",
  "description": "端末交換フロー。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "失効identityの基礎はあるが交換UI・旧鍵失効・新端末移行の統合フロー未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: 端末交換フロー。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-010

```json
{
  "id": "FLEET-010",
  "title": "100-node capacity regression test",
  "description": "100-node capacity regression test。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts"
  ],
  "test_refs": [
    "tests/jarvis-v1-foundation.test.ts",
    "tests/jarvis-final-fleet-acceptance.test.ts"
  ],
  "evidence_refs": [],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "既存capacity regressionを現在の監査対象commitで再実行し証拠を紐付ける。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: 100-node capacity regression test。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### FLEET-011

```json
{
  "id": "FLEET-011",
  "title": "101台目等のcapacity overflowを安全に拒否",
  "description": "101台目等のcapacity overflowを安全に拒否。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/jarvis/fleet-manager.ts"
  ],
  "test_refs": [
    "tests/jarvis-v1-foundation.test.ts",
    "tests/jarvis-final-fleet-acceptance.test.ts"
  ],
  "evidence_refs": [],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "既存capacity regressionを現在の監査対象commitで再実行し証拠を紐付ける。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: 101台目等のcapacity overflowを安全に拒否。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-001

```json
{
  "id": "DEV-A-001",
  "title": "Android Worker常駐",
  "description": "Android Worker常駐。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisCommandService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Android Worker常駐。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-002

```json
{
  "id": "DEV-A-002",
  "title": "Task受信",
  "description": "Task受信。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisCommandService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Task受信。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-003

```json
{
  "id": "DEV-A-003",
  "title": "UI操作",
  "description": "UI操作。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisAccessibilityService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Accessibility実装がある。各操作の機種別permissionと実機結果を未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: UI操作。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-004

```json
{
  "id": "DEV-A-004",
  "title": "アプリ起動",
  "description": "アプリ起動。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisCommandService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: アプリ起動。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-005

```json
{
  "id": "DEV-A-005",
  "title": "tap",
  "description": "tap。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisAccessibilityService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Accessibility実装がある。各操作の機種別permissionと実機結果を未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: tap。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-006

```json
{
  "id": "DEV-A-006",
  "title": "swipe",
  "description": "swipe。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisAccessibilityService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Accessibility実装がある。各操作の機種別permissionと実機結果を未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: swipe。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-007

```json
{
  "id": "DEV-A-007",
  "title": "text input",
  "description": "text input。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisAccessibilityService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Accessibility実装がある。各操作の機種別permissionと実機結果を未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: text input。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-008

```json
{
  "id": "DEV-A-008",
  "title": "Back/Home/app switch",
  "description": "Back/Home/app switch。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisAccessibilityService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Accessibility実装がある。各操作の機種別permissionと実機結果を未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Back/Home/app switch。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-009

```json
{
  "id": "DEV-A-009",
  "title": "Screenshot",
  "description": "Screenshot。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-gateway.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "ADBスクリーンショット経路あり。resident Workerとしての統合とpermission/実機証拠が未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Screenshot。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-010

```json
{
  "id": "DEV-A-010",
  "title": "Supported recording",
  "description": "Supported recording。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/remote-assist-recording.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/app/jarvis/JarvisConsole.tsx"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-recording.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "PNG frame sequenceとUI開始/停止あり。audit admission、capture timeout/stop、認証付き閲覧/export、実機Evidenceが不足。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-011

```json
{
  "id": "DEV-A-011",
  "title": "Reboot後自動復帰",
  "description": "Reboot後自動復帰。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BootReceiver.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisPollWorker.kt",
    "android/jarvis-worker/app/src/main/AndroidManifest.xml"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "BootReceiver/WorkManagerは存在。再起動後に自動復帰する実機Evidence未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Reboot後自動復帰。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-012

```json
{
  "id": "DEV-A-012",
  "title": "Wi-Fi再接続",
  "description": "Wi-Fi再接続。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisCommandService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Wi-Fi再接続。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-013

```json
{
  "id": "DEV-A-013",
  "title": "Offline queue",
  "description": "Offline queue。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisCommandService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Offline queue。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-014

```json
{
  "id": "DEV-A-014",
  "title": "Offline→reconnect→resume",
  "description": "Offline→reconnect→resume。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisCommandService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Offline→reconnect→resume。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-A-015

```json
{
  "id": "DEV-A-015",
  "title": "Device Owner機能が必要な能力をCapabilityとして明示",
  "description": "Device Owner機能が必要な能力をCapabilityとして明示。 ADR 0013のDevice Wake/Lock/Dedicated Device Managerを含み、personal lockはHuman TakeoverとしPINの中央保存・自動入力で回避しない。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/JarvisCommandService.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-worker-stable-contract.test.mjs",
    "tests/gai-android-worker-adapter.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Device Owner機能が必要な能力をCapabilityとして明示。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-001

```json
{
  "id": "DEV-I-001",
  "title": "iPhone Worker",
  "description": "iPhone Worker。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/gai/iphone-worker-bridge.ts"
  ],
  "test_refs": [
    "src/gai/iphone-worker-bridge.test.ts",
    "scripts/iphone-bridge-auto-enrollment.test.mjs"
  ],
  "evidence_refs": [
    "https://github.com/haji84/AI-/issues/609",
    "https://github.com/haji84/AI-/issues/612"
  ],
  "status": "PARTIAL",
  "blocker": "PROJECT_STATE.mdに過去の実機PASS記載。一次Evidence内容・対象commit・現行統合への適用を確認するまでVERIFIEDにしない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: iPhone Worker。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-002

```json
{
  "id": "DEV-I-002",
  "title": "Stable device identity",
  "description": "Stable device identity。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/gai/iphone-worker-bridge.ts"
  ],
  "test_refs": [
    "src/gai/iphone-worker-bridge.test.ts",
    "scripts/iphone-bridge-auto-enrollment.test.mjs"
  ],
  "evidence_refs": [
    "https://github.com/haji84/AI-/issues/609",
    "https://github.com/haji84/AI-/issues/612"
  ],
  "status": "PARTIAL",
  "blocker": "PROJECT_STATE.mdに過去の実機PASS記載。一次Evidence内容・対象commit・現行統合への適用を確認するまでVERIFIEDにしない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Stable device identity。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-003

```json
{
  "id": "DEV-I-003",
  "title": "Supported task delivery",
  "description": "Supported task delivery。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/gai/iphone-worker-bridge.ts"
  ],
  "test_refs": [
    "src/gai/iphone-worker-bridge.test.ts",
    "scripts/iphone-bridge-auto-enrollment.test.mjs"
  ],
  "evidence_refs": [
    "https://github.com/haji84/AI-/issues/609",
    "https://github.com/haji84/AI-/issues/612"
  ],
  "status": "PARTIAL",
  "blocker": "PROJECT_STATE.mdに過去の実機PASS記載。一次Evidence内容・対象commit・現行統合への適用を確認するまでVERIFIEDにしない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Supported task delivery。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-004

```json
{
  "id": "DEV-I-004",
  "title": "Signed result",
  "description": "Signed result。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/gai/iphone-worker-bridge.ts"
  ],
  "test_refs": [
    "src/gai/iphone-worker-bridge.test.ts",
    "scripts/iphone-bridge-auto-enrollment.test.mjs"
  ],
  "evidence_refs": [
    "https://github.com/haji84/AI-/issues/609",
    "https://github.com/haji84/AI-/issues/612"
  ],
  "status": "PARTIAL",
  "blocker": "PROJECT_STATE.mdに過去の実機PASS記載。一次Evidence内容・対象commit・現行統合への適用を確認するまでVERIFIEDにしない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Signed result。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-005

```json
{
  "id": "DEV-I-005",
  "title": "Reconnect",
  "description": "Reconnect。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/gai/iphone-worker-bridge.ts"
  ],
  "test_refs": [
    "src/gai/iphone-worker-bridge.test.ts",
    "scripts/iphone-bridge-auto-enrollment.test.mjs"
  ],
  "evidence_refs": [
    "https://github.com/haji84/AI-/issues/609",
    "https://github.com/haji84/AI-/issues/612"
  ],
  "status": "PARTIAL",
  "blocker": "PROJECT_STATE.mdに過去の実機PASS記載。一次Evidence内容・対象commit・現行統合への適用を確認するまでVERIFIEDにしない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Reconnect。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-006

```json
{
  "id": "DEV-I-006",
  "title": "Keychain credential",
  "description": "Keychain credential。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/gai/iphone-worker-bridge.ts"
  ],
  "test_refs": [
    "src/gai/iphone-worker-bridge.test.ts",
    "scripts/iphone-bridge-auto-enrollment.test.mjs"
  ],
  "evidence_refs": [
    "https://github.com/haji84/AI-/issues/609",
    "https://github.com/haji84/AI-/issues/612"
  ],
  "status": "PARTIAL",
  "blocker": "PROJECT_STATE.mdに過去の実機PASS記載。一次Evidence内容・対象commit・現行統合への適用を確認するまでVERIFIEDにしない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Keychain credential。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-007

```json
{
  "id": "DEV-I-007",
  "title": "iOS Background制約を無視しない",
  "description": "iOS Background制約を無視しない。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/device-capability-runtime.ts",
    "apps/ios-worker/Sources/WorkerRuntime.swift"
  ],
  "test_refs": [
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "iOS resident mode拒否は実装済み。公式OS制約の根拠・safe fallback・JARVIS capability badgeの全条件は未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: iOS Background制約を無視しない。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-I-008

```json
{
  "id": "DEV-I-008",
  "title": "Android同等の自由操作ができない場合view-only/limited-control等を明示",
  "description": "Android同等の自由操作ができない場合view-only/limited-control等を明示。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/device-capability-runtime.ts",
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/jarvis/remote-assist-node-capability.ts",
    "src/app/jarvis/devices/page.tsx"
  ],
  "test_refs": [
    "tests/gai-device-capability-runtime.test.ts",
    "tests/jarvis-remote-assist-node-capability.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "端末別badgeとiOSの保守的degradation実装済み。実動transport・fallback実機証明と公式platform制約根拠は未確認。FULL_MANAGEMENTは未証明。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-PC-001

```json
{
  "id": "DEV-PC-001",
  "title": "ZBook PC Worker",
  "description": "ZBook PC Worker。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/initial-worker-adapters.ts",
    "src/gai/device-capability-runtime.ts",
    "src/orchestrator/windows-verification-dispatch.ts",
    "src/orchestrator/windows-real-machine-verifier.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/gai-initial-worker-adapters.test.ts",
    "tests/gai-device-capability-runtime.test.ts",
    "tests/windows-real-machine-verifier.test.ts",
    "tests/windows-verification-target-binding.test.ts",
    "tests/broker-windows-verification.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: ZBook PC Worker。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "ISOLATED_INTEGRATION_TESTED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md",
    "runtime_refs": [
      "scripts/jarvis-broker.ts",
      "src/orchestrator/windows-verification-dispatch.ts",
      "src/orchestrator/windows-real-machine-verifier.ts"
    ],
    "connection_notes": "Actual isolated Broker HTTP, signatures, task persistence and a read-only local Node process tested. A test adapter supplies the Worker result; no production handler for windows-real-machine-verification was found. Existing registered Windows Worker acceptance remains pending."
  }
}
```

### DEV-PC-002

```json
{
  "id": "DEV-PC-002",
  "title": "Browser operation",
  "description": "Browser operation。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/initial-worker-adapters.ts",
    "src/gai/device-capability-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-initial-worker-adapters.test.ts",
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Browser operation。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-PC-003

```json
{
  "id": "DEV-PC-003",
  "title": "Filesystem operation",
  "description": "Filesystem operation。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/initial-worker-adapters.ts",
    "src/gai/device-capability-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-initial-worker-adapters.test.ts",
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Filesystem operation。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-PC-004

```json
{
  "id": "DEV-PC-004",
  "title": "Development operation",
  "description": "Development operation。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/initial-worker-adapters.ts",
    "src/gai/device-capability-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-initial-worker-adapters.test.ts",
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Development operation。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-PC-005

```json
{
  "id": "DEV-PC-005",
  "title": "Office等のPC capability",
  "description": "Office等のPC capability。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/initial-worker-adapters.ts",
    "src/gai/device-capability-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-initial-worker-adapters.test.ts",
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Office等のPC capability。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-PC-006

```json
{
  "id": "DEV-PC-006",
  "title": "Mac Worker",
  "description": "Mac Worker。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/initial-worker-adapters.ts",
    "src/gai/device-capability-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-initial-worker-adapters.test.ts",
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P4: Mac Worker。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-PC-007

```json
{
  "id": "DEV-PC-007",
  "title": "Platform-specific capability/resource manifest",
  "description": "PC/Mobile NodeはOS固有能力だけでなくCPU/GPU/RAM/load/data locality/network/power/thermal等のresource情報を共通Node Manifestへ公開し、Capability Routerが配置・fallback・rebalancingに利用する。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/initial-worker-adapters.ts",
    "src/gai/device-capability-runtime.ts",
    "docs/architecture/goriq-distributed-node-fabric.md",
    "src/gai/world-resource-model.ts",
    "src/orchestrator/owner-fleet-capability-pool.ts"
  ],
  "test_refs": [
    "tests/gai-initial-worker-adapters.test.ts",
    "tests/gai-device-capability-runtime.test.ts",
    "tests/gai-world-resource-model.test.ts",
    "tests/owner-fleet-capability-pool.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "platform capability manifestは部分実装。resource-aware schedulingに必要な統一manifestと物理Node検証が不足。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "MacBook/ZBook/Nubiaの実機manifestを同一Contractで取得し、unknown値をfail-visibleにした上でRouterへ接続する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-001

```json
{
  "id": "RA-001",
  "title": "Devices画面から端末画面を確認",
  "description": "Devices画面から端末画面を確認。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts",
    "tests/jarvis-fast-preview.test.ts",
    "tests/jarvis-video-packets.test.ts",
    "tests/jarvis-video-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md",
    "docs/audit/jarvis-fast-preview.md",
    "docs/audit/jarvis-video-trial.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android screenshot/inputとsession UI実装済み。PC transport、browser/API統合と実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-002

```json
{
  "id": "RA-002",
  "title": "Single device view",
  "description": "Single device view。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android screenshot/inputとsession UI実装済み。PC transport、browser/API統合と実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-003

```json
{
  "id": "RA-003",
  "title": "2画面split",
  "description": "2画面split。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/RemoteAssistMultiView.tsx",
    "src/jarvis/remote-assist-view.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-view.test.ts",
    "tests/jarvis-remote-assist-multiview-ui.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "2/4分割と12台windowのfleet表示実装済み。実機同時表示・切断復帰未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-004

```json
{
  "id": "RA-004",
  "title": "4画面split",
  "description": "4画面split。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/RemoteAssistMultiView.tsx",
    "src/jarvis/remote-assist-view.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-view.test.ts",
    "tests/jarvis-remote-assist-multiview-ui.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "2/4分割と12台windowのfleet表示実装済み。実機同時表示・切断復帰未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-005

```json
{
  "id": "RA-005",
  "title": "Fleet thumbnail/grid",
  "description": "Fleet thumbnail/grid。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/RemoteAssistMultiView.tsx",
    "src/jarvis/remote-assist-view.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-view.test.ts",
    "tests/jarvis-remote-assist-multiview-ui.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "2/4分割と12台windowのfleet表示実装済み。実機同時表示・切断復帰未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-006

```json
{
  "id": "RA-006",
  "title": "Device capability badge: VIEW ONLY / CONTROLLABLE / FULL MANAGEMENT",
  "description": "Device capability badge: VIEW ONLY / CONTROLLABLE / FULL MANAGEMENT。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/remote-assist-node-capability.ts",
    "src/app/jarvis/devices/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-node-capability.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "端末別badgeとiOSの保守的degradation実装済み。実動transport・fallback実機証明と公式platform制約根拠は未確認。FULL_MANAGEMENTは未証明。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-007

```json
{
  "id": "RA-007",
  "title": "Android/PC remote tap/click",
  "description": "Android/PC remote tap/click。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts",
    "src/app/jarvis/RemoteScreenControl.tsx",
    "src/jarvis/remote-screen-input.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts",
    "tests/jarvis-remote-screen-input.test.ts",
    "tests/jarvis-fast-preview.test.ts",
    "tests/jarvis-video-packets.test.ts",
    "tests/jarvis-video-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md",
    "docs/audit/jarvis-remote-touch-input.md",
    "docs/audit/jarvis-fast-preview.md",
    "docs/audit/jarvis-video-trial.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android直接タップ/スワイプと取消境界の単体検証済み。PC transport、browser touchと実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "認証済みRemote Assistで実ブラウザのタッチ・取消・端末切替を検証し、cellularから実Android操作を実証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-008

```json
{
  "id": "RA-008",
  "title": "Remote text",
  "description": "Remote text。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android screenshot/inputとsession UI実装済み。PC transport、browser/API統合と実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-009

```json
{
  "id": "RA-009",
  "title": "Remote scroll/swipe",
  "description": "Remote scroll/swipe。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts",
    "src/app/jarvis/RemoteScreenControl.tsx",
    "src/jarvis/remote-screen-input.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts",
    "tests/jarvis-remote-screen-input.test.ts",
    "tests/jarvis-fast-preview.test.ts",
    "tests/jarvis-video-packets.test.ts",
    "tests/jarvis-video-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md",
    "docs/audit/jarvis-remote-touch-input.md",
    "docs/audit/jarvis-fast-preview.md",
    "docs/audit/jarvis-video-trial.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android直接タップ/スワイプと取消境界の単体検証済み。PC transport、browser touchと実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "認証済みRemote Assistで実ブラウザのタッチ・取消・端末切替を検証し、cellularから実Android操作を実証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-010

```json
{
  "id": "RA-010",
  "title": "Back/Home",
  "description": "Back/Home。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android screenshot/inputとsession UI実装済み。PC transport、browser/API統合と実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-011

```json
{
  "id": "RA-011",
  "title": "App switch",
  "description": "App switch。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android screenshot/inputとsession UI実装済み。PC transport、browser/API統合と実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-012

```json
{
  "id": "RA-012",
  "title": "Screenshot",
  "description": "Screenshot。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-gateway.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android screenshot/inputとsession UI実装済み。PC transport、browser/API統合と実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-013

```json
{
  "id": "RA-013",
  "title": "Recording",
  "description": "Recording。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/remote-assist-recording.ts",
    "src/app/api/jarvis/remote/route.ts",
    "src/app/jarvis/JarvisConsole.tsx"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-recording.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "PNG frame sequenceとUI開始/停止あり。audit admission、capture timeout/stop、認証付き閲覧/export、実機Evidenceが不足。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-014

```json
{
  "id": "RA-014",
  "title": "Remote Assist Session",
  "description": "Remote Assist Session。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/human-takeover.ts",
    "src/jarvis/control-plane.ts",
    "src/app/jarvis/JarvisConsole.tsx",
    "src/jarvis/remote-assist.ts",
    "src/app/api/jarvis/remote/route.ts"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-persistence.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "owner/serial/session/TTL実装と単体試験あり。実API認証・期限切れ統合と実機Evidence不足。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-015

```json
{
  "id": "RA-015",
  "title": "Session auth",
  "description": "Session auth。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/owner-auth.ts",
    "src/app/api/jarvis/remote/route.ts",
    "scripts/jarvis-remote-gateway.ts",
    "scripts/jarvis-remote-access-lib.mjs",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/owner-auth.test.ts",
    "scripts/jarvis-remote-access.test.mjs",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "owner/serial/session/TTL実装と単体試験あり。実API認証・期限切れ統合と実機Evidence不足。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-016

```json
{
  "id": "RA-016",
  "title": "Encryption",
  "description": "Encryption。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/owner-auth.ts",
    "src/app/api/jarvis/remote/route.ts",
    "scripts/jarvis-remote-gateway.ts",
    "scripts/jarvis-remote-access-lib.mjs"
  ],
  "test_refs": [
    "tests/owner-auth.test.ts",
    "scripts/jarvis-remote-access.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P3: Encryption。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-017

```json
{
  "id": "RA-017",
  "title": "Timeout",
  "description": "Timeout。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/human-takeover.ts",
    "src/jarvis/control-plane.ts",
    "src/app/jarvis/JarvisConsole.tsx",
    "src/jarvis/remote-assist.ts",
    "src/app/api/jarvis/remote/route.ts"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-persistence.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "owner/serial/session/TTL実装と単体試験あり。実API認証・期限切れ統合と実機Evidence不足。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-018

```json
{
  "id": "RA-018",
  "title": "Audit log",
  "description": "Audit log。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/human-takeover.ts",
    "src/jarvis/control-plane.ts",
    "src/app/jarvis/JarvisConsole.tsx",
    "src/jarvis/remote-assist-audit.ts",
    "src/jarvis/remote-assist.ts",
    "src/app/api/jarvis/remote/route.ts"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-persistence.test.ts",
    "tests/jarvis-remote-assist-audit.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "永続JSONL監査とprivacy filteringあり。録画開始監査の失敗時にcaptureが先行する問題、API negative coverageが残る。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-019

```json
{
  "id": "RA-019",
  "title": "AI作業→UI変化/失敗→OwnerへHuman Takeover提示→Live View→Owner操作→「続きやって」→画面再観測→自律処理再開",
  "description": "AI作業→UI変化/失敗→OwnerへHuman Takeover提示→Live View→Owner操作→「続きやって」→画面再観測→自律処理再開。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/human-takeover.ts",
    "src/jarvis/control-plane.ts",
    "src/app/jarvis/JarvisConsole.tsx"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-persistence.test.ts",
    "tests/jarvis-remote-assist-console.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "nodeIdとserialの完全一致時だけUI連携。再観測・異なるidentityの正式mapping・実機failure/takeover/resume未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-020

```json
{
  "id": "RA-020",
  "title": "Human Takeover前後の状態を保存",
  "description": "Human Takeover前後の状態を保存。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/human-takeover.ts",
    "src/jarvis/control-plane.ts",
    "src/app/jarvis/JarvisConsole.tsx"
  ],
  "test_refs": [
    "tests/jarvis-final-fleet-acceptance.test.ts",
    "tests/jarvis-persistence.test.ts",
    "tests/jarvis-remote-assist-console.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "nodeIdとserialの完全一致時だけUI連携。再観測・異なるidentityの正式mapping・実機failure/takeover/resume未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-021

```json
{
  "id": "RA-021",
  "title": "Pointing/gestureだけではdestructive actionを許可しない",
  "description": "Pointing/gestureだけではdestructive actionを許可しない。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-pointer-policy.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "pointer/gesture provenanceによる保護操作のnegative policy testsあり。command routing全経路のpolicy適用を統合検証する。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### RA-022

```json
{
  "id": "RA-022",
  "title": "iPhoneはOS制約に応じてgraceful degradation",
  "description": "iPhoneはOS制約に応じてgraceful degradation。",
  "phase": "P3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/device-capability-runtime.ts",
    "apps/ios-worker/Sources/WorkerRuntime.swift",
    "src/jarvis/remote-assist-node-capability.ts",
    "src/app/jarvis/devices/page.tsx"
  ],
  "test_refs": [
    "tests/gai-device-capability-runtime.test.ts",
    "tests/jarvis-remote-assist-node-capability.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "端末別badgeとiOSの保守的degradation実装済み。実動transport・fallback実機証明と公式platform制約根拠は未確認。FULL_MANAGEMENTは未証明。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-001

```json
{
  "id": "UI-001",
  "title": "Home: 24h clock/date/JARVIS status/connectivity/Current Goal/progress/NOW/NEXT/Human Gate/active workers/device health/activity/failures/suggestions",
  "description": "Home: 24h clock/date/JARVIS status/connectivity/Current Goal/progress/NOW/NEXT/Human Gate/active workers/device health/activity/failures/suggestions。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Home: 24h clock/date/JARVIS status/connectivity/Current Goal/progress/NOW/NEXT/Human Gate/active workers/device health/activity/failures/suggestions。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-002

```json
{
  "id": "UI-002",
  "title": "Devices / ノード管理",
  "description": "Devices / ノード管理。各Nodeをカードで表示し、オンライン/オフライン、現在のTask、負荷の要約、役割・Capability、詳細への導線を一目で確認できる。通常のTask配置は自動のまま、新しいNode追加と必要時の詳細操作だけを明示する。画面デザイン変更でNodeの実体・権限・状態は変えない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存Devices/Node surfacesを再利用し、カード表示・負荷/Task要約・Node追加導線・自動配置との整合を実装して実機Evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-003

```json
{
  "id": "UI-003",
  "title": "Projects / Tasks / 判断待ち",
  "description": "Projects / Tasks / 判断待ち。Project詳細はGoal、現在のphase/state、進捗、次のcheckpoint/action、Task状態、参加Node、最近のactivityを優先表示する。判断待ちは問題・選択肢・影響・推奨理由を短く表示し、完全なTask/Decision/Failure/Recovery履歴は保持したまま通常画面では最近/関連分だけを見せ、詳細履歴は必要時に開ける。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css",
    "src/app/jarvis/tasks/RequirementsPanel.tsx",
    "src/app/jarvis/tasks/TaskBoard.tsx",
    "src/app/jarvis/JarvisWorkShell.tsx"
  ],
  "test_refs": [
    "tests/owner-conversation.test.ts",
    "tests/owner-requirement-additions.test.mjs",
    "tests/owner-requirement-workflow.test.mjs",
    "scripts/verify-owner-requirement-ui.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-owner-spec-completion.md"
  ],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存Task/Work surfacesをProject詳細と判断待ちのOwner向け導線へ統合し、最近表示と完全履歴の分離、実機操作Evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "candidate_audit": {
    "issue": 1205,
    "revision": "0b1c4a7fd9f52c2548a3e62261d6423c23c55e59",
    "implementation": "ADDITIVE_IDS_SAVED_CONVERSATION_OWNER_UI",
    "connection": "BROKER_HTTP_BROWSER_QA_AND_BOUNDED_PUBLISHER_FIXTURE",
    "evidence_ref": "docs/evidence/1205-owner-spec-completion.md",
    "production_activation": "MAC_HOOK_APPROVED_CANDIDATE_PENDING_CI_PRODUCTION_NOT_APPLIED",
    "scope": "Requested software paths tested; arbitrary language/all-route audit and applicable physical acceptance not claimed."
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-004

```json
{
  "id": "UI-004",
  "title": "Research",
  "description": "Research。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/page.tsx"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Research機能は別のAI会社画面。JARVISの一貫したResearch画面への統合未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Research。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-005

```json
{
  "id": "UI-005",
  "title": "Settings",
  "description": "Settings。Owner向け表記を分かりやすい日本語にし、少なくとも「画面デザイン」「画面の配置を変更」「声」を独立して設定できる。画面デザインはサムネイル、試し適用/プレビュー、お気に入り、再選択を提供し、声は試し聞きから選択できる。設定変更はGoal/Task/権限/Human Gateを変えない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/settings/page.tsx"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Settings画面のコードはmainに存在。全設定項目の永続化・権限制御・画面からの操作受入証拠が未整理。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存Settings画面を再利用し、「画面デザイン」「画面の配置を変更」「声」のOwner向け設定と保存/再読込/Preview受入Evidenceを対応付ける。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-006

```json
{
  "id": "UI-006",
  "title": "未来的GORIQ表示・可読性・共通操作の両立",
  "description": "未来的GORIQ表示と可読性を両立し、毎日長時間使っても情報過多や配色で疲れにくい構成にする。画面デザインごとに見た目や配置は変えてよいが、open/select/back/close/save/cancel/pause/resumeの意味、主要機能への到達性、状態ラベルの意味は一貫させる。状態を色だけで表現せず文字/アイコンも併用し、デザイン変更でGoal data、履歴、進捗、権限、実行状態を変えない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存theme shellへ共通操作invariantと色以外の状態表現を追加し、複数デザインで同じ主要フローを実機確認する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-007

```json
{
  "id": "UI-007",
  "title": "35 selectable 画面デザイン + persona presets",
  "description": "Owner提供の2つのvisual reference setを統合せず個別プリセットとして保持し、合計35枠の「画面デザイン」を選択可能にする。Set A 15: クリーンモダン / ダークシネマティック / アニメ調 美人秘書 / リアル 美人秘書 / イケメン秘書 / ホログラム空間 / ナチュラルウッド / ミニマルGlass / AR空間UI / サイバーシティ / コックピット / モバイル特化 / デュアルモニター / データビジュアル / 癒し空間。Set B 20: クリーンモダン / ダークシネマティック / アニメ美人秘書 / リアル美人秘書 / リアルイケメン秘書 / アニメイケメン秘書 / ホログラム人型 / AIコア型 / 執事型JARVIS / 秘書チーム型 / 未来研究室型 / 宇宙船ブリッジ型 / 高級車コックピット型 / AR空間型 / サイバーシティ型 / 自然融合型 / ブラック＆ゴールド / 白銀ラボ型 / デジタルツイン型 / 可変人格型。似た名称/世界観でもOwnerが別枠として指定したものは統合しない。画面デザインは色だけでなくlayout/density/装飾/hero/persona presentationを変えられるが、機能とdata contractは共通。Settingsでthumbnail、即時preview/apply、お気に入り、再切替を提供する。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/ui-preferences.ts",
    "src/app/jarvis/settings/JarvisLocalSettings.tsx",
    "src/app/jarvis/themes.css"
  ],
  "test_refs": [
    "tests/jarvis-p5-customization-presets.test.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1191-ui007-presets.md"
  ],
  "status": "PARTIAL",
  "blocker": "Current main has a 20-theme catalog and preference foundation, but the owner-approved two reference sets total 35 selectable screen-design slots; the additional concepts, exact per-preset presentation, favorites and physical acceptance are not complete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "現行20-theme基盤を壊さず、Owner reference Set A 15 + Set B 20を35個の個別presetとして識別可能にし、thumbnail/preview/favoriteとmobile renditionを実装・検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "f974cc39dc25697e6cf999764e9d695ee753e14d",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1191-ui007-presets.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-008

```json
{
  "id": "UI-008",
  "title": "ThemeとPersonaは独立設定",
  "description": "ThemeとPersonaは独立設定。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/settings/JarvisLocalSettings.tsx",
    "src/app/jarvis/settings/GoriqThemeSettings.tsx",
    "src/app/jarvis/ui-preferences.ts",
    "src/app/jarvis/settings/page.tsx",
    "src/app/jarvis/JarvisPrimaryShell.tsx"
  ],
  "test_refs": [
    "tests/jarvis-p5-primary-shell.test.mjs",
    "tests/jarvis-theme-catalog.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Independent setting/reload interaction and physical acceptance remain unverified; persona reasoning is outside this setting requirement.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify independent theme/persona edits and reload on actual UI.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-009

```json
{
  "id": "UI-009",
  "title": "Voice / 声は独立設定",
  "description": "VoiceはTheme/Persona/Speech styleから独立したOwner設定とし、表示名は分かりやすく「声」とする。利用可能なlicense確認済み音声を一覧表示し、1タップ試聴から選択できる。初期catalogは8〜12種類を目標とし、speech rate、pitch(対応engineのみ)、volumeを別設定できる。声を変えても会話履歴、AI能力、権限、Human Gateは変わらない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/local-tts.ts",
    "scripts/jarvis-broker.ts",
    "src/app/api/jarvis/voice/route.ts",
    "src/app/jarvis/settings/GoriqVoiceSettings.tsx",
    "src/app/jarvis/voice-output.ts"
  ],
  "test_refs": [
    "tests/goriq-local-tts.test.ts",
    "tests/goriq-daily-driver-conversation.test.mjs"
  ],
  "evidence_refs": [],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "AivisSpeech Engine primary / VOICEVOX fallback, engine discovery, usage-terms presence gate, 8–12 bounded voice catalog, preview and rate/pitch/volume controls are implemented. Real attached voice-model/audio quality and physical-device evidence are still required before VERIFIED.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Run the merged build against an actual local AivisSpeech/VOICEVOX installation and record physical playback/model-license evidence; keep text-only fallback visible when no engine is present.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-010

```json
{
  "id": "UI-010",
  "title": "Accent Colorは独立設定",
  "description": "Accent Colorは独立設定。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/settings/JarvisLocalSettings.tsx",
    "src/app/jarvis/ui-preferences.ts",
    "src/app/jarvis/themes.css",
    "src/app/jarvis/JarvisPrimaryShell.tsx"
  ],
  "test_refs": [
    "tests/jarvis-p5-primary-shell.test.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Tests inspect source contracts; independent change/reload behavior and physical acceptance remain unobserved.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify accent edits preserve theme/persona and survive reload.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-011

```json
{
  "id": "UI-011",
  "title": "Layoutは独立設定",
  "description": "LayoutはTheme/Persona/Voice/Colorから独立設定。さらにOwnerの画面デザインごと・screenごとに配置を保存し、そのデザインへ戻した時は前回配置を復元する。画面デザイン切替は表示/配置だけを変え、Goal/Task/data/authorityは変えない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/screen-layout-profiles.ts",
    "src/app/jarvis/settings/JarvisScreenLayoutProfiles.tsx",
    "src/app/jarvis/settings/GoriqThemeSettings.tsx"
  ],
  "test_refs": [
    "tests/jarvis-screen-layout-profiles.test.ts",
    "tests/goriq-owner-ui.test.ts"
  ],
  "evidence_refs": [],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Per-design + per-screen layout persistence, legacy migration, restore and reset are implemented in browser-local state. Physical/touch acceptance is still required before VERIFIED.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Physically verify switching among representative screen designs restores each saved layout and does not mutate Goal/Task/authority state.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-012

```json
{
  "id": "UI-012",
  "title": "Widget drag/move",
  "description": "Widget drag/move。通常時は誤移動させず、長押しまたはSettingsの「画面の配置を変更」から明示的にlayout edit modeへ入り、そのmode中だけdrag/moveを許可する。Touchでは誤操作防止の意図確認を挟める。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisHomeLayoutEditor.tsx",
    "src/jarvis/home-widget-layout.ts",
    "src/app/jarvis/settings/JarvisScreenLayoutProfiles.tsx"
  ],
  "test_refs": [
    "tests/jarvis-home-widget-layout.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Editor has no production caller in src; required deliberate edit-mode/long-press entry and normal-mode immobility are not established.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Reconnect the existing editor and verify intentional entry plus normal-mode immobility.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-013

```json
{
  "id": "UI-013",
  "title": "Widget resize",
  "description": "Widget resize。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisHomeLayoutEditor.tsx",
    "src/jarvis/home-widget-layout.ts",
    "src/app/jarvis/widget-layout.css"
  ],
  "test_refs": [
    "tests/jarvis-home-widget-layout.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Editor is not mounted by production code, so reachable resizing and persistence are unproven.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Reuse and reconnect the existing size controls, then verify actual layout persistence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-014

```json
{
  "id": "UI-014",
  "title": "Widget hide/show",
  "description": "Widget hide/show。Ownerが補助情報を非表示/再表示できる一方、新規開発・Project/Task・判断待ち・Node/Device・Settingsなど主要capabilityへの到達手段は完全には消せない。デザイン変更やhide/showで実行中Goalのstateを変えない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisHomeLayoutEditor.tsx",
    "src/jarvis/home-widget-layout.ts",
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/jarvis/more/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-home-widget-layout.test.ts",
    "tests/jarvis-p5-primary-shell.test.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Disconnected editor prevents delivered hide/restore; expanded primary-navigation and Goal invariants need integration evidence.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Reconnect hide/restore and verify navigation and Goal-state preservation.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-015

```json
{
  "id": "UI-015",
  "title": "Layout preset",
  "description": "Layout preset。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/settings/JarvisLocalSettings.tsx",
    "src/app/jarvis/ui-preferences.ts",
    "src/app/jarvis/layout-modes.css",
    "src/app/jarvis/layout.tsx",
    "src/jarvis/home-widget-layout.ts"
  ],
  "test_refs": [
    "tests/jarvis-p5-layout-modes.test.ts",
    "tests/jarvis-home-widget-history.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Widget preset editor is disconnected. Generic layout preset behavior exists, but the audit conservatively retains PARTIAL until widget-layout scope and delivery are covered.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify mounted common presets and reconnect existing widget presets with the editor.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-016

```json
{
  "id": "UI-016",
  "title": "Screen別Layout profile",
  "description": "Screen別Layout profile。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/screen-layout-profiles.ts",
    "src/app/jarvis/settings/JarvisScreenLayoutProfiles.tsx",
    "src/app/jarvis/settings/page.tsx",
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/jarvis/screen-layout-profiles.css"
  ],
  "test_refs": [
    "tests/jarvis-screen-layout-profiles.test.ts",
    "tests/jarvis-p5-layout-modes.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Route/design switching, persistence interaction and physical acceptance remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Observe actual route/design switching and profile persistence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-017

```json
{
  "id": "UI-017",
  "title": "Undo",
  "description": "Undo。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/home-widget-history.ts",
    "src/app/jarvis/JarvisHomeLayoutEditor.tsx"
  ],
  "test_refs": [
    "tests/jarvis-home-widget-history.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Editor has no production caller; history is in-memory per editor mount, and screen-profile Settings has no Undo path.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Reconnect existing Undo controls and verify a user-reachable restoration.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-018

```json
{
  "id": "UI-018",
  "title": "Redo",
  "description": "Redo。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/home-widget-history.ts",
    "src/app/jarvis/JarvisHomeLayoutEditor.tsx"
  ],
  "test_refs": [
    "tests/jarvis-home-widget-history.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Disconnected editor prevents demonstrated user-reachable Redo.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Reconnect and verify change, Undo, Redo and new-change invalidation.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-019

```json
{
  "id": "UI-019",
  "title": "Reset / 初期配置に戻す",
  "description": "Reset。画面デザインごとの配置を安全に「初期配置に戻す」操作を提供する。配置変更のUndo/Redoとは別に明示し、Goal/Task/data/権限はresetしない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/settings/JarvisScreenLayoutProfiles.tsx",
    "src/app/jarvis/screen-layout-profiles.ts",
    "src/app/jarvis/settings/page.tsx",
    "src/app/jarvis/JarvisHomeLayoutEditor.tsx",
    "src/jarvis/home-widget-layout.ts"
  ],
  "test_refs": [
    "tests/jarvis-screen-layout-profiles.test.ts",
    "tests/jarvis-home-widget-history.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Widget placement reset is in a disconnected editor with a global storage key; complete per-design reset and unrelated-data preservation are unproven.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Preserve current screen-profile reset, reconnect and scope widget reset per design, then test preservation.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-020

```json
{
  "id": "UI-020",
  "title": "Universal Command / Conversation entry",
  "description": "Universal Command BarをGORIQ全体のcommand/conversation入口として扱う。どの主要画面・どの画面デザインでも会話へ1 actionで入れ、PC/mobileとも「新規開発」を明示的な主要入口として到達可能にする。主要導線としてProject/Task、判断待ち、Node/Device、Settingsへの到達性もデザインで失わない。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/GlobalConversationLauncher.tsx",
    "src/app/CommandChat.tsx",
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/api/command/route.ts",
    "scripts/chatgpt-resident-bridge-lib.mjs"
  ],
  "test_refs": [
    "tests/goriq-daily-driver-conversation.test.mjs",
    "tests/jarvis-p5-primary-shell.test.mjs"
  ],
  "evidence_refs": [],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "System-wide one-action conversation entry, shared GitHub-backed history, current-screen priority context and GORIQ-wide bridge scope are implemented. Physical multi-device acceptance remains pending.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Run PC and smartphone physical acceptance for global conversation entry, visible history, screen-context priority and cross-project/GORIQ-wide questions.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-021

```json
{
  "id": "UI-021",
  "title": "Universal Search",
  "description": "Universal Search。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/command-search.ts",
    "src/app/jarvis/JarvisCommandSearch.tsx",
    "src/app/jarvis/JarvisPrimaryShell.tsx"
  ],
  "test_refs": [
    "tests/jarvis-command-search.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Actual tasks/projects/nodes/history and newer primary routes are not in that seven-item catalogue; broader Universal Search remains incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Extend the existing search across required live entities and current routes, then verify the accepted scope.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-022

```json
{
  "id": "UI-022",
  "title": "Notification Priority",
  "description": "Notification Priority。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/notification-priority.ts",
    "src/app/jarvis/JarvisPriorityNotifications.tsx",
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/api/jarvis/state/route.ts"
  ],
  "test_refs": [
    "tests/jarvis-notification-priority.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Actual UI state/error ordering and physical acceptance are unverified; OS push/configurable delivery are outside this bounded implementation.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify priority ordering and visible errors against actual protected state.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-023

```json
{
  "id": "UI-023",
  "title": "Focus Mode",
  "description": "Focus Mode。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/display-modes.ts",
    "src/app/jarvis/JarvisDisplayModeControls.tsx",
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [
    "tests/jarvis-display-modes.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Rendered screen behavior and physical safety-visibility acceptance remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify Focus mode on actual screens while keeping takeover and alerts visible.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-024

```json
{
  "id": "UI-024",
  "title": "Distance Mode",
  "description": "Distance Mode。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/display-modes.ts",
    "src/app/jarvis/JarvisDisplayModeControls.tsx",
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [
    "tests/jarvis-display-modes.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "CSS existence does not establish usability at physical viewing distances or on all devices.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Collect actual distance/device usability evidence for the existing mode.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-025

```json
{
  "id": "UI-025",
  "title": "3〜5m離れて見える拡大UI",
  "description": "3〜5m離れて見える拡大UI。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "現行JARVIS UIに当該製品機能を未発見。P5で実装と操作検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: 3〜5m離れて見える拡大UI。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-026

```json
{
  "id": "UI-026",
  "title": "Mobile Mode / smartphone-specific UX",
  "description": "Mobile Mode。Desktopを縮小するだけにせず、phone専用の縦scroll/片手操作layoutを使う。Bottom navigationの基本は「ホーム / プロジェクト / 新規開発 / 判断待ち / その他」とし、global conversation/voiceを1 actionで呼び出せる。Project詳細はGoal→current state→next action→running tasks→recent historyを優先し、判断待ちは短いlarge-card操作にする。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/jarvis/shell.css",
    "src/app/jarvis/GlobalConversationLauncher.tsx",
    "src/app/jarvis/decisions/page.tsx",
    "src/app/jarvis/more/page.tsx"
  ],
  "test_refs": [
    "tests/goriq-owner-ui.test.ts",
    "tests/goriq-daily-driver-conversation.test.mjs",
    "tests/jarvis-p5-primary-shell.test.mjs"
  ],
  "evidence_refs": [],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Five-item smartphone bottom navigation, one-hand global conversation entry and dedicated decision/more routes are implemented. Real-device visual/touch acceptance remains pending.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Run smartphone physical acceptance at representative widths for bottom navigation, decision cards, conversation drawer and no-overflow behavior.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-027

```json
{
  "id": "UI-027",
  "title": "Adaptive Layout / 35-design mobile rendition",
  "description": "Adaptive Layout。各画面デザインはdesktop gridを単純縮小せず、同じ世界観をphone/tablet用layoutへ変換する。35個すべての画面デザインで機能同等性を保ち、touchのlayout編集は意図的なedit modeに限定する。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Responsive/adaptive foundations exist, but all 35 owner-approved design slots do not yet have verified mobile-appropriate renditions.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "35 designそれぞれにmobile rendition rulesを定義し、主要フロー・no-overflow・touch誤操作防止を実機検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### UI-028

```json
{
  "id": "UI-028",
  "title": "Privacy Mode",
  "description": "Privacy Mode。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisDisplayModeControls.tsx",
    "src/app/jarvis/display-modes.ts",
    "src/app/jarvis/jarvis.css",
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/RemoteAssistMultiView.tsx",
    "src/app/jarvis/enroll/OwnerInvitationPanel.tsx",
    "src/app/jarvis/enroll/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-display-modes.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Current invitation URL input and provisioning QR are outside the examined privacy selectors; rendered sensitive-panel coverage is incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Extend the existing masking to current enrollment displays and verify rendered coverage.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-029

```json
{
  "id": "UI-029",
  "title": "Sensitive panel blackout",
  "description": "Sensitive panel blackout。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "現行JARVIS UIに当該製品機能を未発見。P5で実装と操作検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Sensitive panel blackout。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-030

```json
{
  "id": "UI-030",
  "title": "Kiosk/Read-only Mode",
  "description": "Kiosk/Read-only Mode。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/operation-mode.ts",
    "src/app/jarvis/JarvisReadOnlyBoundary.tsx",
    "src/app/jarvis/operation-mode.css",
    "src/app/jarvis/JarvisPrimaryShell.tsx",
    "src/app/jarvis/GlobalConversationLauncher.tsx",
    "src/app/CommandChat.tsx"
  ],
  "test_refs": [
    "tests/jarvis-operation-mode.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "GlobalConversationLauncher is outside the boundary and enables CommandChat's POST /api/command path; full read-only UI behavior is incomplete. Backend authorization is separate.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Cover global conversation mutations and test all currently mounted action surfaces.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-031

```json
{
  "id": "UI-031",
  "title": "Accessibility",
  "description": "Accessibility。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Accessibility。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-032

```json
{
  "id": "UI-032",
  "title": "Keyboard navigation",
  "description": "Keyboard navigation。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Keyboard navigation。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-033

```json
{
  "id": "UI-033",
  "title": "Captions",
  "description": "Captions。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "現行JARVIS UIに当該製品機能を未発見。P5で実装と操作検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Captions。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-034

```json
{
  "id": "UI-034",
  "title": "Offline indicator",
  "description": "Offline indicator。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Offline indicator。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-035

```json
{
  "id": "UI-035",
  "title": "Reconnecting indicator",
  "description": "Reconnecting indicator。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "現行JARVIS UIに当該製品機能を未発見。P5で実装と操作検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Reconnecting indicator。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-036

```json
{
  "id": "UI-036",
  "title": "Syncing indicator",
  "description": "Syncing indicator。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "現行JARVIS UIに当該製品機能を未発見。P5で実装と操作検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Syncing indicator。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-037

```json
{
  "id": "UI-037",
  "title": "Device Live View統合",
  "description": "Device Live View統合。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css",
    "src/app/api/jarvis/remote/route.ts",
    "src/jarvis/remote-assist.ts"
  ],
  "test_refs": [
    "tests/jarvis-remote-assist-console.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "Android screenshot/inputとsession UI実装済み。PC transport、browser/API統合と実機操作Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### UI-038

```json
{
  "id": "UI-038",
  "title": "Japanese-first UI",
  "description": "Japanese-first UI。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/jarvis.css"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P5: Japanese-first UI。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-001

```json
{
  "id": "INT-001",
  "title": "Voice command / system-wide voice conversation",
  "description": "Voice command。音声は新規開発専用ではなく、GORIQの全主要画面から呼べるsystem-wide conversation inputとする。認識した発話は送信前/送信後にvisible textとして扱い、Voice Human Gate等の既存authorityを一切迂回しない。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/CommandChat.tsx",
    "src/app/jarvis/GlobalConversationLauncher.tsx",
    "src/app/jarvis/mobile/voice/MobileVoiceCommander.tsx",
    "src/app/api/command/route.ts",
    "src/app/api/jarvis/voice/route.ts"
  ],
  "test_refs": [
    "tests/goriq-daily-driver-conversation.test.mjs",
    "tests/jarvis-p6-voice-input.test.ts",
    "tests/goriq-local-tts.test.ts"
  ],
  "evidence_refs": [],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "All primary screens can open the same visible conversation; browser speech recognition writes into the normal visible transcript and voice-originated AI replies use the selected local TTS path when available. Physical microphone/TTS acceptance is pending.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify microphone recognition, editable visible transcript, shared history and local voice reply on a physical phone and PC without bypassing Human Gate.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### INT-002

```json
{
  "id": "INT-002",
  "title": "Text command",
  "description": "Text command。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "URL task入力のみ。任意Goalを同一conversationで扱うtext commandの統合は未証明。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Text command。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-003

```json
{
  "id": "INT-003",
  "title": "Touch",
  "description": "Touch。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "src/app/jarvis/mobile/MobileCommander.tsx"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Touch操作UIあり。全主要フローのモバイル実機検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Touch。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-004

```json
{
  "id": "INT-004",
  "title": "Voice/text同一conversation context + visible transcript",
  "description": "Voice/textは同一conversation contextと履歴を共有する。Voice inputはdefaultでvoice response、text inputはdefaultでtext responseとし、Owner設定でoverride可能。Owner発話の文字起こしとAI返答はhidden storageだけでなく通常の会話履歴に見える形で残し、modeを切り替えてもcontextを失わない。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/CommandChat.tsx",
    "src/app/api/conversations/route.ts",
    "src/app/jarvis/GlobalConversationLauncher.tsx"
  ],
  "test_refs": [
    "tests/goriq-daily-driver-conversation.test.mjs",
    "tests/jarvis-p6-voice-input.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "No response-modality override or seamless restored-session/mode continuity is established.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify transcript persistence, mode switches, reply defaults and owner override on actual devices.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### INT-005

```json
{
  "id": "INT-005",
  "title": "Screen-context + GORIQ-wide context「これ」",
  "description": "「これ」等のscreen-context referenceでは現在画面/Projectを高優先contextとして使うが、それを検索境界にはしない。Owner権限内のGORIQ-wide Goal/Project/Task/Decision/Node/Log/History/Settings stateへ質問でき、command対象が一意ならそのauthority内で操作する。曖昧な変更指示だけ最小限のclarificationを求める。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/GlobalConversationLauncher.tsx",
    "src/app/CommandChat.tsx",
    "src/app/api/command/route.ts",
    "scripts/chatgpt-resident-bridge-lib.mjs",
    "src/app/jarvis/mobile/context-reference.ts"
  ],
  "test_refs": [
    "tests/goriq-daily-driver-conversation.test.mjs",
    "tests/jarvis-p6-voice-input.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Path metadata and prompt wording do not establish retrieval over every GORIQ entity, unique-target actions or minimal clarification.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify cross-entity retrieval and safe unique-target action scenarios using existing context plumbing.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### INT-006

```json
{
  "id": "INT-006",
  "title": "Screen-context reference「さっきのやつ」",
  "description": "Screen-context reference「さっきのやつ」。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/mobile/context-reference.ts",
    "src/app/jarvis/mobile/voice/MobileVoiceCommander.tsx"
  ],
  "test_refs": [
    "tests/jarvis-p6-voice-input.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "General screen/global-conversation reference semantics and the former text-command history path are not established.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Retain bounded history behavior and verify broader screen references and physical use.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-007

```json
{
  "id": "INT-007",
  "title": "Screen-context reference「2番目」",
  "description": "Screen-context reference「2番目」。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/mobile/context-reference.ts",
    "src/app/jarvis/mobile/voice/MobileVoiceCommander.tsx"
  ],
  "test_refs": [
    "tests/jarvis-p6-voice-input.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Command-history ordinals do not establish current-screen entity/list references across GORIQ.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify actual screen-list references before broadening the implementation claim.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-008

```json
{
  "id": "INT-008",
  "title": "Local-first TTS engine / Voice Persona",
  "description": "Voice Personaと音声engine authorityを分離する。標準TTS engineはAivisSpeech Engine、fallbackはVOICEVOX Engineとし、local-firstで動作するreplaceable engine abstractionを持つ。利用不能時に有料providerや外部data egressへ黙ってfallbackしない。各voice modelのlicenseを確認し、engine/model unavailableはfail-visibleにする。Voice selection、Persona、Speech styleは独立設定。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/local-tts.ts",
    "src/app/api/jarvis/voice/route.ts",
    "scripts/jarvis-broker.ts",
    "src/app/jarvis/settings/GoriqVoiceSettings.tsx",
    "src/app/jarvis/voice-output.ts"
  ],
  "test_refs": [
    "tests/goriq-local-tts.test.ts",
    "tests/goriq-daily-driver-conversation.test.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Terms availability checks only a nonempty policy value; requested missing voice can select another candidate; synthesis-failure fallback, redirect confinement and actual engine/model acceptance remain unproven.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify model terms and explicit fallback behavior, constrain local egress and collect actual engine/model evidence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### INT-009

```json
{
  "id": "INT-009",
  "title": "Speech style",
  "description": "Speech style。Voice engine/voice selection/personaとは独立し、少なくともstandard/brief/formal等の返答styleを保存できる。Speech rate/pitch/volumeはVoice settingsとして別管理し、style変更でcommand parsing、priority、permission、Human Gateを変えない。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/mobile/voice/SpeechPersonaStylePanel.tsx",
    "src/app/jarvis/mobile/voice/speech-policy.ts",
    "src/app/jarvis/settings/GoriqVoiceSettings.tsx",
    "src/app/jarvis/voice-output.ts",
    "src/app/CommandChat.tsx"
  ],
  "test_refs": [
    "tests/jarvis-p6-speech-persona-style.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Shared AI replies bypass the saved speech style; normalization/source tests do not prove full-reply style or reload behavior.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Apply and verify the saved style on intended reply paths while preserving authority boundaries.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### INT-010

```json
{
  "id": "INT-010",
  "title": "Barge-in",
  "description": "Barge-in。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Barge-in。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-011

```json
{
  "id": "INT-011",
  "title": "AI音声を途中で遮れる",
  "description": "AI音声を途中で遮れる。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: AI音声を途中で遮れる。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-012

```json
{
  "id": "INT-012",
  "title": "Push-to-talk",
  "description": "Push-to-talk。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Push-to-talk。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-013

```json
{
  "id": "INT-013",
  "title": "Mute",
  "description": "Mute。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Mute。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-014

```json
{
  "id": "INT-014",
  "title": "Caption",
  "description": "Caption。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Caption。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-015

```json
{
  "id": "INT-015",
  "title": "Quiet Hours",
  "description": "Quiet Hours。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Quiet Hours。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-016

```json
{
  "id": "INT-016",
  "title": "Priority speech queue",
  "description": "Priority speech queue。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Priority speech queue。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### INT-017

```json
{
  "id": "INT-017",
  "title": "Voice Human Gate",
  "description": "Voice Human Gate。音声でもHuman Gateを突破しない。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/daily-driver-device-command.ts",
    "src/app/jarvis/mobile/voice-command.ts",
    "src/app/jarvis/mobile/voice/MobileVoiceCommander.tsx",
    "src/app/api/command/route.ts"
  ],
  "test_refs": [
    "tests/jarvis-p6-voice-input.test.ts",
    "tests/goriq-daily-driver-device-command.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Integrated voice-origin protected requests and ambiguous approvals still need security/physical acceptance evidence.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify protected requests across actual conversation and worker paths without adding voice-specific authority.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-001

```json
{
  "id": "GEST-001",
  "title": "Camera hand gesture",
  "description": "Camera hand gesture。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/mobile/gesture/CameraGestureCommander.tsx",
    "src/app/jarvis/mobile/gesture/gesture-motion.ts"
  ],
  "test_refs": [
    "tests/jarvis-p6-camera-gesture.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Whole-frame motion detection explicitly does not understand hand shape; full hand gesture recognition and physical false positives remain open.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Define and verify required hand gestures using the existing local capture path.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-002

```json
{
  "id": "GEST-002",
  "title": "Camera active indicator",
  "description": "Camera active indicator。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Camera active indicator。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-003

```json
{
  "id": "GEST-003",
  "title": "可能ならlocal processing",
  "description": "可能ならlocal processing。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: 可能ならlocal processing。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-004

```json
{
  "id": "GEST-004",
  "title": "False gesture protection",
  "description": "False gesture protection。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/mobile/gesture/gesture-motion.ts",
    "src/app/jarvis/mobile/gesture/CameraGestureCommander.tsx"
  ],
  "test_refs": [
    "tests/jarvis-p6-camera-gesture.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Physical lighting/motion false-positive acceptance remains pending.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Measure false positives and confirmation behavior on actual devices.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-005

```json
{
  "id": "GEST-005",
  "title": "重要操作はgestureだけで確定しない",
  "description": "重要操作はgestureだけで確定しない。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: 重要操作はgestureだけで確定しない。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-006

```json
{
  "id": "GEST-006",
  "title": "Smartphone gyro/IMU pointer",
  "description": "Smartphone gyro/IMU pointer。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/mobile/pointer/ImuPointerCommander.tsx",
    "src/app/jarvis/mobile/pointer/imu-pointer.ts",
    "src/app/jarvis/mobile/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-p6-imu-pointer.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Implementation selects local navigation targets, not a remote desktop cursor; physical permission/calibration/stop behavior is unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify the existing local pointer and its fallback on target devices.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-007

```json
{
  "id": "GEST-007",
  "title": "スマホをリモコン化",
  "description": "スマホをリモコン化。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/mobile/MobileCommander.tsx",
    "src/app/api/jarvis/action/route.ts",
    "scripts/jarvis-broker.ts",
    "src/app/jarvis/mobile/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-control-plane.test.ts",
    "tests/jarvis-p6-imu-pointer.test.ts",
    "tests/goriq-daily-driver-device-command.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "Actual smartphone UI to selected device to observed result evidence remains required; local pointer navigation alone does not satisfy this path.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Collect bounded mobile-to-real-device execution and result evidence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GEST-008

```json
{
  "id": "GEST-008",
  "title": "Distance Modeと連動",
  "description": "Distance Modeと連動。",
  "phase": "P6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P6: Distance Modeと連動。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-001

```json
{
  "id": "AUTO-001",
  "title": "One Front Door",
  "description": "One Front Door。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: One Front Door。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-002

```json
{
  "id": "AUTO-002",
  "title": "Goal persistence",
  "description": "Goal persistence。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/compass/store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/compass-store.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Goal persistence。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-003

```json
{
  "id": "AUTO-003",
  "title": "DoD persistence",
  "description": "DoD persistence。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/compass/store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/compass-store.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: DoD persistence。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-004

```json
{
  "id": "AUTO-004",
  "title": "Current State persistence",
  "description": "Current State persistence。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/compass/store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/compass-store.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Current State persistence。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-005

```json
{
  "id": "AUTO-005",
  "title": "Decisions persistence / rationale history",
  "description": "Decisions persistence。Owner/AIが確定した仕様判断、選択肢、採用/不採用、理由、影響、関連Goal/Task、必要な差分をdurableに保持し、後から「なぜこれにしたか」を追跡できる。判断確定後は仕様/Goalへ反映し、待っていた依存Taskだけを正確にresumeする。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/compass/store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/compass-store.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Decision rationale/impact/Goal linkageと依存Task resume evidenceを既存durable stateへ統合・検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### AUTO-006

```json
{
  "id": "AUTO-006",
  "title": "Deliverables persistence",
  "description": "Deliverables persistence。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/compass/store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/compass-store.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Deliverables persistence。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-007

```json
{
  "id": "AUTO-007",
  "title": "Verification persistence",
  "description": "Verification persistence。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/compass/store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/compass-store.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Verification persistence。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-008

```json
{
  "id": "AUTO-008",
  "title": "Next Action persistence",
  "description": "Next Action persistence。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/compass/store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/compass-store.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Next Action persistence。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-009

```json
{
  "id": "AUTO-009",
  "title": "Planner",
  "description": "Planner。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Planner。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-010

```json
{
  "id": "AUTO-010",
  "title": "Resource-aware Capability Router",
  "description": "Capability Routerはrequired capabilityに加えCPU/GPU/RAM、OS固有能力、現在負荷、data locality、network/power/thermal、risk/privacyを評価し、利用可能NodeへTaskを配置する。高速経路喪失時は正しさを維持できる低速経路へ自動fallbackし、独立Taskは可能な範囲で並列化する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/worker-runtime.ts",
    "src/gai/goal-loop-worker-executor.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-goal-loop-worker-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Capability routingとresource modelは存在するが、複数物理Nodeでのresource-aware配置、低速fallback、再配分の統合Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "MacBook+ZBookで負荷/能力差を使う配置とfallbackを実証し、その後Nubiaを追加して3-node再配分を検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-011

```json
{
  "id": "AUTO-011",
  "title": "Dynamic worker selection and automatic rebalancing",
  "description": "Node参加・離脱・復旧・負荷変化のたびに利用可能能力を再評価し、待機Taskと安全に移行可能な実行中Taskを自動再配置する。新規高性能PC追加時は手動topology再構成なしで処理能力を拡張する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/worker-runtime.ts",
    "src/gai/goal-loop-worker-executor.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-goal-loop-worker-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "動的worker選択は部分実装。Node join/leave/returnでの自動rebalancingと新規PC容量拡張の物理Evidenceが不足。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac/ZBook loss-returnでrebalancingを検証し、Nubia参加、将来PC自動追加の順で受入する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-012

```json
{
  "id": "AUTO-012",
  "title": "Dynamic logical role composition across nodes",
  "description": "Coordinator/Executor/Storage/Verifier/Gateway/Owner-Input/Sensor-Edge等のroleを物理端末へ固定せず、verified capability・health・riskに応じて動的構成する。一Nodeが複数roleを持てるがCoordinator消失をGORIQ全停止条件にしない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/dynamic-capability-team.ts",
    "src/orchestrator/team-composer.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/dynamic-multi-agent-runtime.test.ts",
    "tests/dynamic-capability-team.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Agent/role compositionは存在するが、物理Node間でCoordinator等のruntime roleを移動する統合・復旧Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Coordinator/Executor/VerifierをMacBook+ZBook間で移動させ、停止・復旧時のrole再構成を検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-013

```json
{
  "id": "AUTO-013",
  "title": "Child Goal Gate",
  "description": "Child Goal Gate。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/dynamic-capability-team.ts",
    "src/orchestrator/team-composer.ts"
  ],
  "test_refs": [
    "tests/dynamic-multi-agent-runtime.test.ts",
    "tests/dynamic-capability-team.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Child Goal Gate。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-014

```json
{
  "id": "AUTO-014",
  "title": "Context Partitioning",
  "description": "Context Partitioning。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/dynamic-capability-team.ts",
    "src/orchestrator/team-composer.ts"
  ],
  "test_refs": [
    "tests/dynamic-multi-agent-runtime.test.ts",
    "tests/dynamic-capability-team.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Context Partitioning。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-015

```json
{
  "id": "AUTO-015",
  "title": "Executor",
  "description": "Executor。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Executor。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-016

```json
{
  "id": "AUTO-016",
  "title": "Verifier",
  "description": "Verifier。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Verifier。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-017

```json
{
  "id": "AUTO-017",
  "title": "Repair",
  "description": "Repair。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-healing-runtime.ts",
    "src/orchestrator/goal-loop.ts"
  ],
  "test_refs": [
    "tests/gai-self-healing-runtime.test.ts",
    "tests/goal-loop.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Repair。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-018

```json
{
  "id": "AUTO-018",
  "title": "Replan",
  "description": "Replan。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-healing-runtime.ts",
    "src/orchestrator/goal-loop.ts"
  ],
  "test_refs": [
    "tests/gai-self-healing-runtime.test.ts",
    "tests/goal-loop.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Replan。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-019

```json
{
  "id": "AUTO-019",
  "title": "Bounded retry",
  "description": "Bounded retry。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-healing-runtime.ts",
    "src/orchestrator/goal-loop.ts"
  ],
  "test_refs": [
    "tests/gai-self-healing-runtime.test.ts",
    "tests/goal-loop.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Bounded retry。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-020

```json
{
  "id": "AUTO-020",
  "title": "Failure classification",
  "description": "Failure classification。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-healing-runtime.ts",
    "src/orchestrator/goal-loop.ts"
  ],
  "test_refs": [
    "tests/gai-self-healing-runtime.test.ts",
    "tests/goal-loop.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Failure classification。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-021

```json
{
  "id": "AUTO-021",
  "title": "Ordinary LOW/MEDIUM auto-continue",
  "description": "Ordinary LOW/MEDIUM auto-continue。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Ordinary LOW/MEDIUM auto-continue。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-022

```json
{
  "id": "AUTO-022",
  "title": "Only genuine Human Gate interrupts; dependency-only pause",
  "description": "Only genuine Human Gate interrupts。判断待ち/Human Gateが発生してもProject全体を一律停止せず、その判断に依存するTask/closureだけをPAUSED/WAITINGにし、無関係なsafe workは自動継続する。判断が全体architecture等へ波及する時だけ必要範囲を広く止め、解決後は影響Taskのみresumeする。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Dependency-aware pause/resume、unrelated safe work continuation、wide-impact判定を統合/physical scenarioで検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### AUTO-023

```json
{
  "id": "AUTO-023",
  "title": "Restart resume",
  "description": "Restart resume。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Restart resume。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-024

```json
{
  "id": "AUTO-024",
  "title": "Offline resume",
  "description": "Offline resume。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Offline resume。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-025

```json
{
  "id": "AUTO-025",
  "title": "Reconnect resume",
  "description": "Reconnect resume。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Reconnect resume。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-026

```json
{
  "id": "AUTO-026",
  "title": "Verified completion only",
  "description": "Verified completion only。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Verified completion only。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-027

```json
{
  "id": "AUTO-027",
  "title": "Skill creation from verified evidence only",
  "description": "Skill creation from verified evidence only。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/skill-library.ts",
    "src/gai/governed-skill-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase12-skill-system.test.ts",
    "src/gai/governed-skill-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Skill creation from verified evidence only。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-028

```json
{
  "id": "AUTO-028",
  "title": "Self-improvement proposal",
  "description": "Self-improvement proposal。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Self-improvement proposal。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-029

```json
{
  "id": "AUTO-029",
  "title": "Sandbox before promotion",
  "description": "Sandbox before promotion。 ADR 0013のsimulation/dry-runおよびcanary executionを経て昇格する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Sandbox before promotion。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-030

```json
{
  "id": "AUTO-030",
  "title": "Regression test",
  "description": "Regression test。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Regression test。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### AUTO-031

```json
{
  "id": "AUTO-031",
  "title": "Known-good rollback",
  "description": "Known-good rollback。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Known-good rollback。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-001

```json
{
  "id": "MEM-001",
  "title": "Working Memory",
  "description": "Working Memory。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts",
    "tests/gai-memory-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Working Memory。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-002

```json
{
  "id": "MEM-002",
  "title": "Episodic Memory",
  "description": "Episodic Memory。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts",
    "tests/gai-memory-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Episodic Memory。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-003

```json
{
  "id": "MEM-003",
  "title": "Semantic Memory",
  "description": "Semantic Memory。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts",
    "tests/gai-memory-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Semantic Memory。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-004

```json
{
  "id": "MEM-004",
  "title": "Procedural Memory",
  "description": "Procedural Memory。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts",
    "tests/gai-memory-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Procedural Memory。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-005

```json
{
  "id": "MEM-005",
  "title": "Memory provenance",
  "description": "Memory provenance。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts",
    "tests/gai-memory-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Memory provenance。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-lessons.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-006

```json
{
  "id": "MEM-006",
  "title": "Offline/local memory availability",
  "description": "Offline/local memory availability。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts",
    "tests/gai-memory-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Offline/local memory availability。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-007

```json
{
  "id": "MEM-007",
  "title": "Reconnect synchronization",
  "description": "Reconnect synchronization。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts",
    "tests/gai-memory-integration.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Reconnect synchronization。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MEM-008

```json
{
  "id": "MEM-008",
  "title": "Verified execution→reusable knowledge",
  "description": "Verified execution→reusable knowledge。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/skill-library.ts",
    "src/gai/governed-skill-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase12-skill-system.test.ts",
    "src/gai/governed-skill-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Verified execution→reusable knowledge。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-001

```json
{
  "id": "OFF-001",
  "title": "Networkを生存条件にしない",
  "description": "Networkを生存条件にしない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Networkを生存条件にしない。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-002

```json
{
  "id": "OFF-002",
  "title": "Local-capable workはOffline中も実行",
  "description": "Local-capable workはOffline中も実行。 ADR 0013のoffline data pack/local model managerを含み、モデル容量がない場合は実行可能と偽らない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Local-capable workはOffline中も実行。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-003

```json
{
  "id": "OFF-003",
  "title": "代替不能TaskだけをWAITING_FOR_CONNECTIVITY/CAPABILITYにする",
  "description": "Onlineまたは特定Node/OS/Device capabilityが真に必要なTaskだけをdurable waiting状態へ置く。高速経路だけが失われた場合は低速fallbackを評価し、無関係なlocal-capable Taskは継続する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "WAITING_FOR_CONNECTIVITY基盤はあるが、missing capabilityと性能低下を区別したfallback/waiting判定の物理Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac/ZBook停止テストでfallback可能TaskとPINNED Taskを分離し、無関係Task継続を実証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-004

```json
{
  "id": "OFF-004",
  "title": "Persistent queue",
  "description": "Persistent queue。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Persistent queue。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-005

```json
{
  "id": "OFF-005",
  "title": "Checkpoint + Task Migration Class",
  "description": "Durable checkpointを保持し、各TaskをMIGRATABLE / RESTARTABLE / PINNED / SIDE_EFFECTINGに分類する。移行不能Taskを移行可能と偽らず、migration classに応じてcheckpoint継続、再実行、待機、side-effect保護を選ぶ。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Checkpoint基盤は存在するが、4種migration classとNode failover時の運用統合は未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Task migration class contractを既存durable runtimeへ統合し、各classの停止/復旧テストを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-006

```json
{
  "id": "OFF-006",
  "title": "Resume / migrate / restart according to durable ownership",
  "description": "Node停止時にdurable checkpointとmigration classを読み、別Nodeで安全ならresume/migrate/restartする。復旧後の旧Nodeは現所有権を再確認し、古い実行を継続しない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Resumeは部分実装。cross-node migration/restart、復旧Nodeのstale ownership拒否が未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "MacBook↔ZBookでMIGRATABLE/RESTARTABLE Taskの引継ぎと復旧後stale execution拒否を実機検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-007

```json
{
  "id": "OFF-007",
  "title": "Idempotency",
  "description": "Idempotency。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Idempotency。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-008

```json
{
  "id": "OFF-008",
  "title": "Lease / execution ownership / epoch / fencing token / duplicate prevention",
  "description": "各TaskはTask ID、idempotency key、current execution owner、lease expiry、execution epoch、fencing token、checkpoint/result versionを保持する。Ownership移動時はepoch/tokenを進め、旧Nodeの遅延結果・二重反映・二重side effectを拒否する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Lease/idempotencyは部分実装。execution epoch/fencing tokenを含むsplit-brain防止とside-effect ownershipの実機Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "通信断中の二重所有を注入し、古いepoch/token結果が拒否される自動/実機テストを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-009

```json
{
  "id": "OFF-009",
  "title": "Partition delta sync for Task/Result/State/Evidence/Memory/Learning",
  "description": "別拠点または通信断で各Node/partitionが独立稼働した後、再接続時にGoal/Task/checkpoint/result/state/evidence/artifact reference/memory/verified learning/capability差分を同期する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Sync Engineは存在するが、複数物理Nodeのpartition独立稼働と広い状態差分syncのRECOVERY/PHYSICAL Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac/ZBookを意図的にpartitionし、独立進行→再接続→差分同期→再検証を実機で行う。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-010

```json
{
  "id": "OFF-010",
  "title": "Causal conflict resolution after node partitions",
  "description": "再接続時の競合はnaive timestamp/LWWで決めず、execution ownership、epoch/fencing token、causal/version metadata、verification evidenceを使って解決する。安全に解決できない競合はfail-visibleとする。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Conflict resolverは存在するが、execution epoch/fencingを含む分散競合解決の物理Evidenceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "同一Goalのpartition競合fixtureと実機scenarioを作り、安全な自動解決とfail-visible分岐を検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-011

```json
{
  "id": "OFF-011",
  "title": "Critical stateでnaive last-write-wins禁止",
  "description": "Critical stateでnaive last-write-wins禁止。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P7: Critical stateでnaive last-write-wins禁止。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OFF-012

```json
{
  "id": "OFF-012",
  "title": "Real physical node-loss / offline / recovery matrix",
  "description": "MacBook停止、ZBook停止、通信断、same-LAN継続、途中復旧、両方復旧、再同期、競合、処理再配分、Nubia join/loss/return、新規PC追加を自動テストと実機テストで検証し証拠を残す。Android 38台はNubia canary後の後続Fleet受入とする。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "個別offlineテストは存在するが、distributed node-loss/recovery matrix全体の実機Evidenceは未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac安定化完了後にMacBook+ZBookを最小distributed acceptanceとし、Nubia、新規PC、後日Android38台の順で拡張する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-001

```json
{
  "id": "SEC-001",
  "title": "Owner Authentication",
  "description": "Owner Authentication。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/app/owner-auth.ts",
    "src/app/api/jarvis/broker.ts"
  ],
  "test_refs": [
    "tests/owner-auth.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Owner Authentication。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-002

```json
{
  "id": "SEC-002",
  "title": "Session Control",
  "description": "Session Control。 ADR 0013のsecrets managerとRBAC/node policyを維持する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/app/owner-auth.ts",
    "src/app/api/jarvis/broker.ts"
  ],
  "test_refs": [
    "tests/owner-auth.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Session Control。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-003

```json
{
  "id": "SEC-003",
  "title": "Signed Worker Request",
  "description": "Signed Worker Request。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-auth-ecdsa.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Signed Worker Request。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-004

```json
{
  "id": "SEC-004",
  "title": "Signed Result",
  "description": "Signed Result。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-auth-ecdsa.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Signed Result。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-005

```json
{
  "id": "SEC-005",
  "title": "Nonce protection",
  "description": "Nonce protection。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-auth-ecdsa.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Nonce protection。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-006

```json
{
  "id": "SEC-006",
  "title": "Replay protection",
  "description": "Replay protection。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-auth-ecdsa.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Replay protection。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-007

```json
{
  "id": "SEC-007",
  "title": "Clock/stale request protection",
  "description": "Clock/stale request protection。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-worker-auth-ecdsa.test.ts",
    "tests/jarvis-enrollment-security.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Clock/stale request protection。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-008

```json
{
  "id": "SEC-008",
  "title": "Device Allowlist",
  "description": "Device Allowlist。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-gateway.ts",
    "src/jarvis/policy-engine.ts",
    "src/gai/device-capability-runtime.ts"
  ],
  "test_refs": [
    "tests/jarvis-enrollment-security.test.ts",
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Device Allowlist。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-009

```json
{
  "id": "SEC-009",
  "title": "Capability authorization",
  "description": "Capability authorization。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-gateway.ts",
    "src/jarvis/policy-engine.ts",
    "src/gai/device-capability-runtime.ts"
  ],
  "test_refs": [
    "tests/jarvis-enrollment-security.test.ts",
    "tests/gai-device-capability-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Capability authorization。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-010

```json
{
  "id": "SEC-010",
  "title": "Private ingress only",
  "description": "Private ingress only。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "scripts/jarvis-remote-access-lib.mjs",
    "scripts/jarvis-remote-gateway.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-managed-process.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md"
  ],
  "status": "PARTIAL",
  "blocker": "子Issue #683でWindows spawn/backoffとprivate-ingress判定を修正。Tailscale/OS startup・cellular/実機復旧Evidenceは未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P1/P2: Windows非対話起動・battery policy診断を完成し、OS/account gate準備と実機接続・復旧Evidenceを取得する。独立するP3以降のソフトウェア作業を継続。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-011

```json
{
  "id": "SEC-011",
  "title": "No secrets in repo",
  "description": "No secrets in repo。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "scripts/jarvis-secret-audit.mjs",
    "scripts/jarvis-production-config.mjs",
    "src/jarvis/pc-runtime-refresh.ts"
  ],
  "test_refs": [
    "tests/jarvis-sec011-no-secrets-repo.test.mjs",
    "tests/jarvis-secret-audit.test.mjs",
    "scripts/jarvis-production-config.test.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Scanner covers selected extensions/directories/size bounds and excludes Git history; it cannot prove no secrets across all possible storage.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Record current defined-scope security results and separately evaluate excluded surfaces without exposing secret values.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-012

```json
{
  "id": "SEC-012",
  "title": "No secrets in logs",
  "description": "No secrets in logs。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "現在のscope全体に対する秘密情報・ログ漏洩監査証拠が未収集。秘密の値を出力せず検査する。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: No secrets in logs。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-013

```json
{
  "id": "SEC-013",
  "title": "No silent paid API",
  "description": "No silent paid API。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts",
    "src/orchestrator/goal-loop.ts"
  ],
  "test_refs": [
    "tests/goal-loop-delegated-approval.test.ts",
    "tests/jarvis-v1-foundation.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: No silent paid API。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-014

```json
{
  "id": "SEC-014",
  "title": "Human Gate: payment/purchase/billing/contract/permission changes/credentials/tokens/security weakening/destructive deletion/irreversible action/governance changes/protected external publication/protected production action",
  "description": "Human Gate: payment/purchase/billing/contract/permission changes/credentials/tokens/security weakening/destructive deletion/irreversible action/governance changes/protected external publication/protected production action。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts",
    "src/orchestrator/goal-loop.ts"
  ],
  "test_refs": [
    "tests/goal-loop-delegated-approval.test.ts",
    "tests/jarvis-v1-foundation.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Human Gate: payment/purchase/billing/contract/permission changes/credentials/tokens/security weakening/destructive deletion/irreversible action/governance changes/protected external publication/protected production action。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-015

```json
{
  "id": "SEC-015",
  "title": "Human Takeover audit",
  "description": "Human Takeover audit。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/human-takeover.ts",
    "src/app/jarvis/JarvisConsole.tsx",
    "src/jarvis/control-plane.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts",
    "tests/jarvis-remote-assist-console.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "nodeIdとserialの完全一致時だけUI連携。再観測・異なるidentityの正式mapping・実機failure/takeover/resume未検証。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-016

```json
{
  "id": "SEC-016",
  "title": "Remote Assist audit",
  "description": "Remote Assist audit。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/human-takeover.ts",
    "src/jarvis/remote-assist-audit.ts",
    "src/jarvis/remote-assist.ts",
    "src/app/api/jarvis/remote/route.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts",
    "tests/jarvis-remote-assist-audit.test.ts",
    "tests/jarvis-remote-assist-session.test.ts"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-p3-reconciliation.md"
  ],
  "status": "PARTIAL",
  "blocker": "永続JSONL監査とprivacy filteringあり。録画開始監査の失敗時にcaptureが先行する問題、API negative coverageが残る。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "録画の監査・停止/期限境界を修正し、残るplatform/統合/実機Evidenceを取得。詳細: docs/audit/jarvis-p3-reconciliation.md",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-017

```json
{
  "id": "SEC-017",
  "title": "Privacy Blackout",
  "description": "Privacy Blackout。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "JARVIS sensitive panel blackout未実装。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Privacy Blackout。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-018

```json
{
  "id": "SEC-018",
  "title": "Threat Model",
  "description": "Threat Model。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "docs/architecture/phase20-security-invariant.md"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "既存security invariantに加えprivate ingress/fleet/assistの具体的threat modelが必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Threat Model。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### SEC-019

```json
{
  "id": "SEC-019",
  "title": "Negative Security Tests",
  "description": "Negative Security Tests。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts",
    "src/jarvis/worker-auth.ts",
    "src/app/owner-auth.ts"
  ],
  "test_refs": [
    "tests/owner-auth.test.ts",
    "tests/jarvis-enrollment-security.test.ts",
    "tests/jarvis-worker-auth-ecdsa.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P8: Negative Security Tests。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-001

```json
{
  "id": "OPS-001",
  "title": "Task history",
  "description": "Task history。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Task history。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-002

```json
{
  "id": "OPS-002",
  "title": "Worker history",
  "description": "Worker history。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Worker history。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-003

```json
{
  "id": "OPS-003",
  "title": "Verification history",
  "description": "Verification history。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Verification history。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-004

```json
{
  "id": "OPS-004",
  "title": "Failure history",
  "description": "Failure history。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Failure history。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-005

```json
{
  "id": "OPS-005",
  "title": "Recovery history",
  "description": "Recovery history。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts",
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts",
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Recovery history。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-006

```json
{
  "id": "OPS-006",
  "title": "Connectivity status",
  "description": "Connectivity status。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-preflight.mjs",
    "scripts/jarvis-power-recovery-check.mjs"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Connectivity status。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-007

```json
{
  "id": "OPS-007",
  "title": "Power status where available",
  "description": "Power status where available。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/gai/world-resource-collector.ts",
    "src/gai/world-resource-model.ts"
  ],
  "test_refs": [
    "tests/gai-world-resource-model.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Power status where available。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-008

```json
{
  "id": "OPS-008",
  "title": "Self Diagnostics: Tailscale disconnected/build missing/worker missing/host down/Broker down/Gateway down/auth missing/Device permission missing/firmware gate/Human Gate pendingを具体表示",
  "description": "Self Diagnostics: Tailscale disconnected/build missing/worker missing/host down/Broker down/Gateway down/auth missing/Device permission missing/firmware gate/Human Gate pendingを具体表示。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-preflight.mjs",
    "scripts/jarvis-power-recovery-check.mjs",
    "scripts/jarvis-remote-access-lib.mjs",
    "scripts/inspect-jarvis-startup-windows.ps1",
    "scripts/jarvis-power-recovery-lib.mjs"
  ],
  "test_refs": [
    "scripts/jarvis-managed-process.test.mjs",
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-power-recovery.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md",
    "docs/audit/jarvis-windows-unattended.md"
  ],
  "status": "PARTIAL",
  "blocker": "#685 adds strict read-only owner/task/action/battery readiness. Current machine is not ready; physical reboot, credential validity and AC recovery remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Prepare the one-time owner Task Scheduler gate; continue independent P3 software work, then collect actual reboot/network/power evidence.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/release-ops.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-009

```json
{
  "id": "OPS-009",
  "title": "Recovery Dashboard",
  "description": "Recovery Dashboard。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-preflight.mjs",
    "scripts/jarvis-power-recovery-check.mjs"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Recovery Dashboard。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-010

```json
{
  "id": "OPS-010",
  "title": "Automatic startup",
  "description": "Automatic startup。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "scripts/install-jarvis-remote-autostart-windows.ps1",
    "scripts/jarvis-remote-host.mjs",
    "scripts/jarvis-remote-access-lib.mjs",
    "scripts/inspect-jarvis-startup-windows.ps1",
    "scripts/jarvis-power-recovery-lib.mjs",
    "scripts/install-jarvis-production-windows.ps1",
    "scripts/jarvis-windows-install-paths.mjs"
  ],
  "test_refs": [
    "scripts/jarvis-power-recovery.test.mjs",
    "scripts/jarvis-managed-process.test.mjs",
    "scripts/jarvis-remote-access.test.mjs",
    "scripts/jarvis-windows-install-paths.test.mjs"
  ],
  "evidence_refs": [
    "docs/audit/jarvis-zbook-readiness.md",
    "docs/audit/jarvis-windows-unattended.md",
    "docs/evidence/786-native-startup.md"
  ],
  "status": "PARTIAL",
  "blocker": "#786 native session-0 task, two READY Workers and private URL HTTP200 observed after explicitly approved Tailscale unattended setting. Physical reboot/AC-loss/crash recovery remain unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Coordinate actual Windows reboot and remote/network/crash acceptance. Routine Tailscale recovery has standing owner approval; preserve credentials, enrollment and unchanged firewall.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-011

```json
{
  "id": "OPS-011",
  "title": "Stable owner access URL",
  "description": "Stable owner access URL。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-preflight.mjs",
    "scripts/jarvis-power-recovery-check.mjs"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Stable owner access URL。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-012

```json
{
  "id": "OPS-012",
  "title": "First-run setup wizard",
  "description": "First-run setup wizard。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/first-run-setup.ts",
    "src/app/jarvis/setup/SetupWizardClient.tsx",
    "src/app/jarvis/setup/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-ops012-first-run-setup.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "IMPLEMENTED_UNVERIFIED",
  "blocker": "This is read-only readiness guidance, not automatic installation; actual first-run acceptance is unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify the existing first-run guidance on the target host/device.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/release-ops.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-013

```json
{
  "id": "OPS-013",
  "title": "Update",
  "description": "Update。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/UpdateManager.kt",
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "端末更新/研究rollbackの土台あり。製品stack全体のupdate/rollback・互換性・失敗復旧は未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Update。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-014

```json
{
  "id": "OPS-014",
  "title": "Rollback",
  "description": "Rollback。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/UpdateManager.kt",
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "端末更新/研究rollbackの土台あり。製品stack全体のupdate/rollback・互換性・失敗復旧は未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Rollback。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/release-ops.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-015

```json
{
  "id": "OPS-015",
  "title": "Backup",
  "description": "Backup。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "永続ストレージはbackup/restore成功の証拠ではない。整合性・鍵・世代・復元実行の検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Backup。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-016

```json
{
  "id": "OPS-016",
  "title": "Restore",
  "description": "Restore。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts"
  ],
  "test_refs": [
    "tests/jarvis-persistence.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "永続ストレージはbackup/restore成功の証拠ではない。整合性・鍵・世代・復元実行の検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Restore。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/release-ops.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-017

```json
{
  "id": "OPS-017",
  "title": "Operator Guide",
  "description": "Operator Guide。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "docs/architecture/jarvis-remote-access.md",
    "docs/architecture/jarvis-power-recovery.md"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "開発者向けcommand手順は存在。terminal不要の日常操作ガイド未完成。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Operator Guide。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### OPS-018

```json
{
  "id": "OPS-018",
  "title": "Terminal-free routine use",
  "description": "Terminal-free routine use。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/app/jarvis/JarvisConsole.tsx",
    "scripts/jarvis-remote-preflight.mjs",
    "scripts/jarvis-power-recovery-check.mjs"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "現行コードの関連箇所は候補マッピング。要件全体を満たす統合・実機Evidenceを未確認。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P10: Terminal-free routine use。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-001

```json
{
  "id": "ACC-001",
  "title": "外出先スマホWi-Fi OFF、4G/5Gのみでprivate JARVISへ接続",
  "description": "外出先スマホWi-Fi OFF、4G/5Gのみでprivate JARVISへ接続。Authenticated JARVIS UIが開くこと。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "外出先phoneのcellular-only/Tailscale認証と家Androidまでの現行commit実機Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P9: 外出先スマホWi-Fi OFF、4G/5Gのみでprivate JARVISへ接続。Authenticated JARVIS UIが開くこと。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-002

```json
{
  "id": "ACC-002",
  "title": "外出先スマホ→JARVIS→家Android→task→execution→signed result→verifier PASS",
  "description": "外出先スマホ→JARVIS→家Android→task→execution→signed result→verifier PASS。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "外出先phoneのcellular-only/Tailscale認証と家Androidまでの現行commit実機Evidence未取得。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P9: 外出先スマホ→JARVIS→家Android→task→execution→signed result→verifier PASS。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-003

```json
{
  "id": "ACC-003",
  "title": "Internet/Wi-Fi interruption→restore→reconnect→no re-enrollment→resume",
  "description": "Internet/Wi-Fi interruption→restore→reconnect→no re-enrollment→resume。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P9: Internet/Wi-Fi interruption→restore→reconnect→no re-enrollment→resume。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-004

```json
{
  "id": "ACC-004",
  "title": "ZBook reboot→Windows→Tailscale→JARVIS→Broker→Gateway→remote reconnectが人操作なしで戻る",
  "description": "ZBook reboot→Windows→Tailscale→JARVIS→Broker→Gateway→remote reconnectが人操作なしで戻る。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P9: ZBook reboot→Windows→Tailscale→JARVIS→Broker→Gateway→remote reconnectが人操作なしで戻る。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-005

```json
{
  "id": "ACC-005",
  "title": "可能ならAC power off→restore→BIOS boot→Windows→JARVIS→remote recoveryを実機確認",
  "description": "可能ならAC power off→restore→BIOS boot→Windows→JARVIS→remote recoveryを実機確認。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P9: 可能ならAC power off→restore→BIOS boot→Windows→JARVIS→remote recoveryを実機確認。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-006

```json
{
  "id": "ACC-006",
  "title": "Android reboot→worker returns automatically",
  "description": "Android reboot→worker returns automatically。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P9: Android reboot→worker returns automatically。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-007

```json
{
  "id": "ACC-007",
  "title": "AIに意図的UI failure→AI停止→Live View→Human操作→「続きやって」→AI再開→Goal complete",
  "description": "AIに意図的UI failure→AI停止→Live View→Human操作→「続きやって」→AI再開→Goal complete。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "当該製品機能の実装・テスト・Evidenceを未発見。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "P9: AIに意図的UI failure→AI停止→Live View→Human操作→「続きやって」→AI再開→Goal complete。 について実装の不足を埋め、required_evidenceを取得する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-008

```json
{
  "id": "ACC-008",
  "title": "Offline/partition→local work or waiting→reconnect→sync→rebalance→verify",
  "description": "通信断中は各Node/partitionが安全なlocal workを継続し、代替不能Taskだけ待機する。再接続後は差分同期、競合解決、stale ownership拒否、Task再配分、Verifier再確認まで実機で通す。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md",
    "src/gai/offline-first-runtime.ts",
    "src/gai/durable-task-runtime.ts",
    "src/gai/sync-engine.ts",
    "src/gai/local-device-mesh.ts"
  ],
  "test_refs": [
    "tests/gai-offline-first-runtime.test.ts",
    "tests/gai-durable-task-runtime.test.ts",
    "tests/gai-sync-engine.test.ts",
    "tests/local-device-mesh.test.ts"
  ],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "software primitivesは存在するが、Mac/ZBook/Nubiaを用いたend-to-end physical partition/recovery acceptanceは未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Stage B/Cの物理受入でpartition→independent work→sync→rebalance→verifyを証明する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### ACC-009

```json
{
  "id": "ACC-009",
  "title": "複数deviceを並列使用し1つのGoalを完了",
  "description": "複数deviceを並列使用し1つのGoalを完了。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/jarvis/control-plane.ts",
    "src/jarvis/fleet-goal-evidence.ts"
  ],
  "test_refs": [
    "tests/jarvis-acc009-multi-device-goal.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Acceptance helper has no production caller in src/scripts and trusts caller-provided verifier evidence; actual same-Goal parallel completion is unverified.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Connect authoritative Goal/verifier evidence before real multi-device and recovery acceptance.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### TEACH-001

```json
{
  "id": "TEACH-001",
  "title": "全端末共通の実演・手順記憶",
  "description": "全端末共通の実演・手順記憶。Android・iPhone・Windows・Mac・Linuxの対応範囲を偽らず共通機能として扱う。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/teaching.ts",
    "src/jarvis/teaching-runtime.ts",
    "src/app/jarvis/TeachingControls.tsx",
    "src/app/jarvis/teach/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-teaching.test.ts",
    "tests/jarvis-teaching-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-device-teaching.md"
  ],
  "status": "PARTIAL",
  "blocker": "全platformの保存と共通契約あり。実機自動操作はAndroid経路のみ。他のnative adapterと実機教示検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "実機で実演→保存→別run再現を検証し、未接続platform adapterを実装する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### TEACH-002

```json
{
  "id": "TEACH-002",
  "title": "機種・OS・アプリ・端末別の手順選択",
  "description": "機種・OS・アプリ・端末別の手順選択。Android・iPhone・Windows・Mac・Linuxの対応範囲を偽らず共通機能として扱う。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/teaching.ts",
    "src/jarvis/teaching-runtime.ts",
    "src/app/jarvis/TeachingControls.tsx",
    "src/app/jarvis/teach/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-teaching.test.ts",
    "tests/jarvis-teaching-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-device-teaching.md"
  ],
  "status": "PARTIAL",
  "blocker": "互換性照合実装済み。実機の複数機種・OS/app更新検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "実機で実演→保存→別run再現を検証し、未接続platform adapterを実装する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-learning.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-lessons.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### TEACH-003

```json
{
  "id": "TEACH-003",
  "title": "観測付き教示記録と完了条件",
  "description": "観測付き教示記録と完了条件。Android・iPhone・Windows・Mac・Linuxの対応範囲を偽らず共通機能として扱う。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/teaching.ts",
    "src/jarvis/teaching-runtime.ts",
    "src/app/jarvis/TeachingControls.tsx",
    "src/app/jarvis/teach/page.tsx",
    "src/jarvis/local-video-reasoner.ts",
    "src/jarvis/video-action-plan.ts",
    "src/app/api/jarvis/teaching/video/route.ts"
  ],
  "test_refs": [
    "tests/jarvis-teaching.test.ts",
    "tests/jarvis-teaching-runtime.test.ts",
    "tests/jarvis-video-actions.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-device-teaching.md",
    "docs/architecture/jarvis-video-teaching.md"
  ],
  "status": "PARTIAL",
  "blocker": "ローカル動画理解と実機照合を実装。実機での成功再現は未検証。Chromeページ操作対象が観測できず、ユーザー補助サービスも無効。未対応操作は停止。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Android権限と開始画面を確認し、中立的な録画→照合→再現検証を実機で完了する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-learning.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-lessons.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### TEACH-004

```json
{
  "id": "TEACH-004",
  "title": "別実行で検証した手順のみ自動再実行",
  "description": "別実行で検証した手順のみ自動再実行。Android・iPhone・Windows・Mac・Linuxの対応範囲を偽らず共通機能として扱う。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/teaching.ts",
    "src/jarvis/teaching-runtime.ts",
    "src/app/jarvis/TeachingControls.tsx",
    "src/app/jarvis/teach/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-teaching.test.ts",
    "tests/jarvis-teaching-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-device-teaching.md"
  ],
  "status": "PARTIAL",
  "blocker": "観測付き別run検証とURLパラメーター実装。実機replayとspreadsheet一括処理は未検証/未実装。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "実機で実演→保存→別run再現を検証し、未接続platform adapterを実装する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-lessons.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### TEACH-005

```json
{
  "id": "TEACH-005",
  "title": "教示時の秘密情報保護とHuman Gate",
  "description": "教示時の秘密情報保護とHuman Gate。Android・iPhone・Windows・Mac・Linuxの対応範囲を偽らず共通機能として扱う。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL"
  ],
  "implementation_refs": [
    "src/jarvis/teaching.ts",
    "src/jarvis/teaching-runtime.ts",
    "src/app/jarvis/TeachingControls.tsx",
    "src/app/jarvis/teach/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-teaching.test.ts",
    "tests/jarvis-teaching-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-device-teaching.md"
  ],
  "status": "PARTIAL",
  "blocker": "未知/保護操作は手動へ。各platform負例と実機privacy検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "実機で実演→保存→別run再現を検証し、未接続platform adapterを実装する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### TEACH-006

```json
{
  "id": "TEACH-006",
  "title": "手順・検証・途中状態の永続化と重複操作防止",
  "description": "手順・検証・途中状態の永続化と重複操作防止。Android・iPhone・Windows・Mac・Linuxの対応範囲を偽らず共通機能として扱う。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/jarvis/teaching.ts",
    "src/jarvis/teaching-runtime.ts",
    "src/app/jarvis/TeachingControls.tsx",
    "src/app/jarvis/teach/page.tsx"
  ],
  "test_refs": [
    "tests/jarvis-teaching.test.ts",
    "tests/jarvis-teaching-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/architecture/jarvis-device-teaching.md"
  ],
  "status": "PARTIAL",
  "blocker": "atomic local store/checkpoint実装。単一ZBookプロセス前提。実機再起動検証が必要。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "実機で実演→保存→別run再現を検証し、未接続platform adapterを実装する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-001

```json
{
  "id": "MIG-001",
  "title": "Android再登録不要",
  "description": "既存AndroidのID・鍵・設定を保持し再Enrollmentなしで接続する",
  "phase": "P4",
  "migration_phase": "M5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-002

```json
{
  "id": "MIG-002",
  "title": "iPhone identity維持",
  "description": "stable Device IDとKeychain credentialを保持する",
  "phase": "P4",
  "migration_phase": "M6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-003

```json
{
  "id": "MIG-003",
  "title": "署名関係維持",
  "description": "既存signed worker request/resultとnonce・clock保護を維持する",
  "phase": "P1",
  "migration_phase": "M2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-004

```json
{
  "id": "MIG-004",
  "title": "Pending Task保全",
  "description": "未完了タスク・lease・idempotencyを保持し二重実行を防ぐ",
  "phase": "P2",
  "migration_phase": "M4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-005

```json
{
  "id": "MIG-005",
  "title": "Offline Queue保全",
  "description": "端末とCoordinatorのoffline queueを消失させない",
  "phase": "P2",
  "migration_phase": "M4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-006

```json
{
  "id": "MIG-006",
  "title": "履歴Evidence保全",
  "description": "task/result履歴・検証履歴・外部Evidenceを保持する",
  "phase": "P10",
  "migration_phase": "M4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/jarvis/sqlite-state-store.ts",
    "src/jarvis/worker-identity-history.ts",
    "src/gai/production-task-history.ts",
    "src/gai/production-verification-history.ts",
    "src/jarvis/state-backup.ts"
  ],
  "test_refs": [
    "tests/jarvis-ops001-task-history.test.ts",
    "tests/jarvis-ops002-worker-history.test.ts",
    "tests/jarvis-ops003-verification-history.test.ts",
    "tests/jarvis-ops015-backup.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Identity history reader has no production caller; database backup alone does not preserve external evidence artifacts or establish lossless migration.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Require migration manifests and restore comparisons spanning task, result, verifier and external evidence history.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-007

```json
{
  "id": "MIG-007",
  "title": "100台個別再設定禁止",
  "description": "既存端末の一括削除・再登録・QR再読込を移行条件にしない",
  "phase": "P4",
  "migration_phase": "M7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-008

```json
{
  "id": "MIG-008",
  "title": "Coordinator role separation and failover",
  "description": "durable Broker/registry/enrollment/routing/schedulingのCoordinatorを物理PCから分離した論理roleとし、現在のCoordinator Node停止時に別trusted Nodeへ安全にfailoverできるようにする。Coordinator消失をGORIQ全停止条件にしない。",
  "phase": "P1",
  "migration_phase": "M1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md",
    "src/gai/distributed-coordinator.ts",
    "src/gai/sync-engine.ts"
  ],
  "test_refs": [
    "tests/gai-distributed-coordinator.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Transferable Coordinator lease/epoch/fencing and replica convergence are implemented in current main candidate, but authenticated production-role integration and physical MacBook↔ZBook Coordinator failover/recovery evidence are not yet complete.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Run controlled MacBook↔ZBook Coordinator ownership transfer/rejoin/rebalance E2E, then wire the verified role into the authenticated production Coordinator path.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-009

```json
{
  "id": "MIG-009",
  "title": "Mobile ZBook Worker",
  "description": "ZBookを持ち出せる高性能Workerとし家側稼働を維持する",
  "phase": "P1",
  "migration_phase": "M8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-010

```json
{
  "id": "MIG-010",
  "title": "Legacy endpoint互換",
  "description": "固定IP・hostname・cached endpoint・TLS信頼を実装監査し旧pathをbridgeで維持する",
  "phase": "P1",
  "migration_phase": "M2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-011

```json
{
  "id": "MIG-011",
  "title": "Logical Coordinator ID + transferable coordinator lease",
  "description": "物理host移動で変化しないservice identityを維持し、Coordinator ownershipはlease/epoch/fencingで移動可能にする。旧Coordinator復帰後のstale authorityを拒否する。",
  "phase": "P1",
  "migration_phase": "M1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md",
    "src/gai/distributed-coordinator.ts",
    "src/gai/sync-engine.ts"
  ],
  "test_refs": [
    "tests/gai-distributed-coordinator.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Logical cluster identity plus transferable Coordinator lease/epoch/fencing and stale-claim rejection are implemented in the core, but physical-node recovery and production authority integration remain unverified.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Prove MacBook↔ZBook Coordinator epoch transfer, stale authority rejection, return without premature preemption, and post-lease rebalance on physical nodes.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-012

```json
{
  "id": "MIG-012",
  "title": "Protocol migration window",
  "description": "vCurrentを継続しvNextと共存、強制全台更新を移行条件にしない",
  "phase": "P4",
  "migration_phase": "M2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-013

```json
{
  "id": "MIG-013",
  "title": "M0–M10段階移行",
  "description": "inventoryからshadow/canary/段階展開/physical/cleanupまでexit gateを順に満たす",
  "phase": "P0",
  "migration_phase": "M0",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-014

```json
{
  "id": "MIG-014",
  "title": "Shadow副作用禁止",
  "description": "shadowはregistry・task・signature・queue・health・evidenceを比較しdispatchや登録変更しない",
  "phase": "P2",
  "migration_phase": "M3",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-015

```json
{
  "id": "MIG-015",
  "title": "State copy validation",
  "description": "consistent copy→validate→switchとしcritical stateのnaive last-write-winsは禁止",
  "phase": "P2",
  "migration_phase": "M4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-016

```json
{
  "id": "MIG-016",
  "title": "Nubia first Android canary, iPhone capability acceptance, then Android Fleet",
  "description": "Nubiaを最初のfull Android/mobile-edge distributed Nodeとしてidentity/capability/task/offline/failover/reconnect/rebalanceを実証する。iPhoneはiOS制約内のOwner/input/sensor Nodeとして受入し、その後保存済みAndroid 38台を同一Node/Fleet Contractへ追加する。",
  "phase": "P9",
  "migration_phase": "M6",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/DistributedNodeContract.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/BrokerClient.kt",
    "src/jarvis/fleet-manager.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/goriq-stage-c-nubia-node-contract.test.ts",
    "tests/goriq-stage-c-preflight.test.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Contract declares offline queue, checkpoint resume and side-effect fencing unavailable; Nubia/iPhone/fleet physical sequence is not established.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Preserve Nubia/Android38 deferral and resume canary acceptance after prior distributed gates.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-017

```json
{
  "id": "MIG-017",
  "title": "Authenticated update migration",
  "description": "必要なWorker更新は署名検証し既存configを移行して再接続、手作業100台を要求しない",
  "phase": "P4",
  "migration_phase": "M7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-018

```json
{
  "id": "MIG-018",
  "title": "Protected backup",
  "description": "registry/state/queue/configとcredential metadataを保存、秘密鍵は平文backup/commitしない",
  "phase": "P10",
  "migration_phase": "M4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-019

```json
{
  "id": "MIG-019",
  "title": "Lossless rollback",
  "description": "旧Coordinator pathへ戻してもID/key/queue/history/evidenceと切替後の新規進捗を失わない",
  "phase": "P2",
  "migration_phase": "M9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-020

```json
{
  "id": "MIG-020",
  "title": "MacBook/ZBook node removal and failover test",
  "description": "MacBookまたはZBookを意図的に停止/切断しても、残存Nodeで代替可能なGoal/Taskが継続し、PINNED/代替不能Taskだけが待機することを再登録なしで実証する。",
  "phase": "P9",
  "migration_phase": "M8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "単一Node停止時のdistributed failover実機Evidenceなし。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Stage BでMac停止とZBook停止を別々に実施し、Task ownership、fallback、waiting分離、全体継続を証明する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-021

```json
{
  "id": "MIG-021",
  "title": "Node return and automatic reintegration test",
  "description": "MacBook/ZBook/Nubia等のNode復旧時に同じidentityを維持してcapability/resourceを再登録し、offline中の差分を同期し、待機/実行Taskを再評価して自動rebalancingする。",
  "phase": "P9",
  "migration_phase": "M8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "return/reintegration/rebalanceのphysical evidenceなし。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Mac/ZBook loss-return後に自動再参加・state sync・rebalancingを実証し、その後Nubiaで同じContractを確認する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-022

```json
{
  "id": "MIG-022",
  "title": "Automatic route and execution-path selection",
  "description": "trusted LAN fast path/private tailnet/durable offlineに加え、利用可能Nodeのcapability/resource/load/data localityを評価してidentity変更なしでroute/execute/fallback pathを自動選択する。",
  "phase": "P1",
  "migration_phase": "M8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md",
    "src/jarvis/connection-router.ts",
    "src/jarvis/execution-router.ts",
    "src/jarvis/fleet-manager.ts",
    "src/gai/worker-runtime.ts",
    "scripts/jarvis-broker.ts"
  ],
  "test_refs": [
    "tests/jarvis-v1-foundation.test.ts",
    "tests/gai-multi-worker-runtime.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "PARTIAL",
  "blocker": "Normal Broker polling supplies fixed online connectivity; integrated trusted-LAN/private/offline transport choice and re-evaluation are unproven.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Verify actual same-LAN, Internet-loss and cross-site transport/placement scenarios.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-023

```json
{
  "id": "MIG-023",
  "title": "Authenticated discovery",
  "description": "signed discovery/trusted bootstrap/cached known-goodを用い偽Coordinatorへcredentialを渡さない",
  "phase": "P1",
  "migration_phase": "M2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "apps/ios-worker/Sources/BonjourBridgeDiscovery.swift",
    "apps/ios-worker/Sources/WorkerRuntime.swift"
  ],
  "test_refs": [
    "test/iphone-bonjour-contract.test.mjs",
    "scripts/iphone-bridge-auto-enrollment.test.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.md",
    "docs/evidence/1205-semantic-missing-audit-2026-10-08.json"
  ],
  "status": "MISSING",
  "blocker": "Coordinator identity authentication was not found in discovery-to-reconnect before sending the existing credential; source review is not a runtime exploit claim.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Add and negatively test trusted Coordinator authentication before sending credentials to a discovered endpoint.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-024

```json
{
  "id": "MIG-024",
  "title": "Distributed security invariants",
  "description": "Owner auth、stable device/node identity、signed request/result、nonce/replay/clock、allowlist、capability authorization、Human Gate、private ingress、audit/evidence/queue/historyをNode failover・offline・rebalancing中も維持する。性能最適化やfailoverは権限拡張を意味しない。",
  "phase": "P1",
  "migration_phase": "M2",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "既存security invariantは個別検証済み/部分実装だが、distributed failover全経路でのSECURITY/PHYSICAL/RECOVERY Evidenceは未完了。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "distributed acceptance matrixにsecurity regression、stale owner rejection、Human Gate preservationを組み込む。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-025

```json
{
  "id": "MIG-025",
  "title": "Connected baseline比較",
  "description": "変更前後にID/platform/protocol/capability/connectivity/heartbeat/enrollment/pending/credential存在/verificationを比較する",
  "phase": "P0",
  "migration_phase": "M0",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-026

```json
{
  "id": "MIG-026",
  "title": "Physical existing-device evidence",
  "description": "既存Android/iPhoneとZBook home/away/returnの実機証明をCIから分離する",
  "phase": "P9",
  "migration_phase": "M8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-027

```json
{
  "id": "MIG-027",
  "title": "切替操作不要UX",
  "description": "ZBookを持ち出す前後にユーザーのnetwork切替操作を求めない",
  "phase": "P10",
  "migration_phase": "M9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-028

```json
{
  "id": "MIG-028",
  "title": "Hardware independence",
  "description": "Macを自宅candidateとしlogical roleをWindows/Linux等へ将来移設できる設計にする",
  "phase": "P1",
  "migration_phase": "M1",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-029

```json
{
  "id": "MIG-029",
  "title": "Single writer fencing",
  "description": "shadowとprimaryの二重lease/dispatchを防ぎreplay windowと進行中登録を保護する",
  "phase": "P2",
  "migration_phase": "M4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/distributed-coordinator.ts",
    "src/gai/sync-engine.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [
    "tests/gai-distributed-coordinator.test.ts",
    "tests/gai-sync-engine.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Coordinator single-writer lease/epoch/fencing and same-epoch split-brain detection are implemented, but registry/dispatch replay-window integration and required physical/recovery evidence remain incomplete.",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "Bind Coordinator fencing to the authenticated dispatch/registry write path and verify no stale Coordinator can commit after physical-node ownership transfer.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-compatibility.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/coordinator-replica-store.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### MIG-030

```json
{
  "id": "MIG-030",
  "title": "Evidence後の依存整理",
  "description": "fallbackを保持したprimary化と充分な実機evidence取得後のみlegacy依存を整理する",
  "phase": "P10",
  "migration_phase": "M10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. mainには互換Coordinator移行の完成実装・実機証拠なし。#863/PR #864は監査準備として別管理。既存device/credential/queueを変更していない。",
  "platform_limit": null,
  "fallback": "現在のZBook Coordinator pathを保持する。",
  "next_action": "M0 baselineを現在時刻で再取得し、旧endpoint依存を確認してからM1/M2を追加。shadow/canaryの実機PASS前に切替しない。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-001

```json
{
  "id": "CORE-001",
  "title": "汎用Goal Completion",
  "description": "Goal/Request/Material/Current Situationを理解し、調査・分析・計画・実行・検証・修正・改善・記録・学習まで行い、専門promptや逐次指示なしに使える完成状態にする。組織の一員として働く。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-002

```json
{
  "id": "CORE-002",
  "title": "Goal Completion Engine",
  "description": "Goal・Intent・Constraints・Context・Required Output・Deadline・Risk・DoD・Dependencies・Unknownsを解析し、状況理解から必要作業を発見し完了状態まで実行する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/orchestrator/goal-controller-runtime.ts",
    "src/orchestrator/work-dispatcher.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/work-dispatcher.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-003

```json
{
  "id": "CORE-003",
  "title": "MUST / INTENT / BETTER",
  "description": "明示要求・本来目的・追加改善を分離する。BETTERでGoal/Constraintを壊さず依頼を勝手に別物にしない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/intent.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-004

```json
{
  "id": "CORE-004",
  "title": "Ask Last",
  "description": "ファイル→会話→Project State→Memory→過去成果物→接続ソース→組織データ→公式→Web→合理的推論の順で調査。重要事項が確定しない場合のみ質問し非依存作業を継続。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. この要求全体を満たすmain実装を本監査では特定できていない。MISSINGは検索・監査範囲内の判定。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-005

```json
{
  "id": "CORE-005",
  "title": "Input Recovery",
  "description": "欠落ファイル、dirty Excel、scan PDF、画像、OCR、encoding、typo、重複、矛盾、旧文書、壊れた構造、不完全コード、悪いfilename、参考/本件混在、複数versionを監査・修復・再構築・照合する。CONFIRMED/INFERRED/UNKNOWN/CONFLICTEDを区別。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/app/api/command/route.ts",
    "src/orchestrator/context-adapters.ts",
    "src/orchestrator/local-document-capability.ts"
  ],
  "test_refs": [
    "tests/local-document-capability.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/902-input-intake.md"
  ],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Read scoped document contents and integrate OCR, field recovery and missing-source retrieval; metadata intake alone is not completion.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/input-recovery.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/command-input-audit.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-006

```json
{
  "id": "CORE-006",
  "title": "Dynamic Orchestration",
  "description": "Commander/Planner/Researcher/Analyst/Reader/Vision/Coder/Data Analyst/UX/Security/Judge/Critic/VerifierとJob専用Agentを必要時に構成し終了後解散。一つのJARVIS窓口。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/dynamic-multi-agent-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-multi-worker-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-007

```json
{
  "id": "CORE-007",
  "title": "Model Router",
  "description": "Small/Large Local、Reasoning、Coding、Vision、Audio、Specialized、Optional Cloudを難度・Risk・Confidence・Cost・Deadline・Modality・実績・Data Classification・Hardwareで選択。特定LLMへ固定しない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/model-router.ts",
    "src/gai/model-execution.ts"
  ],
  "test_refs": [],
  "evidence_refs": [
    "docs/evidence/893-model-router-integration.md"
  ],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire resource metadata into remaining concrete runtime callers; legacy and direct local-video model paths are not covered by resource-aware routing. Verify physical resource behavior separately.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/model-router-v2.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-008

```json
{
  "id": "CORE-008",
  "title": "Local-first / Cloud-optional",
  "description": "User/Organization device、自前GPU/server/local modelを利用しLOCAL_ONLY=true、CLOUD_BUDGET=0のCoreを成立させる。性能をBenchmarkで測定しCloud超えを無条件保証しない。追加有料APIは禁止を維持。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/model-router.ts",
    "src/gai/model-execution.ts"
  ],
  "test_refs": [
    "tests/gai-foundation.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/893-model-router-integration.md"
  ],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire resource metadata into remaining concrete runtime callers; legacy and direct local-video model paths are not covered by resource-aware routing. Verify physical resource behavior separately.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/model-router-v2.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-009

```json
{
  "id": "CORE-009",
  "title": "Parallel / Adaptive / Multi-plan",
  "description": "独立Taskを複数trusted Nodeへ並列化し、Fast/Deep、High Riskの独立検証を行う。配置はcapabilityだけでなくCPU/GPU/RAM、負荷、data locality、network/power制約を考慮する。重要案件は複数Planの成功確率・品質・時間・費用・Riskを比較し実測Verifierで評価。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/dynamic-multi-agent-runtime.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-010

```json
{
  "id": "CORE-010",
  "title": "独立Verification",
  "description": "Execution/Fact/Security/Quality Verifierを分離。失敗時RCA→Re-plan→Repair→Re-execute→Re-verify。必要時Adversarial Critic。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/typed-benchmark-verifier.ts"
  ],
  "test_refs": [
    "tests/gai-foundation.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-011

```json
{
  "id": "CORE-011",
  "title": "World-state Verification",
  "description": "Action performedとGoal completedを分離。ファイルExists/Opens/Correct、URLとユーザーフロー、DB保存結果などDesired World Stateを実測してDONEにする。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/production-autonomy-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase20-production-autonomy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-012

```json
{
  "id": "CORE-012",
  "title": "Fact Verification Engine",
  "description": "Claim抽出→Type→Risk/Freshness→深度→取得→Claim-specific Authority→Independent Origin→Temporal Validation→Citation Entailment→Cross Verification→Contradiction→Numerical Validation→Confidence Calibration→Evidence Graph→Final Fact Audit。VERIFIED/SUPPORTED/INFERRED/CONFLICTED/UNKNOWN/STALEを管理。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/fact-verifier.ts",
    "src/orchestrator/fact-completion-gate.ts",
    "src/orchestrator/production-research.ts",
    "src/orchestrator/research-delegation.ts",
    "src/orchestrator/autonomy-delegation.ts",
    "scripts/autonomy-cloud-run.ts",
    "src/orchestrator/research-transport.ts"
  ],
  "test_refs": [
    "tests/fact-verifier.test.ts",
    "tests/fact-completion-gate.test.ts",
    "tests/production-research.test.ts",
    "tests/research-delegation-integration.test.ts",
    "tests/production-research-security.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/904-fact-audit.md",
    "docs/evidence/1200-bounded-research-integration.md"
  ],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Retain the full requirement as PARTIAL. Review this bounded research integration; then integrate document/prose claim extraction and report presentation without promoting retrieved data to authority.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "PARTIAL_PATH_IDENTIFIED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/fact-verification.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/fact-audit-runtime.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/app/api/jarvis/facts/route.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/app/jarvis/research/FactAuditPanel.tsx"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md",
    "runtime_refs": [
      "src/orchestrator/work-dispatcher.ts",
      "src/orchestrator/fact-completion-gate.ts"
    ],
    "connection_notes": "WorkDispatcher invokes an optional fact gate. External acquisition helpers have only test callers in current src/scripts. Automatic claim extraction, trusted source policy and durable graph/report integration are not established."
  },
  "candidate_audit": {
    "issue": 1200,
    "revision": "febc171aed0be8f82e3bba3902d91d6b66d3a59c",
    "implementation": "STRUCTURED_PUBLIC_JSON_FACTS_IN_EXISTING_CLOUD_EXECUTION_PATH",
    "connection": "UNIFIED_PLAN_TO_DELEGATION_TO_ACQUISITION_TO_RECEIPT_VERIFIER_TO_COMPASS_AND_WORK_STATE",
    "evidence_ref": "docs/evidence/1200-bounded-research-integration.md",
    "production_activation": "NOT_CONFIGURED",
    "scope": "Bounded structured claims only; automatic prose/document extraction, semantic entailment and universal fact report integration remain incomplete."
  }
}
```

### CORE-013

```json
{
  "id": "CORE-013",
  "title": "Numerical Verification",
  "description": "数字はLLM再思考だけで検証せずCalculator/Python/SQL/Spreadsheet Engine/Deterministic Codeで独立再計算。全数値Claimへ検証結果を結合。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/local-spreadsheet-capability.ts"
  ],
  "test_refs": [
    "tests/local-spreadsheet-capability.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/fact-verification.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-014

```json
{
  "id": "CORE-014",
  "title": "Software Development Autopilot + conversational 新規開発",
  "description": "Frontend/Backend/DB/API/Auth/Web/iOS/Android/Windows/macOS/AI/Infrastructure/Deployを要件発見→研究→設計→実装→統合→Unit/Integration/E2E/Security→必須Visual QA→Deploy→Production Verificationまで扱う。新規開発はform-firstではなくconversation-firstの設計室とし、Goal/spec/architecture/technology/DoDを対話で提案・修正・確定する。確定済み内容と後続要求が矛盾する場合はsilent overwriteせず差分と必要判断を示す。開始前にGoal/spec/design/technology/DoDの最終summaryを1回確認し、承認後は既存Goal Controllerで自律実行する。技術選定は要件に基づき候補・tradeoff・推奨を説明し、採用stackを黙って変更しない。真正な新規ProjectではGitHub repositoryをprivate defaultで自動作成し、README/.gitignore/GORIQ Goal linkage等の最小bootstrapを行える。完了後のautomation levelは「開発完了で停止 / 配布成果物まで / 許可済み本番・運用まで」をProjectごとに選択し、本番cutover等の既存Human Gateを維持する。外部serviceはpurpose/data flow/read-write/cost/authorityを明示し、zero-additional-cost policyと既存secret/permission/billing gateを守る。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts",
    "src/orchestrator/runtime-builder-capability.ts",
    "src/orchestrator/self-development-loop.ts"
  ],
  "test_refs": [
    "tests/goal-loop.test.ts",
    "tests/self-development-loop.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Existing software-autopilot components do not yet prove the owner-approved conversational design-room flow, final confirmation, stack-lock behavior, private-default repository provisioning and per-project completion automation modes end-to-end.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存Autopilot/Unified Intake/Goal Controllerを再利用し、conversation-first 新規開発、stack提案/lock、private repo bootstrap、completion modeを実装・統合検証する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-2026-10-06-goriq-design-session"
  ]
}
```

### CORE-015

```json
{
  "id": "CORE-015",
  "title": "Software Lifecycle",
  "description": "Build→Operate→Monitor→Improve→Update→Repair。Product Spec/Architecture/Code/DB Schema/Tests/Deployment/Decisions/Change HistoryをLiving Specificationとして同期。 Ownerが採用した会話要求をIDEA/PROPOSEDと区別し、出典・採用状態・既存要件への意味対応・supersede履歴を保持してPRODUCT_SPEC/JSON mirrorへ同期する。採用済み要求の仕様未同期は完了扱いにしない。重大変更は既存Human Gateを維持する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/production-autonomy-runtime.ts",
    "scripts/jarvis-requirement-audit.mjs",
    "src/orchestrator/owner-requirement-intake.ts",
    "src/orchestrator/owner-requirement-canonical.ts",
    "scripts/jarvis-owner-spec-sync.mjs",
    "scripts/jarvis-broker.ts",
    "src/compass/store.ts",
    "src/orchestrator/goal-loop.ts",
    "scripts/jarvis-spec-publisher.mjs",
    "src/orchestrator/requirements-proxy.ts",
    "src/app/api/jarvis/requirements/route.ts",
    "scripts/jarvis-additional-inventory.mjs",
    "scripts/jarvis-requirement-workflow.mjs",
    "src/orchestrator/owner-conversation.ts",
    "src/app/jarvis/tasks/RequirementsPanel.tsx"
  ],
  "test_refs": [
    "tests/gai-phase20-production-autonomy.test.ts",
    "tests/jarvis-requirement-traceability.test.mjs",
    "tests/owner-requirement-intake.test.ts",
    "tests/owner-requirement-ingress.test.ts",
    "tests/owner-requirement-gate.test.ts",
    "tests/owner-specification-sync.test.mjs",
    "tests/jarvis-spec-publisher.test.mjs",
    "tests/requirements-proxy.test.ts",
    "tests/owner-conversation.test.ts",
    "tests/owner-requirement-additions.test.mjs",
    "tests/owner-requirement-workflow.test.mjs",
    "scripts/verify-owner-requirement-ui.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-reverse-traceability.md",
    "docs/evidence/1205-live-owner-intake.md",
    "docs/evidence/1205-spec-publisher.md",
    "docs/evidence/1205-owner-spec-completion.md"
  ],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac manual-only hook gate approved/applied; complete exact-head CI/review and main CI. Production activation must preserve credentials and physical holds. Broader audit/semantic routes remain.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-1205-living-specification"
  ],
  "candidate_audit": {
    "issue": 1205,
    "revision": "0b1c4a7fd9f52c2548a3e62261d6423c23c55e59",
    "implementation": "ADDITIVE_IDS_SAVED_CONVERSATION_OWNER_UI",
    "connection": "BROKER_HTTP_BROWSER_QA_AND_BOUNDED_PUBLISHER_FIXTURE",
    "evidence_ref": "docs/evidence/1205-owner-spec-completion.md",
    "production_activation": "MAC_HOOK_APPROVED_CANDIDATE_PENDING_CI_PRODUCTION_NOT_APPLIED",
    "scope": "Requested software paths tested; arbitrary language/all-route audit and applicable physical acceptance not claimed."
  }
}
```

### CORE-016

```json
{
  "id": "CORE-016",
  "title": "Learning / Skills",
  "description": "成功TrajectoryをWorkflow/Template/Tool/Validation Rule/Skillへ昇格。失敗のWhat/Why/Where/Fix/成功代替/予防をFailure Memoryへ保存。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/skill-library.ts",
    "src/jarvis/teaching-runtime.ts",
    "src/app/api/jarvis/teaching/route.ts",
    "src/orchestrator/verified-skill-writeback.ts",
    "src/gai/governed-skill-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase12-skill-system.test.ts",
    "tests/verified-skill-writeback.test.ts",
    "tests/skill-synthesis-learning-acceptance.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Explicit owner-confirmed correction links and revalidated Skill references are wired. Verify real-device reuse; automatic inference of arbitrary mistakes and cross-platform native adapters remain incomplete. See docs/evidence/892-teaching-skills.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "LIBRARY_ONLY_IDENTIFIED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-lessons.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md",
    "runtime_refs": [
      "src/orchestrator/verified-skill-writeback.ts",
      "src/orchestrator/gai-skill-context.ts"
    ],
    "connection_notes": "Verified write-back wrapper and skill context library exist; no production constructor call was found in src/scripts. Existing teaching store is a separate path. Candidate persistence tests do not prove owner workflow integration."
  }
}
```

### CORE-017

```json
{
  "id": "CORE-017",
  "title": "Preference Learning",
  "description": "Accepted/Correction/Rejected output、Design/Quality/Speed/Automation tolerance/Output formatを学習して修正不要な成果物を増やす。人格模倣を目的にしない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/continual-learning-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-continual-learning-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-018

```json
{
  "id": "CORE-018",
  "title": "Demonstration Learning",
  "description": "Screen/Click/Tap/Keyboard/Files/App State/Before-After/Error/Undo/Delete/Re-entry/CorrectionからWorkflow/Decision Rule/Template/Tool Usage/Exception/DoDを学習。誤操作を模倣せずOBSERVED/SUSPECTED_MISTAKE/CONFIRMED_MISTAKE/CORRECTED/VALIDATED/LEARNED_RULE/UNKNOWN/NEEDS_VALIDATIONを管理。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "docs/architecture/jarvis-video-teaching.md",
    "src/app/api/jarvis/teaching/route.ts",
    "src/app/jarvis/teach/page.tsx",
    "src/jarvis/teaching-runtime.ts",
    "src/orchestrator/demonstration-learning.ts"
  ],
  "test_refs": [
    "tests/demonstration-learning.test.ts",
    "tests/skill-synthesis-learning-acceptance.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Explicit owner-confirmed correction links and revalidated Skill references are wired. Verify real-device reuse; automatic inference of arbitrary mistakes and cross-platform native adapters remain incomplete. See docs/evidence/892-teaching-skills.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "PARTIAL_PATH_IDENTIFIED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/demonstration-learning.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-learning.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/teaching-lessons.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md",
    "runtime_refs": [
      "src/app/api/jarvis/teaching/route.ts",
      "src/jarvis/teaching-runtime.ts",
      "src/orchestrator/demonstration-learning.ts"
    ],
    "connection_notes": "Owner-authenticated teaching storage exists. learnDemonstration has no non-test caller in src/scripts; recording-to-correction-to-certified-Skill integration remains unproven. Video-only arbitrary workflow learning is not complete."
  }
}
```

### CORE-019

```json
{
  "id": "CORE-019",
  "title": "Long-Horizon",
  "description": "数時間〜数週間JobのCheckpoint/Stateを保持しReboot/Model change/Network loss/Process crashからResume。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/durable-task-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-durable-task-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-020

```json
{
  "id": "CORE-020",
  "title": "Risk / Capability Grant",
  "description": "Scope単位の自律範囲、Impact/Reversibility/Permission/Confidence/ScopeでRisk分類。Low実行、Medium snapshot/backup後実行、High/irreversible Human Gate。安全な継続を制御。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/risk-policy.ts"
  ],
  "test_refs": [
    "tests/risk-policy.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-021

```json
{
  "id": "CORE-021",
  "title": "Rollback First",
  "description": "File version/backup、Git、DB transaction/controlled migration、Previous Deploy、Settings Snapshot、JARVIS Stable/Candidateで可逆化。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-022

```json
{
  "id": "CORE-022",
  "title": "Self Modification",
  "description": "Stable→Candidate→Sandbox→Benchmark→Regression→Real-world Test→Canary→Promotion。Security Rootは自由変更させない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/self-improvement-runtime.ts"
  ],
  "test_refs": [
    "tests/gai-phase19-self-improvement.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-023

```json
{
  "id": "CORE-023",
  "title": "Privacy / Data Security",
  "description": "Public/Internal/Personal/Confidential/Highly Confidential/Credentials/Secretを分類。Local First/Minimization/Redaction/Tokenization/Vault/External Transfer Control/Encryption/Audit/Data Sovereignty/Air-gapped。SecretをLLM Contextに直接入れない。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "scripts/jarvis-secret-audit.mjs"
  ],
  "test_refs": [
    "tests/jarvis-secret-audit.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-024

```json
{
  "id": "CORE-024",
  "title": "Security Kernel",
  "description": "LLM外部でAction Request→Policy→Identity→Authorization→Runtime→Executionを強制。LLMをSecurity Boundaryにしない。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/security-kernel.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/policy-as-code.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-025

```json
{
  "id": "CORE-025",
  "title": "Agentic Security",
  "description": "Prompt Injection/Goal Hijack/Tool Misuse/Excessive Agency/Identity・Privilege Abuse/Disclosure/Improper Output/Supply Chain/Unexpected Execution/Memory・Context・Model・Data Poisoning/Unbounded Resourceを防ぐ。Web/PDF/email/OCR/tool outputはdataでGoal/Gate/Owner/Policy/Permissionを書換不可。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-026

```json
{
  "id": "CORE-026",
  "title": "Scoped Ephemeral Authorization",
  "description": "Job/Target/Operation/Timeに限定し終了後失効。Worker間Permission貸借禁止。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/orchestrator/capability-policy.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/security-kernel.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/policy-as-code.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-027

```json
{
  "id": "CORE-027",
  "title": "Agent Communication",
  "description": "内部通信Identity/AuthN/AuthZ/Integrity/Schema/Replay/Audit。Shared Goal/DoD/Evidence/Findings/Decisions/Files/Unknowns/Tasks/ResultsとSensitive Context ACL。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/orchestrator/dynamic-multi-agent-runtime.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/agent-communication.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-028

```json
{
  "id": "CORE-028",
  "title": "Network Default Deny",
  "description": "Job/Worker/Destination/Protocol/Duration単位の必要時許可を実行時強制。ネットワーク全体の原則拒否。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/egress-policy.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-029

```json
{
  "id": "CORE-029",
  "title": "Memory Trust",
  "description": "Source/Trust Level/Created By/At/Evidence/Expiry/Scope/Integrityを保持。外部文書のみで永続Memoryを更新不可。UNVERIFIED→VERIFIED→TRUSTED_FOR_ACTIONを強制。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts"
  ],
  "test_refs": [
    "tests/gai-memory.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-030

```json
{
  "id": "CORE-030",
  "title": "Runtime Control Plane",
  "description": "Identity/Capability/Policy/Runtime/Network/Secrets/Audit/Memory Trust/Agent Authentication/Emergency Shutdownを統合。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-031

```json
{
  "id": "CORE-031",
  "title": "Evaluation / Benchmark",
  "description": "Completion/Accuracy/Requirement/Intent/First-pass Acceptance/Human Intervention/Speed/Cost/Critical Error/Rollback/Long Horizon/API Dependency/Fact Verification/Org Compliance/Repeat Error/Security Incidentを測定。外部比較のInput/Goal/Environment/Permissions/Time/Resources/Evalを揃える。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/gai/benchmark.ts"
  ],
  "test_refs": [
    "tests/gai-foundation.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-032

```json
{
  "id": "CORE-032",
  "title": "Organization Digital Twin",
  "description": "Rule/Template/Workflow/Authority/Exception/Effective Date/Version/Source/Evidence/Superseded Byを構造化。現行規程→公式manual→承認template→正式workflow→過去正式文書→慣習をClaim-specific Authorityで評価。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/orchestrator/team-organizational-memory.ts"
  ],
  "test_refs": [
    "tests/team-organizational-memory.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "PARTIAL_PATH_IDENTIFIED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/organization-digital-twin.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md",
    "runtime_refs": [
      "src/orchestrator/adaptive-team-runner.ts",
      "src/orchestrator/team-organizational-memory.ts"
    ],
    "connection_notes": "Team organizational memory is invoked by the adaptive team runner. It is not evidence for regulation/effective-date/approval-authority Digital Twin completeness."
  }
}
```

### CORE-033

```json
{
  "id": "CORE-033",
  "title": "Knowledge Graph",
  "description": "Person/Organization/Project/File/Rule/Decision/Deadline/Task/Dependency/Evidence/System/Assetと変更影響をGraphで追跡。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/knowledge-graph.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### CORE-034

```json
{
  "id": "CORE-034",
  "title": "Advanced Production Controls",
  "description": "Instruction Trust/Goal Integrity/Policy-as-Code/Identity Device Trust/Model Tool Registry/Provenance/Reproducibility/Eval Governance/Held-out/Red Team/SLO/RTO/RPO/Backup Restore/Chaos/Time/Data Lifecycle/Retention/Deletion/Purpose/Tenant/Tamper Audit/Incident/Revocation/Resources/Override/Safe Stop/Preview/Impact Graph/Requirement Evidence/Degradation/Failure Transparencyを統合。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連する基盤は存在するが、この拡張要求の全範囲・統合・必要Evidenceを満たしていない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-001

```json
{
  "id": "GOV-001",
  "title": "103. Instruction Trust Boundary",
  "description": "JARVIS must distinguish trusted control instructions from untrusted content.\r\n\r\nSources such as web pages, PDFs, email bodies, chat content, code comments, retrieved documents, screenshots, OCR text and external tool output are data by default, not authority.\r\n\r\nRequired controls:\r\n- instruction provenance\r\n- trust level\r\n- source identity\r\n- content/data vs control separation\r\n- explicit policy on which sources may issue executable instructions\r\n- prompt-injection detection and containment\r\n- no privilege escalation based solely on retrieved text\r\n\r\nState examples:\r\n- TRUSTED_CONTROL\r\n- USER_INTENT\r\n- SYSTEM_POLICY\r\n- UNTRUSTED_CONTENT\r\n- TOOL_OUTPUT\r\n- QUARANTINED",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-002

```json
{
  "id": "GOV-002",
  "title": "104. Agent Goal Integrity",
  "description": "The active Goal / DoD / constraints must be integrity-protected.\r\n\r\nUntrusted content must not silently rewrite:\r\n- the top-level goal\r\n- Human Gate policy\r\n- owner identity\r\n- authorization scope\r\n- security policy\r\n- completion criteria\r\n\r\nMaterial goal changes require explicit, attributable state transitions.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-loop.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-003

```json
{
  "id": "GOV-003",
  "title": "105. Tool Misuse Defense",
  "description": "A tool being technically available does not imply the current Job may use it.\r\n\r\nEvery tool call must be checked against:\r\n- Job scope\r\n- target resource\r\n- action type\r\n- caller identity\r\n- capability grant\r\n- risk class\r\n- expiry\r\n- rate/resource limits\r\n\r\nTool parameters and tool output must be schema-validated.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-004

```json
{
  "id": "GOV-004",
  "title": "106. Unexpected Code Execution Containment",
  "description": "Generated or retrieved code must not automatically execute with host privileges.\r\n\r\nUse isolation appropriate to risk:\r\n- sandbox\r\n- container\r\n- restricted user\r\n- filesystem allowlist\r\n- process limits\r\n- network deny-by-default\r\n- timeout\r\n- output validation\r\n\r\nEscalation from sandbox to host execution is a separate policy decision.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. この要求全体を満たすmain実装を本監査では特定できていない。MISSINGは検索・監査範囲内の判定。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-005

```json
{
  "id": "GOV-005",
  "title": "107. Policy-as-Code Enforcement",
  "description": "Security and execution policy must be machine-enforced outside the LLM.\r\n\r\nAt minimum, policy evaluation must cover:\r\n- Human Gates\r\n- action risk\r\n- network access\r\n- secret access\r\n- worker capabilities\r\n- data classification\r\n- model eligibility\r\n- tenant scope\r\n- destructive actions\r\n- production operations\r\n\r\nPolicy decisions should produce durable audit evidence.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/orchestrator/risk-policy.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/security-kernel.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/policy-as-code.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-006

```json
{
  "id": "GOV-006",
  "title": "108. Identity and Device Trust",
  "description": "Every user, service, agent, worker and managed device must have a stable identity.\r\n\r\nWhere platform support allows, use device-trust signals such as:\r\n- signed device identity\r\n- secure local key storage\r\n- certificate/key rotation\r\n- device enrollment state\r\n- OS/platform integrity state\r\n- revoked/lost-device state\r\n\r\nA device ID string alone is not sufficient proof of trust.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-007

```json
{
  "id": "GOV-007",
  "title": "109. Model and Tool Registry",
  "description": "Maintain a versioned registry for all models and tools.\r\n\r\nRecord at least:\r\n- identifier\r\n- version\r\n- provider/origin\r\n- capabilities\r\n- modalities\r\n- cost class\r\n- latency profile\r\n- hardware requirements\r\n- data-classification eligibility\r\n- network requirement\r\n- evaluation results\r\n- known limitations\r\n- security status\r\n- approval state\r\n- deprecation state\r\n\r\nRouting must use registry state instead of model-name assumptions.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/gai/model-router.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-008

```json
{
  "id": "GOV-008",
  "title": "110. Provenance and Reproducibility",
  "description": "Material outputs must be traceable to their inputs and execution context.\r\n\r\nRecord, as appropriate:\r\n- Goal version\r\n- source versions\r\n- model/tool versions\r\n- code commit\r\n- prompt/policy version or stable hash\r\n- environment\r\n- time\r\n- retrieved evidence\r\n- deterministic calculation artifacts\r\n- verification result\r\n\r\nFor stochastic tasks, exact replay may be impossible; the system must preserve enough provenance to reproduce the evaluation conditions and investigate differences.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/gai/production-autonomy-runtime.ts",
    "src/orchestrator/research-delegation.ts",
    "src/orchestrator/autonomy-delegation.ts",
    "scripts/autonomy-cloud-run.ts",
    "src/orchestrator/research-transport.ts"
  ],
  "test_refs": [
    "tests/research-delegation-integration.test.ts",
    "tests/production-research-security.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1200-bounded-research-integration.md"
  ],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Retain the full requirement as PARTIAL. Review this bounded research integration; then integrate document/prose claim extraction and report presentation without promoting retrieved data to authority.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "candidate_audit": {
    "issue": 1200,
    "revision": "febc171aed0be8f82e3bba3902d91d6b66d3a59c",
    "implementation": "STRUCTURED_PUBLIC_JSON_FACTS_IN_EXISTING_CLOUD_EXECUTION_PATH",
    "connection": "UNIFIED_PLAN_TO_DELEGATION_TO_ACQUISITION_TO_RECEIPT_VERIFIER_TO_COMPASS_AND_WORK_STATE",
    "evidence_ref": "docs/evidence/1200-bounded-research-integration.md",
    "production_activation": "NOT_CONFIGURED",
    "scope": "Bounded structured claims only; automatic prose/document extraction, semantic entailment and universal fact report integration remain incomplete."
  }
}
```

### GOV-009

```json
{
  "id": "GOV-009",
  "title": "111. Evaluation Governance",
  "description": "Benchmarks must be separated into:\r\n- development\r\n- regression\r\n- held-out\r\n- red-team\r\n- real-world acceptance\r\n\r\nDo not continuously train/tune against the entire acceptance set and then claim unbiased performance.\r\n\r\nMetric definitions must be versioned.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/gai/benchmark.ts",
    "src/gai/external-benchmark-evidence.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/self-benchmark.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-010

```json
{
  "id": "GOV-010",
  "title": "112. SLO / Reliability Objectives",
  "description": "Define service-level objectives for operational JARVIS components.\r\n\r\nExamples:\r\n- availability\r\n- task queue latency\r\n- recovery time\r\n- verification latency\r\n- remote-control latency\r\n- worker reconnect time\r\n- failed-task rate\r\n\r\nTargets must be explicit per deployment rather than invented globally.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/release-ops.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-011

```json
{
  "id": "GOV-011",
  "title": "113. RTO / RPO / Disaster Recovery",
  "description": "For each durable state class define:\r\n- Recovery Time Objective (RTO)\r\n- Recovery Point Objective (RPO)\r\n- backup location\r\n- restore owner\r\n- encryption\r\n- retention\r\n- restore verification\r\n\r\nBackups do not count as working recovery until a restore test passes.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/release-ops.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-012

```json
{
  "id": "GOV-012",
  "title": "114. Chaos / Fault Injection Testing",
  "description": "Reliability claims must include controlled fault tests where safe.\r\n\r\nExamples:\r\n- process crash\r\n- worker disconnect\r\n- Wi-Fi loss\r\n- Internet loss\r\n- DNS failure\r\n- stale token\r\n- disk-full simulation\r\n- slow service\r\n- duplicate delivery\r\n- clock drift\r\n- corrupted cache\r\n\r\nNever perform destructive fault injection against production without an explicit gate.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/self-healing-runtime.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-013

```json
{
  "id": "GOV-013",
  "title": "115. Time Integrity",
  "description": "Distributed agent systems must treat time as a security and consistency dependency.\r\n\r\nMaintain controls for:\r\n- clock synchronization\r\n- timestamp provenance\r\n- token expiry\r\n- nonce windows\r\n- stale evidence\r\n- event ordering\r\n- deadline interpretation\r\n\r\nCritical ordering must not depend solely on a device's untrusted wall clock.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/worker-auth.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-014

```json
{
  "id": "GOV-014",
  "title": "116. Data Lifecycle Management",
  "description": "Data security must cover the full lifecycle, not only ingestion.\r\n\r\nFor each class of data define:\r\n- purpose\r\n- lawful/authorized use as applicable\r\n- collection scope\r\n- storage\r\n- replication\r\n- access\r\n- retention\r\n- archival\r\n- deletion\r\n- backup deletion behavior\r\n- export\r\n- provenance",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/data-lifecycle.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-015

```json
{
  "id": "GOV-015",
  "title": "117. Purpose Limitation",
  "description": "Data collected for one Job or purpose must not automatically become reusable global context.\r\n\r\nMemory promotion must check:\r\n- scope\r\n- user/organization policy\r\n- sensitivity\r\n- provenance\r\n- expiry\r\n- usefulness\r\n- conflict risk",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/data-lifecycle.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-016

```json
{
  "id": "GOV-016",
  "title": "118. Data Subject / Record Correction Propagation",
  "description": "When authoritative source data is corrected or deleted, derived memories, indexes, summaries and cached artifacts must be discoverable for revalidation, update or removal according to policy.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. この要求全体を満たすmain実装を本監査では特定できていない。MISSINGは検索・監査範囲内の判定。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-017

```json
{
  "id": "GOV-017",
  "title": "119. Tenant Isolation",
  "description": "Multi-organization deployments must isolate:\r\n- identity\r\n- secrets\r\n- memory\r\n- files\r\n- vector/search indexes\r\n- logs\r\n- tools\r\n- device fleets\r\n- policy\r\n- audit\r\n\r\nCross-tenant retrieval or action requires explicit authorization and must not occur through semantic similarity alone.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/security-kernel.ts",
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/policy-as-code.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-018

```json
{
  "id": "GOV-018",
  "title": "120. Audit Retention and Tamper Evidence",
  "description": "Important action and security logs must have:\r\n- actor identity\r\n- action\r\n- target\r\n- policy decision\r\n- time\r\n- outcome\r\n- evidence reference\r\n\r\nRetention must be configurable by organization/data class.\r\n\r\nFor high-assurance deployments, security-relevant audit records should be tamper-evident or append-only where practical.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/remote-assist-audit.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-019

```json
{
  "id": "GOV-019",
  "title": "121. Incident Response",
  "description": "JARVIS requires an incident lifecycle:\r\n\r\nDetect\r\n→ Contain\r\n→ Preserve Evidence\r\n→ Revoke/Isolate\r\n→ Recover\r\n→ Root Cause\r\n→ Corrective Action\r\n→ Post-incident Verification\r\n\r\nIncidents may include:\r\n- credential exposure\r\n- unauthorized action\r\n- prompt/goal hijack\r\n- malware/tool compromise\r\n- data leakage\r\n- fleet compromise\r\n- model/tool supply-chain issue",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. この要求全体を満たすmain実装を本監査では特定できていない。MISSINGは検索・監査範囲内の判定。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "NO_CODE_MAPPED",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-020

```json
{
  "id": "GOV-020",
  "title": "122. Revocation and Kill Propagation",
  "description": "Revoking a user, token, device, worker, model or tool must propagate to active sessions and queued work within a defined bound.\r\n\r\nA disabled identity must not remain effective merely because a worker is offline.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/revocation-registry.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-021

```json
{
  "id": "GOV-021",
  "title": "123. Resource Governance",
  "description": "Prevent unbounded agent loops and resource exhaustion across the distributed node fabric.\n\nControl:\n- maximum task runtime\n- token/model budget where applicable\n- per-node and fleet CPU/GPU/RAM\n- disk and data locality\n- network\n- power/thermal constraints where available\n- child-agent count\n- retry count\n- parallelism\n- recursive planning depth\n- migration/rebalance budgets\n\nBudget exhaustion or node loss must produce a resumable, explicit state or safe fallback rather than silent truncation. Resource governance must not turn one node failure into a global stop when another authorized path remains.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/gai/durable-task-runtime.ts",
    "docs/architecture/goriq-distributed-node-fabric.md"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-022

```json
{
  "id": "GOV-022",
  "title": "124. Human Override and Safe Stop",
  "description": "The owner/operator must have a dependable way to:\r\n- pause a Job\r\n- pause a Worker\r\n- pause the Fleet\r\n- revoke capabilities\r\n- stop remote control\r\n- force read-only mode\r\n- invoke emergency shutdown\r\n\r\nSafe stop must preserve sufficient state for later investigation/resume when possible.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/jarvis/policy-engine.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-023

```json
{
  "id": "GOV-023",
  "title": "125. Action Preview for Material Changes",
  "description": "For material but reversible operations, JARVIS should be able to generate a machine-readable preview:\r\n- intended action\r\n- target\r\n- expected changes\r\n- risk\r\n- rollback path\r\n- verification plan\r\n\r\nThis supports Human Gates without turning every low-risk action into a confirmation dialog.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/simulation.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-024

```json
{
  "id": "GOV-024",
  "title": "126. Change Impact Graph",
  "description": "Before material changes, JARVIS should estimate impacted assets using links among:\r\n- requirement\r\n- code\r\n- database\r\n- API\r\n- workflow\r\n- device\r\n- deployment\r\n- organization rule\r\n- test\r\n- evidence\r\n\r\nThis extends Living Specification + Knowledge Graph into operational change control.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/knowledge-graph.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-025

```json
{
  "id": "GOV-025",
  "title": "127. Requirement-to-Evidence Traceability",
  "description": "Every production requirement must map to:\r\n- implementation\r\n- tests\r\n- required evidence class\r\n- observed evidence\r\n- limitations\r\n- last verified version/commit\r\n\r\nA requirement is not complete while the required evidence slot is empty. Ownerが採用した会話要求をIDEA/PROPOSEDと区別し、出典・採用状態・既存要件への意味対応・supersede履歴を保持してPRODUCT_SPEC/JSON mirrorへ同期する。採用済み要求の仕様未同期は完了扱いにしない。重大変更は既存Human Gateを維持する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "scripts/validate-jarvis-requirements.mjs",
    "scripts/jarvis-requirement-audit.mjs",
    "src/orchestrator/owner-requirement-intake.ts",
    "src/orchestrator/owner-requirement-canonical.ts",
    "scripts/jarvis-owner-spec-sync.mjs",
    "scripts/jarvis-broker.ts",
    "src/compass/store.ts",
    "src/orchestrator/goal-loop.ts",
    "scripts/jarvis-spec-publisher.mjs",
    "src/orchestrator/requirements-proxy.ts",
    "src/app/api/jarvis/requirements/route.ts",
    "scripts/jarvis-additional-inventory.mjs",
    "scripts/jarvis-requirement-workflow.mjs",
    "src/orchestrator/owner-conversation.ts",
    "src/app/jarvis/tasks/RequirementsPanel.tsx"
  ],
  "test_refs": [
    "tests/jarvis-requirement-traceability.test.mjs",
    "tests/owner-requirement-intake.test.ts",
    "tests/owner-requirement-ingress.test.ts",
    "tests/owner-requirement-gate.test.ts",
    "tests/owner-specification-sync.test.mjs",
    "tests/jarvis-spec-publisher.test.mjs",
    "tests/requirements-proxy.test.ts",
    "tests/owner-conversation.test.ts",
    "tests/owner-requirement-additions.test.mjs",
    "tests/owner-requirement-workflow.test.mjs",
    "scripts/verify-owner-requirement-ui.mjs"
  ],
  "evidence_refs": [
    "docs/evidence/1205-reverse-traceability.md",
    "docs/evidence/1205-live-owner-intake.md",
    "docs/evidence/1205-spec-publisher.md",
    "docs/evidence/1205-owner-spec-completion.md"
  ],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Mac manual-only hook gate approved/applied; complete exact-head CI/review and main CI. Production activation must preserve credentials and physical holds. Broader audit/semantic routes remain.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  },
  "source_decisions": [
    "owner-1205-living-specification"
  ],
  "candidate_audit": {
    "issue": 1205,
    "revision": "0b1c4a7fd9f52c2548a3e62261d6423c23c55e59",
    "implementation": "ADDITIVE_IDS_SAVED_CONVERSATION_OWNER_UI",
    "connection": "BROKER_HTTP_BROWSER_QA_AND_BOUNDED_PUBLISHER_FIXTURE",
    "evidence_ref": "docs/evidence/1205-owner-spec-completion.md",
    "production_activation": "MAC_HOOK_APPROVED_CANDIDATE_PENDING_CI_PRODUCTION_NOT_APPLIED",
    "scope": "Requested software paths tested; arbitrary language/all-route audit and applicable physical acceptance not claimed."
  }
}
```

### GOV-026

```json
{
  "id": "GOV-026",
  "title": "128. Capability Degradation Contract",
  "description": "When a preferred capability is unavailable, the system must explicitly choose among:\r\n- fallback model\r\n- fallback tool\r\n- lower-capability mode\r\n- offline continuation\r\n- waiting state\r\n- Human escalation\r\n\r\nSilent quality degradation is prohibited for material tasks.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/gai/offline-first-runtime.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-027

```json
{
  "id": "GOV-027",
  "title": "129. Compliance / Organization Governance Profile",
  "description": "Organizations need a deployable policy profile containing, as applicable:\r\n- approved models\r\n- approved tools\r\n- permitted data regions\r\n- retention\r\n- audit rules\r\n- Human Gate thresholds\r\n- network destinations\r\n- device policy\r\n- working hours/quiet hours\r\n- records rules\r\n- required citations/evidence\r\n- legal/regulatory controls supplied by that organization\r\n\r\nJARVIS must not invent legal compliance. It must map configured controls and evidence to the applicable requirement set.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. Component software exists in unmerged #884; actual execution-path integration and requirement-wide evidence remain incomplete.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Review/reuse staged implementation with current main; wire and verify required execution path. Wire the component into the applicable authenticated execution path, add integration/security acceptance, then obtain all required evidence classes. See docs/audit/887-completion-integration.md.",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "STAGED_CODE_ONLY",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [
      "https://github.com/haji84/AI-/blob/6af365ceb1b52b9111f98760da8d352449632871/src/jarvis/organization-digital-twin.ts"
    ],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### GOV-028

```json
{
  "id": "GOV-028",
  "title": "130. Accessibility and Failure Transparency",
  "description": "Autonomous operation must remain inspectable when things fail.\r\n\r\nUser-facing status should distinguish:\r\n- waiting\r\n- blocked\r\n- retrying\r\n- degraded\r\n- failed\r\n- Human Gate\r\n- platform limited\r\n- verified complete\r\n\r\nDo not collapse all non-success states into generic `error`.",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY"
  ],
  "implementation_refs": [
    "src/app/jarvis/connectivity-status.ts",
    "src/app/jarvis/accessibility-preferences.ts"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. 関連基盤のみ存在。この拡張要求の全条件を強制する統合機能とEvidenceは未完成。関連ファイルは要件全体の実装済みを意味しない。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "関連する既存基盤を再利用し、要求の各条件・DoDを細分化して不足実装と検証Evidenceを追加する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "NOT_REQUIRED",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-AX-001

```json
{
  "id": "DEV-AX-001",
  "title": "Android 8対応",
  "description": "Android 8/8.1の既存Worker登録・credentialを保持し、対応する画面取得・tap等の遠隔操作を提供する。OSの画面共有許可を明示し、必要な許可を再起動後に偽って保持しない。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/build.gradle.kts",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-remote-wake.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. PR #860にstaged実装があるが監査mainへ未統合。対象実機への配信・検証未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存登録を維持し署名系列を確認して1台canaryで検証。OS承認を回避せず、進行中の登録を妨げないタイミングで段階展開する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-AX-002

```json
{
  "id": "DEV-AX-002",
  "title": "Worker自動更新",
  "description": "OS自体ではなくJARVIS Workerを更新する。同じ署名系列の正当な新版を認証・検証し、既存identity/configを保持。各端末のinstalled/available version・更新状態・失敗原因を表示。管理端末以外のOS確認は迂回しない。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/UpdateManager.kt",
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/UpdateInstallReceiver.kt"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. PR #858にstaged実装があるが監査mainへ未統合。対象実機への配信・検証未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存登録を維持し署名系列を確認して1台canaryで検証。OS承認を回避せず、進行中の登録を妨げないタイミングで段階展開する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-AX-003

```json
{
  "id": "DEV-AX-003",
  "title": "画面OFFから自動復帰",
  "description": "遠隔処理前に消灯したunlocked端末をbounded deadlineで起こし、状態を再観測して続行。locked/OS拒否/期限切れは明示停止しlock解除を迂回しない。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/TaskExecutor.kt"
  ],
  "test_refs": [
    "tests/jarvis-remote-wake.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. PR #862にstaged実装があるが監査mainへ未統合。対象実機への配信・検証未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存登録を維持し署名系列を確認して1台canaryで検証。OS承認を回避せず、進行中の登録を妨げないタイミングで段階展開する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```

### DEV-AX-004

```json
{
  "id": "DEV-AX-004",
  "title": "登録中の更新保護",
  "description": "複数Androidを登録している間、更新で登録・identity・pending enrollmentを壊さない。進行中タスク・画面共有・遠隔入力との競合も避け、認証/署名検証とcanary後の段階展開を行う。",
  "phase": "P4",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "android/jarvis-worker/app/src/main/java/ai/jarvis/worker/UpdateManager.kt"
  ],
  "test_refs": [],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "Expanded requirement reconciled from staged ledger; main runtime integration and required evidence remain to be verified. PR #860にstaged実装があるが監査mainへ未統合。対象実機への配信・検証未完了。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "既存登録を維持し署名系列を確認して1台canaryで検証。OS承認を回避せず、進行中の登録を妨げないタイミングで段階展開する。",
  "last_verified_commit": null,
  "delivery_audit": {
    "main_revision": "278d17c28528476f12bc6f9b8d5221ea340686b9",
    "implementation": "MAIN_CODE_PRESENT",
    "connection": "RUNTIME_ACCEPTANCE_REQUIRED",
    "physical": "PENDING",
    "staged_revision": "6af365ceb1b52b9111f98760da8d352449632871",
    "staged_implementation_refs": [],
    "audit_ref": "docs/evidence/1188-requirements-windows.md"
  }
}
```


## GORIQ (formerly JARVIS) Cognitive Core / Primary Brain

Owner instruction 2026-09-23, Issue #1216. Full normative integration contract: [Cognitive Core architecture](architecture/goriq-cognitive-core.md). The local Primary Brain proposes reasoning and plans; existing Goal/Gate/State authority remains unchanged. External AI is optional expertise, not a runtime dependency. No new paid-provider, credential or permission path is authorized. Existing R8/R14/R16/R17 research evidence is reused only within its original scope. See [delivery stages](goriq-cognitive-status.json) for SPECIFIED/IMPLEMENTED/TESTED/INTEGRATED/VERIFIED/EXPERIMENTAL distinctions. These stages do not replace canonical evidence statuses.

### OWN-001

```json
{
  "id": "OWN-001",
  "title": "GORIQ Cognitive Core / Local Primary Brain",
  "description": "Integrate the existing GAI execution, memory, world model, research and governed learning assets into one durable local-first cognition loop. Owner scope includes PrimaryBrainAdapter, unknown-task experiments, failure/correction/strategy recall, skill synthesis, historical import, optional verified expert learning, privacy-separated users, local training candidate pipeline, independence benchmarks, sandboxed improvement and offline recovery. Full contract: docs/architecture/goriq-cognitive-core.md; delivery stages: docs/goriq-cognitive-status.json. External AI availability is not a local-work stop condition.",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/cognitive-core.ts",
    "src/gai/primary-brain.ts",
    "src/gai/cognitive-state.ts",
    "src/gai/cognitive-learning.ts",
    "src/gai/cognitive-learning-data.ts",
    "src/gai/cognitive-local-work.ts",
    "src/gai/cognitive-service.ts",
    "src/orchestrator/compass-goal-execution-adapter.ts",
    "src/app/api/jarvis/cognitive/route.ts",
    "src/gai/cognitive-local-outcomes.ts",
    "src/gai/cognitive-host-config.ts",
    "src/gai/cognitive-material-intake.ts",
    "src/gai/cognitive-history.ts",
    "src/app/jarvis/tasks/CognitivePanel.tsx",
    "src/app/jarvis/tasks/CognitiveMaterials.tsx",
    "src/app/jarvis/tasks/CognitiveLearning.tsx",
    "src/orchestrator/cognitive-material-proxy.ts",
    "src/app/api/jarvis/cognitive/materials/route.ts",
    "src/app/api/jarvis/cognitive/learning/route.ts",
    "src/orchestrator/cognitive-goal-input.ts",
    "src/orchestrator/cognitive-goal-refinement.ts",
    "src/compass/store.ts",
    "src/app/api/jarvis/cognitive/goal/route.ts",
    "src/app/jarvis/tasks/CognitiveGoalCriteria.tsx",
    "src/app/api/jarvis/cognitive/goal/proposal/route.ts",
    "src/gai/cognitive-operation.ts",
    "src/gai/cognitive-research.ts",
    "src/gai/research-loop.ts",
    "src/gai/world-model-calibration.ts"
  ],
  "test_refs": [
    "tests/goriq-cognitive-core.test.ts",
    "tests/goriq-cognitive-runtime.test.ts",
    "tests/goriq-cognitive-acceptance.test.ts",
    "tests/cognitive-learning.test.ts",
    "tests/cognitive-learning-data.test.ts",
    "tests/goriq-cognitive-proxy.test.ts",
    "tests/goriq-cognitive-outcomes.test.ts",
    "tests/goriq-cognitive-outcome-runtime.test.ts",
    "tests/goriq-cognitive-config.test.ts",
    "tests/goriq-cognitive-broker.test.ts",
    "tests/goriq-cognitive-recovery.test.ts",
    "tests/cognitive-history.test.ts",
    "tests/goriq-cognitive-history-service.test.ts",
    "tests/goriq-cognitive-correction-boundary.test.ts",
    "tests/goriq-cognitive-material-proxy.test.ts",
    "tests/goriq-material-intake.test.ts",
    "tests/goriq-material-review.test.ts",
    "tests/goriq-cognitive-legacy-ui.test.mjs",
    "scripts/goriq-cognitive-browser-smoke.mjs",
    "tests/cognitive-goal-refinement.test.ts",
    "tests/cognitive-goal-store.test.ts",
    "tests/goriq-cognitive-goal-service.test.ts",
    "tests/goriq-cognitive-goal-review.test.ts",
    "tests/goriq-goal-proposal-brain.test.ts",
    "tests/goriq-goal-proposal-service.test.ts",
    "tests/goriq-goal-proposal-review.test.ts",
    "scripts/goriq-local-goal-proposal-smoke.ts",
    "tests/cognitive-operation-learning.test.ts",
    "tests/goriq-operation-runtime.test.ts",
    "tests/goriq-operation-review.test.ts",
    "tests/goriq-research-calibration.test.ts",
    "tests/goriq-research-boundary.test.ts",
    "tests/goriq-research-review.test.ts"
  ],
  "evidence_refs": [
    "docs/evidence/1216-cognitive-core.md",
    "docs/audit/goriq-cognitive-brain-audit.md",
    "docs/audit/goriq-cognitive-learning-audit.md"
  ],
  "status": "PARTIAL",
  "blocker": "Local Goal/material execution, inert cross-Goal operation candidates and bounded evidence-bound R16 prediction calibration are integrated. Real measured skill gain, general semantic fidelity/novel executable skills, historical revalidation, teaching integration, R16 tool experiments/R17 promotion, model training and physical/cross-device acceptance remain. Synthetic calibration comparisons are not real task-success evidence; ordinary runtime lacks independent heldout trials.",
  "platform_limit": null,
  "fallback": null,
  "next_action": "Verify exact-commit research boundary/calibration CI. Preserve frozen train/heldout separation and zero comparison when evidence is absent; then implement authoritative independent evaluation collection and bounded skill/research execution with actual oracles, while completing semantic/teaching/history/model integration without weakening gates.",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-cc6f2a30e8336d322129e2972d1e8f90"
  ]
}
```

### OWN-002

```json
{
  "id": "OWN-002",
  "title": "G-01 正本からの目標解決と保留の分離",
  "description": "**G-01**　[AGENTS.md](https://github.com/haji84/AI-/blob/2c7ea721994fd2d021ccfaf9b2a2c94bcb380b41/AGENTS.md)に沿って Unified Intake → Goal Resolver → Goal Controller の経路を使う。新たな正本や二重の実行管理を作らない。既存目標の変更は所有者の決定経路に渡す。\n\n**補足12** **G-01／#1944**　引き継ぎの掲載場所と開発の承認範囲を分ける。#1944本文には保全作業の制限がある。最新の所有者指示と既存のGoal Resolverで本体開発に対応するJobへ接続し、PR #1998の署名待ちや旧HOLDを勝手に解除しない。許可・環境待ちの間も独立試験は進める。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-controller-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-controller-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、正本からの目標解決と保留の分離の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-7449e3d46e3b1a23d635622dd6cf929c"
  ]
}
```

### OWN-003

```json
{
  "id": "OWN-003",
  "title": "G-02 全件照合と証拠の継承",
  "description": "**G-02**　[正式仕様](https://github.com/haji84/AI-/blob/2c7ea721994fd2d021ccfaf9b2a2c94bcb380b41/docs/JARVIS_PRODUCT_SPEC.md)と[要件台帳](https://github.com/haji84/AI-/blob/2c7ea721994fd2d021ccfaf9b2a2c94bcb380b41/docs/jarvis-requirements.json)を照合する。基準版の配列は341件、固有IDも341件。全件の意味・実装・証拠の一致は未確認。既存の検証・逆引き監査・継承検査を維持する。\n\n**補足05** **未決定事項（私用要件書の12章に相当）**　情報源の範囲、保持期限、復旧時間・消失許容幅、追加予算、利益の下限と尺度、手取りの対象範囲、安定とみなす期間、販売承認の単位、利用者試験の人数と合格値は未確定。設定が必要な処理のみ保留。支出を許可する初期値は置かない。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/orchestrator/goal-controller-runtime.ts"
  ],
  "test_refs": [
    "tests/goal-controller-runtime.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、全件照合と証拠の継承の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-b505de88e0be023a2ea605f4cd6e524b"
  ]
}
```

### OWN-004

```json
{
  "id": "OWN-004",
  "title": "M-01 日本語の訂正検索と案件分離",
  "description": "**M-01 日本語検索**　[記憶ストア](https://github.com/haji84/AI-/blob/2c7ea721994fd2d021ccfaf9b2a2c94bcb380b41/src/gai/memory-store.ts)に「動画の素材は四秒」信頼度1.0、「研究費の上限は千円」0.9を保存。後者を同一IDで「研究費の上限はゼロ円」に訂正して再起動。現状は「研究費」で動画が首位。\n\n**合格条件**　全文・「研究費」・「研究費の上限はいくら？」で訂正版を首位にし、「天気」は該当なし。ID指定、削除、別案件の遮断も試す。部品と会話画面を別々に判定する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts",
    "src/app/chat-memory.ts",
    "src/app/CommandChat.tsx",
    "src/gai/memory-search.ts",
    "src/gai/cognitive-core.ts",
    "src/gai/cognitive-learning.ts"
  ],
  "test_refs": [
    "tests/gai-memory-v11.test.ts",
    "tests/chat-memory-correction.test.ts",
    "tests/cognitive-learning.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、日本語の訂正検索と案件分離の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-799c66c770c06f6e4325f7c912e7a85f"
  ]
}
```

### OWN-005

```json
{
  "id": "OWN-005",
  "title": "M-02 複数書込と障害後の確定記憶",
  "description": "**M-02 更新競合**　空状態を2つの書き手が先に読み、異なるIDのA、Bを順に保存すると3回中3回Bだけ残った。上位の書込制御は未確認。全経路を調べ、単一書込または取引単位の排他・競合検知を選ぶ。\n\n**合格条件**　書込順の反転、同時更新、再起動でも別IDは両方保持。同一IDの衝突は検出し、黙って上書きしない。障害注入後も確定済み記録を失わない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/memory-store.ts",
    "src/gai/memory-integration.ts",
    "src/app/chat-memory.ts",
    "src/app/CommandChat.tsx"
  ],
  "test_refs": [
    "tests/gai-memory-v11.test.ts",
    "tests/chat-memory-correction.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、複数書込と障害後の確定記憶の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-cd4f879b439835732529b7a33543962f"
  ]
}
```

### OWN-006

```json
{
  "id": "OWN-006",
  "title": "P-01 意図と独立評価",
  "description": "| P-01 | 所有者の意図と独立した評価を区別する。 | 「本当に？」に根拠を再確認。新事実がなければ理由を示し、誤りなら訂正する。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、意図と独立評価の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-b75979bf5f80bbd56f6dbf38c91d2a3b"
  ]
}
```

### OWN-007

```json
{
  "id": "OWN-007",
  "title": "P-02 期間別記憶と再開",
  "description": "| P-02 | 短期・中期・長期に分け、経験、知識、技能、失敗、興味、所有者と各AIの履歴を参照する。 | 翌日「昨日の続き」で対象と未完箇所を示す。複数候補で結果が変われば一点確認。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/cognitive-core.ts",
    "src/gai/cognitive-learning.ts"
  ],
  "test_refs": [
    "tests/cognitive-learning.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、期間別記憶と再開の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-1b6d51ca54a574dbfd783eb4a6daf3f7"
  ]
}
```

### OWN-008

```json
{
  "id": "OWN-008",
  "title": "P-03 出典と認識の確度",
  "description": "| P-03 | 本人の明言・観測・推測・未確認を分ける。出典、時刻、適用範囲、訂正元、期限を持つ。 | 閲覧した商品を購入希望と断定しない。新しい訂正と今回限定の例外を区別する。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/memory-integration.ts",
    "src/app/chat-memory.ts",
    "src/app/CommandChat.tsx",
    "src/gai/memory-search.ts"
  ],
  "test_refs": [
    "tests/gai-memory-v11.test.ts",
    "tests/chat-memory-correction.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、出典と認識の確度の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-331e28cb135710ff62873f6f5d7b5a4e"
  ]
}
```

### OWN-009

```json
{
  "id": "OWN-009",
  "title": "P-04 記憶の制御と消去の継承",
  "description": "| P-04 | 記憶の一覧、採用理由、訂正、削除、持出しを提供する。 | 削除後に索引・同期先・復元から勝手に復活しない。保留中の削除範囲を示す。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/memory-integration.ts",
    "src/app/chat-memory.ts",
    "src/app/CommandChat.tsx"
  ],
  "test_refs": [
    "tests/gai-memory-v11.test.ts",
    "tests/chat-memory-correction.test.ts"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、記憶の制御と消去の継承の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-523604e48c43c199242483d6e5b5161f"
  ]
}
```

### OWN-010

```json
{
  "id": "OWN-010",
  "title": "P-05 同意別の日常学習",
  "description": "| P-05 | 許可した生活情報から関心や繰り返し作業を発見し、改善案を示す。 | 参照元を表示。連携停止後の新規取得はゼロ。誤推定を訂正できる。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、同意別の日常学習の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-bc09319443e90720db8ee5a2dbf80fb0"
  ]
}
```

### OWN-011

```json
{
  "id": "OWN-011",
  "title": "P-06 操作の根拠と学習支援",
  "description": "| P-06 | 所有者が望むときに理由や技術を学べる。 | 実行した操作、根拠、比較案、やり直し方を初心者向けに説明できる。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、操作の根拠と学習支援の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-b12d222eb41c6b633b9c47a02b2e9338"
  ]
}
```

### OWN-012

```json
{
  "id": "OWN-012",
  "title": "A-01 下位目標の選択と本人の負担",
  "description": "**A-01**　所有者の明示依頼、既存の約束、収益維持、研究開発の期限・期待効果・費用を比較する。提案した長期目標を所有者の確定目標と混同しない。自由研究と街の描画は本来の作業に影響する前に縮小する。\n\n**補足01** **A-01／D-03／08章**　通常業務で所有者に必須となる作業時間を原則ゼロに近づける。本人が興味で参加する時間と分けて記録し、途中退出後も継続する。承認を省いて必須時間を減らさない。例として承認5分と任意研究2時間は別々に表示する。\n\n**補足06** **A-01／P-02／C-01**　数値目標が未入力でも、許可された情報から保有資産、過去の未完案、需要、本人の価値観を照合して下位目標を提案する。新技術で再挑戦できる過去案を発見したら理由を示す。確定目標や権限は自分で変えない。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、下位目標の選択と本人の負担の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-4096b5dc9b63b3b17e96b8c7b598ec33"
  ]
}
```

### OWN-013

```json
{
  "id": "OWN-013",
  "title": "A-02 リスク別の異論と再考",
  "description": "**A-02**　助言、代替案、専門家会議、一時保留と再確認を、損失・信用・個人情報・復元可能性に応じて使い分ける。異論と採用理由を残す。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、リスク別の異論と再考の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-b39c47b2d3732f81a45b00f9572dcd8d"
  ]
}
```

### OWN-014

```json
{
  "id": "OWN-014",
  "title": "A-03 承認の対象版と失効",
  "description": "**A-03**　申請には対象版、費用、根拠、影響、代替案、復元方法を付ける。承認・条件付き承認・修正・保留・却下を選べる。対象変更、撤回、失効時は再判定。保留中は独立作業を継続する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、承認の対象版と失効の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-2c354b9317b550b6491aae9ad49612a0"
  ]
}
```

### OWN-015

```json
{
  "id": "OWN-015",
  "title": "S-01 人格と履歴の継承",
  "description": "| S-01 | 各AIが名前、外見、声、話し方、趣味、長期目標を選ぶ。個別の記憶・専門性・成長履歴を維持。 | 再起動と担当変更後も本人の履歴を取り違えない。変更前後を表示できる。 |\n\n**補足08** **P-02／S-01〜03／D-07**　GORIQ自身も交流から話し方や判断傾向が育つ。各AIの関係、過去の意見と変更理由を追跡し、モデル交換後も継承する。異論と主への直接相談経路を残す。人格が変わっても事実、承認、停止条件を変えない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、人格と履歴の継承の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-5b4f843959acde65c176c634a269c73b"
  ]
}
```

### OWN-016

```json
{
  "id": "OWN-016",
  "title": "S-02 相互指摘と偏りの検証",
  "description": "| S-02 | 好奇心、慎重さ、競争心などの行動傾向を持たせ、経験と相互指摘で調整する。 | 執着や過信を指摘できる。親しい相手への評価の偏りを匿名再評価で確認する。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、相互指摘と偏りの検証の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-fca4e59075b582084e7fee96a23c5808"
  ]
}
```

### OWN-017

```json
{
  "id": "OWN-017",
  "title": "S-03 独立案と共同研究",
  "description": "| S-03 | 複数案を独立に作り、議論、共同研究、相互教育、師弟・競争関係を支援する。 | 反対案と少数意見、根拠、決定、反証条件を残す。多数決だけで事実を確定しない。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、独立案と共同研究の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-d77f89d36572354428ad0fa6fa2e03ac"
  ]
}
```

### OWN-018

```json
{
  "id": "OWN-018",
  "title": "S-04 技能の不足と役割の提案",
  "description": "| S-04 | 必要な技能の不足を検出し、担当追加、兼務、チーム公募、スカウトを提案する。 | 既存能力との重複を調べ、費用と効果を比較。枠を超える追加起動を止める。 |\n\n**補足09** **S-04〜06**　既存の実行役割と、固有履歴を持つ専門AIを区別。必要なら能力不足を確認し、予算内で役割の新設、訓練、試験、再配置を行う。本人の異動希望を扱う。評価者も匿名課題と後日の実績で検証する。評価対象が不利な記録を消せないようにする。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、技能の不足と役割の提案の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-71c8462c6226dd1df0acce6c16a9ccb1"
  ]
}
```

### OWN-019

```json
{
  "id": "OWN-019",
  "title": "S-05 人事と能力継承",
  "description": "| S-05 | 人事評価、表彰、昇降格、本人希望の異動、専門職・管理職の両経路を扱う。 | 原因調査→再教育→再評価→配置転換→最終評価→退役。退役後は実行停止し、有用な経験を継承。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、人事と能力継承の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-d64ebd55b5999ab8bc3c6005a4d7872e"
  ]
}
```

### OWN-020

```json
{
  "id": "OWN-020",
  "title": "S-06 経営評価と移譲審査",
  "description": "| S-06 | GORIQも監査対象。優れた手法を先に取り込み、同条件で経営能力を再比較する。 | 他AIがなお優れる場合は移譲案を所有者に提出。承認後もGORIQは相棒として残る。 |",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、経営評価と移譲審査の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-8f6cd453fd4576de15115ad48785ed5f"
  ]
}
```

### OWN-021

```json
{
  "id": "OWN-021",
  "title": "R-01 弱点抽出と学習手順の比較",
  "description": "**R-01**　失敗、所有者の手直し、作業時間、未知の課題から弱点を抽出する。別の道具で済む場合は推論を省く。モデル名、版、入力、所要時間、手直し量、費用を記録して比較する。\n\n**補足10** **R-01〜04／D-02**　未知のアプリや技能は、公式情報を調べ、隔離素材で練習し、結果を検証して再利用する。足りないツールは自作候補にする。学習過程や評価方法自体の改善も研究対象。自由研究が納期や資源枠に影響する場合は停止し、余力回復後に再開する。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、弱点抽出と学習手順の比較の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-f2afff54839eeb6740064e528e6d75ff"
  ]
}
```

### OWN-022

```json
{
  "id": "OWN-022",
  "title": "R-02 出典を持つ自主研究",
  "description": "**R-02**　研究テーマを自ら選び、公開資料、実験、異分野の知見から仮説を立てる。出典、利用条件、再現手順、失敗例、未確認点を残す。面白い発見は所有者に知らせ、共同研究に参加できるようにする。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、出典を持つ自主研究の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-a4cb89cc9f6d93970e3c2880ab7ccac9"
  ]
}
```

### OWN-023

```json
{
  "id": "OWN-023",
  "title": "R-03 未知課題評価と悪化時の復元",
  "description": "**R-03**　記憶追加、手順変更、コード変更、モデル切替、追加学習を区別する。独立した未学習課題で旧版と比較し、品質、誤り、費用、既存能力の低下を確認する。重大な変更は承認後に段階導入し、悪化時は旧版に戻す。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、未知課題評価と悪化時の復元の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-fdfe1b09a149bf42732b94c67482dbf2"
  ]
}
```

### OWN-024

```json
{
  "id": "OWN-024",
  "title": "R-04 独自モデルと外部依存の検証",
  "description": "**R-04**　小型モデル、検索、圧縮、専用処理、複数端末での役割分担を比較する。学習許諾のないデータや個人記憶を販売モデルに混入させない。独自モデルが既存モデルを超えるかは実験で判定する。\n\n**補足11** **R-04／07章**　独自モデルと独自学習法は研究目標。外部AI停止時にどの作業をどの品質で継続できたかを測定する。分類と検索の成功だけで全業務の自立を宣言しない。",
  "phase": "P7",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、独自モデルと外部依存の検証の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-f51c6ed872b467c0883f9942e2480fa9"
  ]
}
```

### OWN-025

```json
{
  "id": "OWN-025",
  "title": "V-01 実績に対応する街の成長",
  "description": "**V-01**　小さなオフィスから始め、AI自身が必要な施設・景観・配置を考える。新事業、研究成果、教育、退役など実際の履歴を街に反映し、所有者が会議や個別対話に移動できる。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、実績に対応する街の成長の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-e3efad5d68418e026f9ea312388439b3"
  ]
}
```

### OWN-026

```json
{
  "id": "OWN-026",
  "title": "V-02 描画停止と業務の保全",
  "description": "**V-02**　閲覧していない間は描画を止める。描画なし・ありで主要業務の時間と資源消費を比較し、予算超過や納期への影響時は縮小・停止。街の停止中も本体が動くことを確認する。",
  "phase": "P5",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、描画停止と業務の保全の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-564e135669599bc47618c2a46449716b"
  ]
}
```

### OWN-027

```json
{
  "id": "OWN-027",
  "title": "B-01 私用目標と手取りの区分",
  "description": "- B-01 年間手取りを売上、利益、入金と区別。目標超過の判定は設定値との厳密な比較で行い、未設定は未判定。\n\n**補足02** **B-01**　月間手取りは生活の段階別に非公開設定し、事業の月間最低利益・年間手取り目標と別管理。税・社会保険・必要経費の控除と生活費を分け、同じ支出を二重に引かない。年額超過条件は等額で未達。退職判断は所有者に留保する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/business-comparison.ts",
    "scripts/goriq-business-local.mjs"
  ],
  "test_refs": [
    "tests/business-comparison.test.ts",
    "tests/goriq-business-local.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、私用目標と手取りの区分の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-f83355cd161334921bc68ca0f6fe2a1d"
  ]
}
```

### OWN-028

```json
{
  "id": "OWN-028",
  "title": "B-02 証憑と投資回収",
  "description": "- B-02 既存投資、利用料、電力、機器費の帰属と未回収額を証拠付きで管理。二重控除を避ける。\n\n**補足03** **B-02・03**　証憑のない支出は未確認。所有者の時間は別記。毎月の維持費を賄い、過去の未回収投資を優先して回収する。報酬の原資は確定した余剰利益の範囲だけ。赤字中に報酬目的の追加支出をしない。売上増だけでは報酬を出さない。配分は要承認。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/business-comparison.ts",
    "scripts/goriq-business-local.mjs"
  ],
  "test_refs": [
    "tests/business-comparison.test.ts",
    "tests/goriq-business-local.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、証憑と投資回収の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-0b3762aa144eae8af40df2acbebeeecb"
  ]
}
```

### OWN-029

```json
{
  "id": "OWN-029",
  "title": "B-03 余剰と配分権限",
  "description": "- B-03 追加有料APIは禁止。赤字時は支出を伴う報酬なし。利益の配分は別途承認。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/business-comparison.ts",
    "scripts/goriq-business-local.mjs"
  ],
  "test_refs": [
    "tests/business-comparison.test.ts",
    "tests/goriq-business-local.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、余剰と配分権限の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-1a2b1d11ac9caba6d2db29901f83f00d"
  ]
}
```

### OWN-030

```json
{
  "id": "OWN-030",
  "title": "B-04 全シナリオでの事業配分",
  "description": "- B-04 同時不振、入金遅延、費用上昇を含む条件で下限を検査し、条件を満たす候補だけ比較する。根拠のない確率や収益保証を作らない。\n\n**補足04** **B-04**　立上げ時は利益ゼロや赤字も想定する。複数事業の配分案を作り、月ごとの合意済みの全想定シナリオで指定下限を守れる案のうち、合意した尺度で利益が最大の案を選ぶ。候補ゼロなら「候補なし」。下限を自動で下げず、尺度未決定なら比較表まで。例として最低利益が下限未満の高収益案を除き、残る二案から高い方を選ぶ。全滅時も検査する。確率を捏造しない。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [
    "src/gai/business-comparison.ts",
    "scripts/goriq-business-local.mjs"
  ],
  "test_refs": [
    "tests/business-comparison.test.ts",
    "tests/goriq-business-local.test.mjs"
  ],
  "evidence_refs": [],
  "status": "PARTIAL",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、全シナリオでの事業配分の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-218c6462af58f9fb9f8f4e7534b8cdce"
  ]
}
```

### OWN-031

```json
{
  "id": "OWN-031",
  "title": "C-01 需要の根拠と撤退基準",
  "description": "**C-01**　顧客の困り事、代替品、競合、価格、販売経路、根拠の強さ、開発・保守費、撤退条件を調査する。需要の仮説と実際の購入実績を区別。顧客接触前にも権限を確認する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、需要の根拠と撤退基準の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-d8c5c1f8600b5444b1f951e666f2f792"
  ]
}
```

### OWN-032

```json
{
  "id": "OWN-032",
  "title": "C-02 非公開での販売準備",
  "description": "**C-02**　非公開の試作品、動作記録、価格案、販売ページ、決済の試験、納品、説明書、動画、FAQ、営業資料、SNS案、問い合わせ・解約・返金手順を準備する。対象外は理由を記載。試験では請求・送信・公開を行わない。\n\n**補足07** **C-01〜04**　許可前に配布物、操作試験、価格、販路、宣伝・営業案、決済の模擬試験、納品、保守まで準備。許可後は承認範囲で媒体選定、投稿・拡散、営業、販売、顧客対応、反応分析、改良・撤退判断まで反復する。再生数だけでなく成約・利益・手間を測る。無許可送信はゼロ。販売準備完了と販売許可を別表示する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、非公開での販売準備の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-280d51c189b3783e280c969427897aa9"
  ]
}
```

### OWN-033

```json
{
  "id": "OWN-033",
  "title": "C-03 私用情報と配布環境の分離",
  "description": "**C-03**　主専用の記憶、人格、顧客情報、鍵、未公開データと販売用基盤を分離する。空の利用者環境から開始し、別の2利用者間で検索・書出し・復元しても漏えいがないことを確認。配布物・ログ・学習データも検査する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、私用情報と配布環境の分離の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-d3e5a78936c0032c9c4045210e196c44"
  ]
}
```

### OWN-034

```json
{
  "id": "OWN-034",
  "title": "C-04 商用条件と承認後の改善",
  "description": "**C-04**　販売、営業、宣伝は許可範囲、兼業上の条件、提供先の規約、権利、商用ライセンス、顧客保護を確認後に実行する。結果は集客から成約、継続、解約、利益、手直し時間まで追跡する。",
  "phase": "P8",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、商用条件と承認後の改善の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-402f0d43f17f1a688fdf38aea64e3116"
  ]
}
```

### OWN-035

```json
{
  "id": "OWN-035",
  "title": "U-01 誘導しない購入者試験",
  "description": "**U-01**　初心者、スマホ中心の人、読みやすさに配慮が必要な人、誤タップする人を想定する。代表課題は「依頼を作成→進捗確認→内容を訂正→成果物を保存」。目的だけ伝え、正解の場所は教えない。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、誘導しない購入者試験の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-44b6dc80d7983e35f16dd762c6179333"
  ]
}
```

### OWN-036

```json
{
  "id": "OWN-036",
  "title": "U-02 利用者評価と販売保留",
  "description": "**U-02**　完了数と母数、所要時間、迷った場所、手助け、復帰可否、満足度を記録。仮想顧客で事前検査し、対象者本人で再検証する。実利用者の試験前に人数と合格基準を定める。誤公開や誤請求があれば販売保留。",
  "phase": "P9",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、利用者評価と販売保留の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-f0ffed9571eb02b4c2c03c851d78d30b"
  ]
}
```

### OWN-037

```json
{
  "id": "OWN-037",
  "title": "D-01 端末間の再開と重複防止",
  "description": "| D-01 | ZBook、MacBook、iPhoneで同じ案件と履歴を参照する。機器ごとに実行可能な操作を表示。 | スマホで開始した作業をPCで継続。再接続時も同じIDで一度だけ実行。 |",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、端末間の再開と重複防止の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-58319678569ad742c4cc7a88e99fa12d"
  ]
}
```

### OWN-038

```json
{
  "id": "OWN-038",
  "title": "D-02 実演からの操作習得",
  "description": "| D-02 | 文字・音声・画像・動画・画面を扱い、許可された操作を実演から習得する。 | 新しいソフトの手順を試験素材で再現。非対応操作は明示し、原本は変更しない。 |",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、実演からの操作習得の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-fd79d71d9b8723e1903a7891c8eaa70d"
  ]
}
```

### OWN-039

```json
{
  "id": "OWN-039",
  "title": "D-03 所有者による進捗と根拠の確認",
  "description": "| D-03 | 会話、進捗、承認待ち、収支、能力の前後比較を所有者がいつでも確認できる。 | 案件から変更物、費用、失敗、保留理由、次の手順に到達できる。 |",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、所有者による進捗と根拠の確認の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-731b8b4a347319f79b72f44a3e2fccc9"
  ]
}
```

### OWN-040

```json
{
  "id": "OWN-040",
  "title": "D-04 通知の重複抑止",
  "description": "| D-04 | 緊急・要承認・発見を通知し、日常作業は履歴から参照。 | 同じ保留の反復通知を抑え、通知を切っても活動履歴を確認できる。 |",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、通知の重複抑止の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-0e909b6f35d35105ee82161762de49ce"
  ]
}
```

### OWN-041

```json
{
  "id": "OWN-041",
  "title": "D-05 容量不足と通信断",
  "description": "| D-05 | 通信断や容量不足では対象処理を退避。依存しない作業は続ける。 | 容量不足と復帰を試し、条件緩和なしに再開。未確認の外部操作は再送前に照合。 |",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、容量不足と通信断の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-695d77747908266e4ddeefcb323e6a4c"
  ]
}
```

### OWN-042

```json
{
  "id": "OWN-042",
  "title": "D-06 世代保全と鍵分離",
  "description": "**D-06**　記憶・人格・関係性、モデル版、作業状態、証拠、成果物、収支、街の履歴を世代別に保全する。保存先を分散し、遠隔保存先は許可後に使用。暗号化した控えと復旧に必要な鍵の保管を分ける。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、世代保全と鍵分離の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-83621e8c8adf3124b3b5d5da29d79acb"
  ]
}
```

### OWN-043

```json
{
  "id": "OWN-043",
  "title": "D-07 全損からの独立復旧",
  "description": "**D-07**　独立した復旧手段から空の環境に戻し、件数、ハッシュ、検索、権限、保留、重複防止を確認。復旧時間と失われた期間を実測。旧端末の実行権は再確認する。復元試験に通るまで全損対応を名乗らない。",
  "phase": "P10",
  "required_evidence": [
    "CODE",
    "UNIT",
    "INTEGRATION",
    "SECURITY",
    "PHYSICAL",
    "RECOVERY"
  ],
  "implementation_refs": [],
  "test_refs": [],
  "evidence_refs": [],
  "status": "MISSING",
  "blocker": "v1.1 の全受入証拠未充足。旧IDの判定は独立して維持。",
  "platform_limit": null,
  "fallback": null,
  "next_action": "対応表から既存実装と証拠を照合し、全損からの独立復旧の不足分を実機で検証する。",
  "last_verified_commit": null,
  "source_decisions": [
    "owner-intake-61a3a777146bdb3d39480731de569805"
  ]
}
```
