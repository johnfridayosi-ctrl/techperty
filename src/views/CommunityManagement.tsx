"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MentionComposer, MentionText, ReplyTarget } from "@/components/MentionComposer";
import { trpc } from "@/lib/trpc";
import { Archive, Eye, EyeOff, Lock, MessageCircle, Pin, Unlock } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

function displayName(author: any, official?: boolean) {
  return official ? "Techperty" : author?.name || author?.email || "Techperty member";
}

export default function CommunityManagement({ threads = [] }: { threads?: any[] }) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reply, setReply] = useState("");
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const input = useMemo(() => ({ postId: selectedId ?? 0 }), [selectedId]);
  const utils = trpc.useUtils();
  const details = trpc.admin.communityThread.useQuery(input, { enabled: selectedId !== null });
  const update = trpc.admin.updateCommunityThread.useMutation({
    onSuccess: () => {
      toast.success("Thread moderation updated");
      utils.admin.management.invalidate();
      if (selectedId) utils.admin.communityThread.invalidate({ postId: selectedId });
    },
    onError: (error) => toast.error(error.message),
  });
  const adminReply = trpc.admin.replyToCommunityThread.useMutation({
    onSuccess: () => {
      toast.success("Admin reply published");
      setReply("");
      setReplyTarget(null);
      utils.admin.management.invalidate();
      if (selectedId) utils.admin.communityThread.invalidate({ postId: selectedId });
    },
    onError: (error) => toast.error(error.message),
  });
  const selected = threads.find((item) => item.thread.id === selectedId);
  const detailThread = details.data?.thread;
  const statusLabel = (status: string) => status === "published" ? "Published" : status === "hidden" ? "Hidden" : "Archived";
  const chooseReplyTarget = (item: any) => setReplyTarget({ id: item.reply.id, author: displayName(item.author, false), text: item.reply.body });

  return <section className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">Community moderation</div>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Conversations & threads</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Manage the forum like a focused Nairaland-style discussion board: members start topics, replies stay chronological, and admins can pin, lock, hide, archive, or answer any thread.</p>
      </div>
      <Badge className="border-0 bg-orange-50 text-orange-700">{threads.length} threads</Badge>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <Card>
        <CardHeader><CardTitle>Thread queue</CardTitle><CardDescription>Newest activity appears first. Pinned conversations stay at the top.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          {threads.length ? threads.map((item) => {
            const thread = item.thread;
            return <button type="button" key={thread.id} onClick={() => setSelectedId(thread.id)} className={`w-full rounded-2xl border p-4 text-left transition ${selectedId === thread.id ? "border-orange-400 bg-orange-50/50 shadow-sm" : "border-slate-200 hover:border-orange-200 hover:bg-slate-50"}`}>
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-950">{thread.title}</span>{thread.isPinned && <Badge className="border-0 bg-amber-50 text-amber-700"><Pin className="mr-1 h-3 w-3" />Pinned</Badge>}{thread.isLocked && <Badge className="border-0 bg-slate-100 text-slate-700"><Lock className="mr-1 h-3 w-3" />Locked</Badge>}</div><div className="mt-1 text-xs text-slate-500">{thread.channel} · {displayName(item.author, thread.isOfficial)} · {new Date(thread.lastActivityAt).toLocaleString()}</div></div><Badge variant="outline" className={thread.status === "published" ? "border-emerald-200 text-emerald-700" : "border-slate-200 text-slate-500"}>{statusLabel(thread.status)}</Badge></div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500"><span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{thread.commentsCount} replies</span><span>{thread.viewCount} views</span><span>{thread.likesCount} likes</span></div>
            </button>;
          }) : <div className="rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">No community threads yet.</div>}
        </CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader><CardTitle>{selected ? "Moderate selected thread" : "Select a thread"}</CardTitle><CardDescription>{selected ? "Use the controls below to keep discussions useful and safe." : "Choose a conversation to inspect replies and take action."}</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          {selected ? <>
            <div><div className="text-lg font-semibold text-slate-950">{selected.thread.title}</div><div className="mt-1 text-xs text-slate-500">Started by {displayName(selected.author, selected.thread.isOfficial)} in {selected.thread.channel}</div></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Button variant="outline" className="rounded-xl" onClick={() => update.mutate({ postId: selected.thread.id, data: { isPinned: !selected.thread.isPinned } })}>{selected.thread.isPinned ? <><Pin className="mr-1 h-4 w-4" />Unpin</> : <><Pin className="mr-1 h-4 w-4" />Pin</>}</Button><Button variant="outline" className="rounded-xl" onClick={() => update.mutate({ postId: selected.thread.id, data: { isLocked: !selected.thread.isLocked } })}>{selected.thread.isLocked ? <><Unlock className="mr-1 h-4 w-4" />Unlock</> : <><Lock className="mr-1 h-4 w-4" />Lock</>}</Button><Button variant="outline" className="rounded-xl" onClick={() => update.mutate({ postId: selected.thread.id, data: { status: selected.thread.status === "published" ? "hidden" : "published" } })}>{selected.thread.status === "published" ? <><EyeOff className="mr-1 h-4 w-4" />Hide</> : <><Eye className="mr-1 h-4 w-4" />Publish</>}</Button><Button variant="outline" className="rounded-xl" onClick={() => update.mutate({ postId: selected.thread.id, data: { status: "archived" } })}><Archive className="mr-1 h-4 w-4" />Archive</Button></div>
            <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700"><MentionText text={selected.thread.body} /></div>
            <div className="space-y-3"><div className="text-sm font-semibold">Replies {detailThread ? `(${details.data?.replies?.length ?? 0})` : ""}</div>{details.isLoading ? <div className="text-sm text-slate-500">Loading replies…</div> : (details.data?.replies ?? []).map((item: any) => <div key={item.reply.id} className={`rounded-xl border border-slate-200 p-3 ${item.reply.parentCommentId ? "ml-5 border-l-2 border-orange-200" : ""}`}><div className="text-xs font-semibold text-slate-800">{displayName(item.author, false)} <span className="font-normal text-slate-400">· {new Date(item.reply.createdAt).toLocaleString()}</span></div>{item.reply.quotedText && <div className="mt-2 rounded-lg border-l-2 border-orange-300 bg-orange-50/70 px-3 py-2 text-xs italic text-orange-900">“{item.reply.quotedText}”</div>}<div className="mt-1 text-sm leading-6 text-slate-600"><MentionText text={item.reply.body} /></div><button type="button" onClick={() => chooseReplyTarget(item)} className="mt-2 text-xs font-semibold text-orange-700">Reply to this text</button></div>)}</div>
            <MentionComposer value={reply} onChange={setReply} placeholder="Reply as the Rox community team or use @ to mention a member…" disabled={adminReply.isPending} isPending={adminReply.isPending} onSubmit={() => adminReply.mutate({ postId: selected.thread.id, body: reply.trim(), parentCommentId: replyTarget?.id, quotedText: replyTarget?.text })} submitLabel="Publish admin reply" quote={replyTarget} onClearQuote={() => setReplyTarget(null)} />
          </> : <div className="rounded-2xl bg-slate-50 p-6 text-sm leading-6 text-slate-500">The selected thread’s full body, reply history, and moderation controls will appear here.</div>}
        </CardContent>
      </Card>
    </div>
  </section>;
}
