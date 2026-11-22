"use client";

import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { AtSign, Loader2, Quote, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";

export type ReplyTarget = { id: number; author: string; text: string };

type MentionComposerProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  isPending?: boolean;
  onSubmit: () => void;
  submitLabel: string;
  quote?: ReplyTarget | null;
  onClearQuote?: () => void;
};

export function MentionComposer({ value, onChange, placeholder, disabled, isPending, onSubmit, submitLabel, quote, onClearQuote }: MentionComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [caret, setCaret] = useState(0);
  const mentionQuery = useMemo(() => {
    const match = value.slice(0, caret).match(/(?:^|\s)@([a-z0-9._-]*)$/i);
    return match?.[1] ?? "";
  }, [value, caret]);
  const suggestions = trpc.member.mentionableUsers.useQuery({ query: mentionQuery }, { enabled: mentionQuery.length > 0 });

  const updateValue = (next: string, nextCaret: number) => {
    onChange(next);
    setCaret(nextCaret);
    requestAnimationFrame(() => textareaRef.current?.setSelectionRange(nextCaret, nextCaret));
  };

  const chooseMention = (handle: string) => {
    const prefix = value.slice(0, caret).replace(/@([a-z0-9._-]*)$/i, `@${handle} `);
    updateValue(`${prefix}${value.slice(caret)}`, prefix.length);
  };

  return <div className="relative space-y-2">
    {quote && <div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2 text-xs text-orange-900"><Quote className="mt-0.5 h-3.5 w-3.5 shrink-0" /><div className="min-w-0 flex-1"><div className="font-semibold">Replying to {quote.author}</div><div className="mt-0.5 truncate text-orange-800/75">{quote.text}</div></div>{onClearQuote && <button type="button" aria-label="Cancel quoted reply" onClick={onClearQuote} className="rounded p-1 text-orange-700 hover:bg-orange-100"><X className="h-3.5 w-3.5" /></button>}</div>}
    <div className="relative"><Textarea ref={textareaRef} value={value} onChange={(event) => { onChange(event.target.value); setCaret(event.target.selectionStart ?? event.target.value.length); }} onClick={(event) => setCaret(event.currentTarget.selectionStart ?? value.length)} onKeyUp={(event) => setCaret(event.currentTarget.selectionStart ?? value.length)} placeholder={placeholder} disabled={disabled} className="min-h-24 rounded-xl pr-10" /><AtSign className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400" /></div>
    {mentionQuery && suggestions.data?.length ? <div className="absolute inset-x-0 bottom-14 z-10 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl"><div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Mention a member</div>{suggestions.data.map((user) => <button type="button" key={user.id} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseMention(user.handle)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-orange-50"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-orange-700">{(user.name || user.email || "R").slice(0, 1).toUpperCase()}</span><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{user.name || user.email}</span><span className="block truncate text-xs text-slate-500">@{user.handle}</span></span></button>)}</div> : null}
    <button type="button" onClick={onSubmit} disabled={disabled || isPending || !value.trim()} className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">{isPending && <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />}{submitLabel}</button>
  </div>;
}

export function MentionText({ text }: { text: string }) {
  const parts = text.split(/(@[a-z0-9][a-z0-9._-]*)/gi);
  return <>{parts.map((part, index) => part.startsWith("@") ? <span key={`${part}-${index}`} className="font-semibold text-orange-700">{part}</span> : <span key={`${part}-${index}`}>{part}</span>)}</>;
}
