import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, readFile, unlink } from "node:fs/promises";
import { dirname } from "node:path";

import { replaceDevelopmentSnapshot } from "../orchestrator/replace-development-snapshot.ts";
import { acquireCognitiveLease } from "./cognitive-lease.ts";
import { rankMemory } from "./memory-search.ts";
import type { LearningRecord, MemoryKind, MemoryRecord } from "./types.ts";

export interface MemoryQuery {
  kinds?: MemoryKind[];
  text?: string;
  tags?: string[];
  minConfidence?: number;
  limit?: number;
}

export interface MemoryInput {
  id: string;
  kind: MemoryKind;
  content: string;
  source?: string;
  confidence: number;
  tags?: string[];
  createdAt?: string;
}

interface MemoryFile {
  version: 1;
  records: MemoryRecord[];
  revisions?: Record<string, string>;
  deletedIds?: string[];
}

interface Revision {
  kind: MemoryKind;
  token: string;
}

type Versions = Map<string, Revision>;

export class MemoryConflictError extends Error {
  constructor(id: string, sync = false) {
    super(`memory ${sync ? "sync " : ""}conflict for ${id}`);
    this.name = "MemoryConflictError";
  }
}

export function syncIdentity(record: MemoryRecord): string {
  return JSON.stringify({
    id: record.id,
    kind: record.kind,
    content: record.content,
    source: record.source ?? null,
    confidence: record.confidence,
    tags: [...record.tags].sort(),
    createdAt: record.createdAt,
  });
}

function asRecord(input: MemoryInput): MemoryRecord {
  if (!input.id?.trim() || input.id !== input.id.trim()) throw new Error("invalid memory id");
  if (!Number.isFinite(input.confidence) || input.confidence < 0 || input.confidence > 1) {
    throw new Error("memory confidence must be between 0 and 1");
  }
  if (!input.content.trim()) throw new Error("memory content is required");
  return {
    id: input.id,
    kind: input.kind,
    content: input.content.trim(),
    source: input.source,
    confidence: input.confidence,
    tags: [...new Set(input.tags ?? [])],
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

// A draft is private to one transaction. lastUsedAt never advances a content revision.
class Snapshot {
  readonly records = new Map<string, MemoryRecord>();
  readonly revisions: Versions = new Map();
  readonly deleted = new Set<string>();
  readonly changed = new Set<string>();
  touched = false;

  constructor(file: MemoryFile) {
    if (file.version !== 1 || !Array.isArray(file.records) ||
      (file.revisions !== undefined && (!file.revisions || typeof file.revisions !== "object" || Array.isArray(file.revisions))) ||
      (file.deletedIds !== undefined && !Array.isArray(file.deletedIds))) throw Error("invalid memory snapshot");
    for (const id of file.deletedIds ?? []) {
      if (typeof id !== "string" || !id.trim()) throw Error("invalid memory tombstone");
      this.deleted.add(id);
    }
    for (const record of file.records) {
      const { id, kind } = record;
      if (!id || this.records.has(id) || this.deleted.has(id) || !Array.isArray(record.tags)) throw Error("invalid memory record");
      // Legacy v1 snapshots have no revisions. Ignore read-only usage metadata.
      const token = file.revisions === undefined
        ? createHash("sha256").update(syncIdentity(record)).digest("hex")
        : file.revisions[id];
      if (typeof token !== "string" || !token) throw Error("invalid memory revision");
      this.records.set(id, record);
      this.revisions.set(id, { kind, token });
    }
  }

  check(id: string, expected: Versions): void {
    if (expected.get(id)?.token !== this.revisions.get(id)?.token) throw new MemoryConflictError(id);
  }

  put(record: MemoryRecord): void {
    const { id, kind } = record;
    if (this.deleted.has(id)) throw new MemoryConflictError(id);
    record.lastUsedAt = this.records.get(id)?.lastUsedAt;
    this.records.set(id, record);
    this.revisions.set(id, { kind, token: randomUUID() });
    this.changed.add(id);
  }

  remove(id: string): void {
    this.records.delete(id);
    this.revisions.delete(id);
    this.deleted.add(id);
    this.changed.add(id);
  }

  serialize(): MemoryFile {
    return {
      version: 1,
      records: [...this.records.values()],
      revisions: Object.fromEntries([...this.revisions].map(([id, rev]) => [id, rev.token])),
      deletedIds: [...this.deleted],
    };
  }
}

export class PersistentMemoryStore {
  // Only an explicit load or our own successful commits rebase writes. Reading
  // fresh data must not legitimize a pending stale edit on this instance.
  #observed?: Versions;
  private readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async #read(): Promise<Snapshot> {
    let raw: string;
    try {
      raw = await readFile(this.filePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return new Snapshot({ version: 1, records: [] });
    }
    return new Snapshot(JSON.parse(raw));
  }

  async load(): Promise<void> {
    this.#observed = (await this.#read()).revisions;
  }

  async get(id: string): Promise<MemoryRecord | null> {
    const current = await this.#read();
    this.#observed ??= current.revisions;
    return current.records.get(id) ?? null;
  }

  async upsert(input: MemoryInput): Promise<MemoryRecord> {
    return (await this.upsertMany([input]))[0];
  }

  async upsertMany(inputs: MemoryInput[]): Promise<MemoryRecord[]> {
    const records = inputs.map(asRecord);
    return this.#transaction((draft, expected) => {
      for (const record of records) {
        draft.check(record.id, expected);
        draft.put(record);
      }
      return records;
    });
  }

  async remove(id: string): Promise<boolean> {
    return this.#transaction((draft, expected) => {
      draft.check(id, expected);
      if (!draft.records.has(id)) return false;
      draft.remove(id);
      return true;
    });
  }

  async query(query: MemoryQuery = {}): Promise<MemoryRecord[]> {
    return (await this.snapshot(query)).records;
  }

  async snapshot(query: MemoryQuery = {}): Promise<{ records: MemoryRecord[]; deletedIds: string[] }> {
    const score = rankMemory(query);
    return this.#transaction(draft => {
      const records = [...draft.records.values()]
        .filter(record => !query.kinds || query.kinds.includes(record.kind))
        .filter(record => record.confidence >= (query.minConfidence ?? 0))
        .filter(record => !query.tags?.length || query.tags.some(tag => record.tags.includes(tag)))
        .map(record => ({ record, score: score(record) }))
        .filter(item => item.score !== null)
        .sort((a, b) => b.score! - a.score!)
        .slice(0, query.limit ?? 20)
        .map(item => item.record);
      const now = new Date().toISOString();
      for (const record of records) record.lastUsedAt = now;
      draft.touched = records.length > 0;
      return { records, deletedIds: [...draft.deleted] };
    });
  }

  async mergeSync(records: MemoryRecord[], deletedIds: string[]): Promise<{ imported: number; unchanged: number }> {
    return this.#transaction(draft => {
      let imported = 0;
      for (const id of deletedIds) {
        // A peer cannot authorize deletion of live local content.
        if (draft.records.has(id)) throw new MemoryConflictError(id, true);
        if (!draft.deleted.has(id)) draft.remove(id);
      }
      for (const record of records) {
        const existing = draft.records.get(record.id);
        if (draft.deleted.has(record.id) || (existing && syncIdentity(existing) !== syncIdentity(record))) {
          throw new MemoryConflictError(record.id, true);
        }
        if (!existing) {
          draft.put(asRecord(record));
          imported++;
        }
      }
      return { imported, unchanged: records.length - imported };
    });
  }

  async promoteLearning(record: LearningRecord, baseId: string, source = "prediction-observation"): Promise<MemoryRecord[]> {
    if (!record.observation.success || record.observation.evidence.length === 0 || record.prediction.confidence < 0.5) return [];
    const created: MemoryInput[] = [];
    created.push({
      id: `${baseId}:episodic`,
      kind: "episodic",
      content: `${record.prediction.action} -> ${record.observation.actualOutcome}`,
      source,
      confidence: record.prediction.confidence,
      tags: ["experience", "verified"],
    });
    if (record.transferableRule) {
      created.push({
        id: `${baseId}:semantic`,
        kind: "semantic",
        content: record.transferableRule,
        source: `${source}:${baseId}:episodic`,
        confidence: Math.min(0.95, record.prediction.confidence),
        tags: ["generalized", "verified"],
      });
      created.push({
        id: `${baseId}:procedural`,
        kind: "procedural",
        content: record.prediction.action,
        source: `${source}:${baseId}:episodic`,
        confidence: Math.min(0.9, record.prediction.confidence),
        tags: ["procedure", "verified"],
      });
    }
    return this.upsertMany(created);
  }

  async replaceWorkingSet(inputs: MemoryInput[]): Promise<MemoryRecord[]> {
    const records = inputs.map(input => asRecord({ ...input, kind: "working" }));
    const keep = new Set(records.map(r => r.id));
    return this.#transaction((draft, expected) => {
      for (const [id, version] of expected) if (version.kind === "working") draft.check(id, expected);
      for (const [id, version] of draft.revisions) {
        if (version.kind !== "working") continue;
        draft.check(id, expected);
        if (!keep.has(id)) draft.remove(id);
      }
      for (const record of records) {
        draft.check(record.id, expected);
        draft.put(record);
      }
      return records;
    });
  }

  async #transaction<T>(update: (draft: Snapshot, expected: Versions) => T): Promise<T> {
    // Capture before waiting so overlapping calls on the same store also compare
    // against the revision that was visible when each write was requested.
    const expected = this.#observed ?? (await this.#read()).revisions;
    this.#observed ??= expected;
    await mkdir(dirname(this.filePath), { recursive: true });
    const release = await acquireCognitiveLease(this.filePath + ".lock", 2000);
    try {
      const draft = await this.#read();
      const result = update(draft, expected);
      if (draft.touched || draft.changed.size) await this.#persist(draft.serialize());
      if (draft.changed.size) {
        const next = new Map(this.#observed);
        for (const id of draft.changed) {
          const version = draft.revisions.get(id);
          if (version) next.set(id, version);
          else next.delete(id);
        }
        this.#observed = next;
      }
      return result;
    } finally {
      await release();
    }
  }

  async #persist(payload: MemoryFile): Promise<void> {
    const temporary = this.filePath + "." + randomUUID() + ".tmp";
    const handle = await open(temporary, "wx", 0o600);
    try {
      try {
        await handle.writeFile(JSON.stringify(payload, null, 2) + "\n");
        await handle.sync();
      } finally {
        await handle.close();
      }
      await replaceDevelopmentSnapshot(temporary, this.filePath);
    } catch (error) {
      await unlink(temporary).catch(() => undefined);
      throw error;
    }
  }
}
