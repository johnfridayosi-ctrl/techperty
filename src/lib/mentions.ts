export function mentionHandle(user: { name?: string | null; email?: string | null }) {
  const source = user.name?.trim() || user.email?.split("@")[0] || "member";
  return source.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "member";
}

export function extractMentionHandles(body: string) {
  return Array.from(new Set(Array.from(body.matchAll(/(^|\s)@([a-z0-9][a-z0-9._-]{1,79})/gi)).map((m) => m[2].toLowerCase())));
}
