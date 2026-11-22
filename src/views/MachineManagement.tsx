"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  Loader2,
  MessageSquare,
  Save,
  ShieldCheck,
  Users,
  WalletCards,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

function naira(value: number) {
  return `₦${new Intl.NumberFormat("en-NG").format(Number(value || 0))}`;
}

function dateLabel(value: string | Date | null | undefined) {
  return value ? new Date(value).toLocaleString() : "—";
}

function statusTone(value: string | undefined) {
  if (value === "paid" || value === "payment_confirmed" || value === "signed") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (value === "pending" || value === "submitted" || value === "under_review") {
    return "bg-amber-50 text-amber-700";
  }
  if (value === "rejected" || value === "failed") {
    return "bg-rose-50 text-rose-700";
  }
  return "bg-slate-100 text-slate-600";
}

export default function MachineManagement({
  opportunityId,
  onBack,
}: {
  opportunityId: number;
  onBack: () => void;
}) {
  const data = trpc.admin.machineManagement.useQuery({ opportunityId });
  const utils = trpc.useUtils();
  const [note, setNote] = useState("");

  const updateOwner = trpc.admin.updateOpportunityOwner.useMutation({
    onSuccess: () => {
      toast.success("Co-owner record updated");
      utils.admin.machineManagement.invalidate({ opportunityId });
    },
    onError: (error) => toast.error(error.message),
  });
  const addNote = trpc.admin.addOpportunityNote.useMutation({
    onSuccess: () => {
      setNote("");
      toast.success("Management note added");
      utils.admin.machineManagement.invalidate({ opportunityId });
    },
    onError: (error) => toast.error(error.message),
  });

  if (data.isLoading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
      </div>
    );
  }

  if (!data.data) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-slate-500">
          This machine opportunity could not be found.
          <Button onClick={onBack} variant="outline" className="ml-3 rounded-xl">
            Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { opportunity, owners, notes, summary } = data.data;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button onClick={onBack} variant="ghost" size="icon" className="mt-1 rounded-xl">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
                Machine management
              </div>
              <Badge className={`border-0 ${statusTone(opportunity.status)}`}>
                {opportunity.status.replaceAll("_", " ")}
              </Badge>
            </div>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight">{opportunity.name}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {opportunity.location} · {opportunity.category} · Created {dateLabel(opportunity.createdAt)}
            </p>
          </div>
        </div>
        <Button onClick={onBack} variant="outline" className="rounded-xl">
          All machine opportunities
        </Button>
      </div>

      <Card className="overflow-hidden border-0 bg-gradient-to-br from-[#061633] via-[#0b2554] to-orange-600 text-white shadow-xl">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <Badge className="border-0 bg-white/10 text-blue-100">Co-owner readiness</Badge>
              <h3 className="mt-3 max-w-2xl text-2xl font-semibold">
                Track interest, verified contributions, and the path to a documented ownership group.
              </h3>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100">
                Keep every member’s pledge, payment state, agreement state, and follow-up notes in one
                auditable record. Amounts below are administrative records and do not replace approved
                legal documentation.
              </p>
            </div>
            <div className="min-w-[170px] rounded-2xl bg-white/10 p-4">
              <div className="text-xs text-blue-100">Paid funding progress</div>
              <div className="mt-1 text-3xl font-semibold">{summary.fundingPct}%</div>
              <Progress value={summary.fundingPct} className="mt-3 h-2 bg-white/20" />
              <div className="mt-2 text-xs text-blue-100">
                {naira(summary.paidAmount)} of {naira(opportunity.requiredFunding)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Users} label="People interested" value={summary.interested} detail="Submitted expressions of interest" />
        <Metric icon={WalletCards} label="Total pledged" value={naira(summary.pledgedAmount)} detail="Recorded co-owner commitments" />
        <Metric icon={CircleDollarSign} label="Paid contributions" value={naira(summary.paidAmount)} detail="Webhook-confirmed or marked paid" />
        <Metric icon={Wrench} label="Participation units" value={summary.units} detail={`Machine capacity: ${opportunity.participationUnits} units`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_.55fr]">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>Co-owner roster</CardTitle>
                <CardDescription>
                  Review each interested member’s pledge, payment, agreement, and follow-up state.
                </CardDescription>
              </div>
              <Badge variant="outline">{owners.length} records</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {owners.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-500">
                  No one has indicated interest in this machine yet.
                </div>
              ) : (
                owners.map((row: any) => (
                  <OwnerRow
                    key={row.application.id}
                    row={row}
                    opportunity={opportunity}
                    updateOwner={updateOwner}
                  />
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-orange-600" /> Add management note
              </CardTitle>
              <CardDescription>
                Record calls, due diligence, document requests, or next actions for the group.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="e.g. Requested equipment quote and draft co-ownership agreement from supplier."
                className="min-h-32 rounded-xl border-slate-200"
              />
              <Button
                disabled={!note.trim() || addNote.isPending}
                onClick={() => addNote.mutate({ opportunityId, note })}
                className="mt-3 w-full rounded-xl bg-orange-500 hover:bg-orange-600"
              >
                <Save className="mr-2 h-4 w-4" /> Save note
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Opportunity controls</CardTitle>
              <CardDescription>Reference information for the admin team.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <Info icon={ShieldCheck} text={`Ownership structure: ${opportunity.ownershipStructure}`} />
              <Info icon={FileText} text={`Operating model: ${opportunity.operatingModel}`} />
              <Info icon={CircleDollarSign} text={`Required funding: ${naira(opportunity.requiredFunding)}`} />
              <Info icon={Wrench} text={`Minimum participation: ${naira(opportunity.minParticipation)}`} />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity and management notes</CardTitle>
          <CardDescription>
            A running internal record of decisions and follow-ups for this machine group.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {notes.length ? (
            <div className="space-y-4">
              {notes.map((entry: any) => (
                <div key={entry.note.id} className="flex gap-3 border-l-2 border-orange-200 pl-4">
                  <div className="min-w-0">
                    <div className="text-sm leading-6 text-slate-700">{entry.note.note}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      {entry.author?.name || "Admin"} · {dateLabel(entry.note.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">No internal notes yet.</div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function Metric({ icon: Icon, label, value, detail }: any) {
  return (
    <Card className="border-slate-200/80 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
            <Icon className="h-4 w-4" />
          </div>
          <div className="text-xs text-slate-500">{label}</div>
        </div>
        <div className="mt-3 text-2xl font-semibold tracking-tight">{value}</div>
        <div className="mt-1 text-xs text-slate-500">{detail}</div>
      </CardContent>
    </Card>
  );
}

function Info({ icon: Icon, text }: any) {
  return (
    <div className="flex gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
      <span className="leading-6">{text}</span>
    </div>
  );
}

function OwnerRow({ row, opportunity, updateOwner }: any) {
  const pledge = row.pledge;
  const displayName = row.user?.name || row.user?.email || `Member #${row.user?.id}`;
  const ownershipPct = opportunity.requiredFunding > 0
    ? ((Number(pledge?.pledgedAmount || 0) / opportunity.requiredFunding) * 100).toFixed(2)
    : "0.00";

  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-slate-900">{displayName}</div>
          <div className="mt-1 text-xs text-slate-500">
            {row.user?.email || "No email"} · Interested {dateLabel(row.application.createdAt)}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge className={`border-0 ${statusTone(row.application.status)}`}>
              {row.application.status.replaceAll("_", " ")}
            </Badge>
            <Badge className={`border-0 ${statusTone(pledge?.paymentStatus)}`}>
              Payment: {pledge?.paymentStatus || "unpaid"}
            </Badge>
            <Badge variant="outline">{ownershipPct}% of target</Badge>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Pledged</div>
          <div className="text-xl font-semibold">{naira(pledge?.pledgedAmount)}</div>
          <div className="text-xs text-slate-500">
            {pledge?.participationUnits || 0} units · Paid {naira(pledge?.paidAmount)} · {pledge?.paymentReference ? `Ref ${pledge.paymentReference}` : "No payment ref"}
          </div>
        </div>
      </div>

      {pledge ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label>
            <span className="text-[11px] font-medium text-slate-500">Interest review</span>
            <select
              defaultValue={row.application.status}
              onChange={(event) => updateOwner.mutate({ pledgeId: pledge.id, data: { applicationStatus: event.target.value } })}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="submitted">Submitted</option>
              <option value="under_review">Under review</option>
              <option value="approved">Approved</option>
              <option value="waitlisted">Waitlisted</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <label>
            <span className="text-[11px] font-medium text-slate-500">Pledge (₦)</span>
            <Input
              defaultValue={pledge.pledgedAmount}
              type="number"
              className="mt-1 rounded-xl"
              onBlur={(event) => updateOwner.mutate({ pledgeId: pledge.id, data: { pledgedAmount: Number(event.currentTarget.value) } })}
            />
          </label>
          <label>
            <span className="text-[11px] font-medium text-slate-500">Paid (₦)</span>
            <Input
              defaultValue={pledge.paidAmount}
              type="number"
              className="mt-1 rounded-xl"
              onBlur={(event) => updateOwner.mutate({ pledgeId: pledge.id, data: { paidAmount: Number(event.currentTarget.value) } })}
            />
          </label>
          <label>
            <span className="text-[11px] font-medium text-slate-500">Units</span>
            <Input
              defaultValue={pledge.participationUnits}
              type="number"
              className="mt-1 rounded-xl"
              onBlur={(event) => updateOwner.mutate({ pledgeId: pledge.id, data: { participationUnits: Number(event.currentTarget.value) } })}
            />
          </label>
          <label>
            <span className="text-[11px] font-medium text-slate-500">Payment state</span>
            <select
              defaultValue={pledge.paymentStatus}
              onChange={(event) => updateOwner.mutate({ pledgeId: pledge.id, data: { paymentStatus: event.target.value } })}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="unpaid">Unpaid</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          <label>
            <span className="text-[11px] font-medium text-slate-500">Agreement state</span>
            <select
              defaultValue={pledge.agreementStatus}
              onChange={(event) => updateOwner.mutate({ pledgeId: pledge.id, data: { agreementStatus: event.target.value } })}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="not_started">Not started</option>
              <option value="drafting">Drafting</option>
              <option value="sent">Sent</option>
              <option value="signed">Signed</option>
              <option value="declined">Declined</option>
            </select>
          </label>
          <label className="sm:col-span-2 lg:col-span-6">
            <span className="text-[11px] font-medium text-slate-500">Admin notes</span>
            <Input
              defaultValue={pledge.adminNotes || ""}
              placeholder="Follow-up, document status, or owner responsibility"
              className="mt-1 rounded-xl"
              onBlur={(event) => updateOwner.mutate({ pledgeId: pledge.id, data: { adminNotes: event.currentTarget.value } })}
            />
          </label>
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Interest exists without a pledge record. Review this member and create a pledge amount before requesting payment.
        </div>
      )}
    </div>
  );
}
