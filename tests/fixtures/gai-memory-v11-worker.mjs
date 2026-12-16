import { once } from "node:events";
import fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import process from "node:process";

const [file, action] = process.argv.slice(2);
const { input, queries, crash } = JSON.parse(action);
if (crash) {
  const original = fs.rename;
  fs.rename = async (from, to) => {
    // Exit with the replacement fully written, before publishing it.
    if (to === file && JSON.parse(await fs.readFile(from, "utf8")).records.some(r => r.id === input.id)) {
      process.exit(73);
    }
    return original(from, to);
  };
  syncBuiltinESMExports();
}
const { PersistentMemoryStore } = await import("../../src/gai/memory-store.ts");
const store = new PersistentMemoryStore(file);
await store.load();
process.send("ready");
await once(process, "message");
try {
  if (queries) {
    const hits = [];
    for (const text of queries) hits.push((await store.query({ text }))[0]?.id ?? null);
    process.stdout.write(JSON.stringify(hits));
  } else {
    process.stdout.write((await store.upsert(input)).content);
  }
} catch (error) {
  if (error.name !== "MemoryConflictError") throw error;
  process.stdout.write("conflict");
}
process.disconnect();
