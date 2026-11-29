"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Settings,
  Save,
  RefreshCw,
  Sliders,
  DollarSign,
  ShieldCheck,
  Building2,
  Mail,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  AlertTriangle,
} from "lucide-react";

export function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, { value: string; desc: string; updatedBy: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form values
  const [form, setForm] = useState<Record<string, string>>({
    platform_name: "Techperty by Rox Tech",
    contact_email: "support@techperty.org",
    maintenance_mode: "false",
    default_currency: "NGN",
    require_opportunity_verification: "true",
    auto_approve_partners: "false",
    default_referral_commission_pct: "10",
    minimum_withdrawal_amount: "5000",
  });

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin?action=settings");
      const json = await res.json();
      if (json.success && json.settings) {
        setSettings(json.settings);
        const updatedForm = { ...form };
        for (const [k, v] of Object.entries(json.settings as Record<string, { value: string }>)) {
          updatedForm[k] = v.value;
        }
        setForm(updatedForm);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load system settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-settings",
          settings: form,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message || "System settings successfully updated.");
        fetchSettings();
      } else {
        toast.error(json.error || "Failed to save settings.");
      }
    } catch (err: any) {
      toast.error(err.message || "Network error updating settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
            <Settings className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">
              Platform Configuration
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              System Settings & Global Rules
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Configure global application parameters, commission defaults, payout minimums, and automated verification safeguards.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSettings}
            disabled={loading}
            className="rounded-xl border-slate-200 text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin text-indigo-600" : ""}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving || loading}
            className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs font-semibold shadow-xs"
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {saving ? "Saving Changes..." : "Save All Settings"}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Core Platform Parameters */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Sliders className="h-4 w-4 text-indigo-600" />
              General Platform Identity
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Core brand details and operational uptime flags.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">Platform Brand Name</label>
              <Input
                value={form.platform_name || ""}
                onChange={(e) => setForm({ ...form, platform_name: e.target.value })}
                className="rounded-xl border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">Official Support Contact Email</label>
              <Input
                type="email"
                value={form.contact_email || ""}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                className="rounded-xl border-slate-200 text-xs"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-200/60">
              <div>
                <div className="text-xs font-semibold text-slate-900">Maintenance Mode</div>
                <div className="text-[11px] text-slate-500">Prevent non-admin member access for system upgrades</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    maintenance_mode: form.maintenance_mode === "true" ? "false" : "true",
                  })
                }
                className="cursor-pointer"
              >
                {form.maintenance_mode === "true" ? (
                  <ToggleRight className="h-7 w-7 text-rose-600" />
                ) : (
                  <ToggleLeft className="h-7 w-7 text-slate-400" />
                )}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Financial & Treasury Rules */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-600" />
              Treasury & Payout Parameters
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Rules governing currency, minimum withdrawal requests, and referral commission percentages.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">Operational Currency</label>
              <Input
                value={form.default_currency || "NGN"}
                onChange={(e) => setForm({ ...form, default_currency: e.target.value })}
                className="rounded-xl border-slate-200 text-xs font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Minimum Member Withdrawal Request (NGN)
              </label>
              <Input
                type="number"
                value={form.minimum_withdrawal_amount || "5000"}
                onChange={(e) => setForm({ ...form, minimum_withdrawal_amount: e.target.value })}
                className="rounded-xl border-slate-200 text-xs font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Default Referral Commission (%)
              </label>
              <Input
                type="number"
                value={form.default_referral_commission_pct || "10"}
                onChange={(e) => setForm({ ...form, default_referral_commission_pct: e.target.value })}
                className="rounded-xl border-slate-200 text-xs font-mono"
              />
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Safeguards & Automation */}
        <Card className="border-slate-200 shadow-sm md:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              Ecosystem Governance & Verification Safeguards
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Enforce manual review checks before publishing opportunities or admitting verified merchants.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 border border-slate-200/60">
              <div>
                <div className="text-xs font-semibold text-slate-900">Opportunity Verification Gate</div>
                <div className="text-[11px] text-slate-500">Require administrator approval before listings appear on Radar</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    require_opportunity_verification:
                      form.require_opportunity_verification === "true" ? "false" : "true",
                  })
                }
                className="cursor-pointer"
              >
                {form.require_opportunity_verification === "true" ? (
                  <ToggleRight className="h-7 w-7 text-emerald-600" />
                ) : (
                  <ToggleLeft className="h-7 w-7 text-slate-400" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 border border-slate-200/60">
              <div>
                <div className="text-xs font-semibold text-slate-900">Auto-Approve Partner Registrations</div>
                <div className="text-[11px] text-slate-500">Instantly activate new merchant profiles without KYC review</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    auto_approve_partners: form.auto_approve_partners === "true" ? "false" : "true",
                  })
                }
                className="cursor-pointer"
              >
                {form.auto_approve_partners === "true" ? (
                  <ToggleRight className="h-7 w-7 text-emerald-600" />
                ) : (
                  <ToggleLeft className="h-7 w-7 text-slate-400" />
                )}
              </button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
