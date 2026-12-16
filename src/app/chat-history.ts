import { decodeChatComment, type PersistedChatMessage } from "./chat-memory.ts";

export function isOwnerChatIssue(repository: string, issue: { user?: { login?: string }; pull_request?: unknown }) {
  const login = issue.user?.login;
  return !issue.pull_request && typeof login === "string" && !!login && login.toLowerCase() === repository.split("/")[0].toLowerCase();
}

// The role inside a comment is user-supplied. Only the configured repository
// owner's posts can represent the owner in search or supersede a decision.
export async function readChatHistory(repository: string, id: number, fetchPage: (url: string) => Promise<Response>) {
  const endpoint = `https://api.github.com/repos/${repository}/issues/${id}/comments?per_page=100`;
  const login = repository.split("/")[0].toLowerCase();
  const messages: PersistedChatMessage[] = [];
  for (let page = 1; ; page++) {
    const response = await fetchPage(page === 1 ? endpoint : `${endpoint}&page=${page}`);
    if (!response.ok) throw new Error(`会話履歴の取得に失敗しました (GitHub ${response.status})`);
    const comments = await response.json() as Array<{ body?: string | null; user?: { login?: string } }>;
    for (const comment of comments) {
      const entry = decodeChatComment(comment.body);
      if (!entry) continue;
      if (entry.role === "owner" && (!login || comment.user?.login?.toLowerCase() !== login)) continue;
      messages.push(entry);
    }
    // Never forward credentials to a URL supplied in the Link header.
    const next = response.headers.get("link")?.match(/<([^>]+)>;\s*rel="next"/i)?.[1];
    if (!next) return messages;
    if (new URL(next).searchParams.get("page") !== String(page + 1)) throw new Error("会話履歴のページ番号が不正です");
  }
}
