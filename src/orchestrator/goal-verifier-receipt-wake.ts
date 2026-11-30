import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { isAbsolute } from "node:path";

/** A receipt-triggered executor stopped at an admission check before proceeding. */
export const RECEIPT_WAKE_DEFERRED_EXIT_CODE = 76;

/** Poll receipt bytes only. Signature and Goal authority remain with Executor. */
export class GoalVerifierReceiptWake {
  private scheduledDigest: string | null = null;
  readonly path: string;
  constructor(path: string) {
    if (!path || !isAbsolute(path)) throw Error("VERIFIER_RECEIPT_WAKE_PATH_INVALID");
    this.path = path;
  }
  pendingDigest(): string | null {
    let bytes: Buffer;
    try {
      const stat = lstatSync(this.path);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size < 1 || stat.size > 24_576) return null;
      bytes = readFileSync(this.path);
    } catch (e) {
      if (e && typeof e === "object" && "code" in e && e.code === "ENOENT") return null;
      throw e;
    }
    if (bytes.length < 1 || bytes.length > 24_576) return null;
    const digest = createHash("sha256").update(bytes).digest("hex");
    return digest === this.scheduledDigest ? null : digest;
  }
  markScheduled(digest: string): void {
    this.scheduledDigest = digest;
  }
}
