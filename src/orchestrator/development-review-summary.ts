import { lstat } from "node:fs/promises";
import { join, posix } from "node:path";
import { JsonFileDevelopmentChangeSetStore } from "./development-change-set-store.ts";
import type { DevelopmentJob } from "./development-job.ts";

export type DevelopmentReview = { candidates: Array<{
  jobId: string; changeSetId: string; baseRevision: string; candidateRevision: string;
  artifactDigest: string; patchDigest: string; changedPaths: string[];
  verification: Array<{ criterionId: string; verified: boolean }>;
}> };

const safeId = /^[\p{L}\p{N}_.:-]{1,160}$/u;
function displayPath(value: string): boolean {
  return value.length <= 512 && posix.normalize(value) === value && value !== "." && value !== ".."
    && !value.startsWith("/") && !value.startsWith("../") && !/[\\:\p{Cc}\p{Cf}]/u.test(value);
}

/** Read only the existing resident Change Set snapshot and evidence from the caller's current Goal Jobs. */
export async function readDevelopmentReview(directory: string, jobs: DevelopmentJob[]): Promise<DevelopmentReview> {
  const candidates: DevelopmentReview["candidates"] = [];
  if (!jobs.length) return { candidates };
  const byId = new Map(jobs.map(job => [job.jobId, job]));
  if (jobs.length > 32 || byId.size !== jobs.length || jobs.some(job => job.goalId !== jobs[0].goalId)) {
    throw Error("Invalid development review Job scope");
  }
  const file = join(directory, "change-sets.json");
  const stat = await lstat(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (!stat) return { candidates };
  if (!stat.isFile() || stat.size > 4 * 1024 * 1024) throw Error("Development review snapshot unavailable");
  const changes = await new JsonFileDevelopmentChangeSetStore(file).list();
  for (const change of changes) {
    const job = byId.get(change.jobId);
    if (!job || job.baseRevision !== change.baseRevision || !job.workItems.some(item => item.id === change.workItemId)) continue;
    const verification = job.evidence.filter(item => item.sourceRevision === change.candidateRevision
      && item.artifactDigest === change.artifactDigest && job.definitionOfDone.some(criterion => criterion.id === item.criterionId))
      .map(({ criterionId, verified }) => ({ criterionId, verified }));
    if (candidates.length >= 32 || !safeId.test(change.jobId) || !safeId.test(change.changeSetId)
      || change.changedPaths.length > 64 || !change.changedPaths.every(displayPath)
      || verification.length > 64 || !verification.every(item => safeId.test(item.criterionId) && typeof item.verified === "boolean")) {
      throw Error("Development review metadata exceeds display bounds");
    }
    candidates.push({
      jobId: job.jobId, changeSetId: change.changeSetId, baseRevision: change.baseRevision,
      candidateRevision: change.candidateRevision, artifactDigest: change.artifactDigest, patchDigest: change.patchDigest,
      changedPaths: change.changedPaths, verification,
    });
  }
  return { candidates };
}
