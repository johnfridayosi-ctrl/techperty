"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  RefreshCw,
  Search,
  TrendingUp,
  CircleDollarSign,
  Building2,
  Users,
  CheckCircle2,
  FileText,
  BarChart3,
  Layers,
  Star,
} from "lucide-react";

export function AdminReportsCenter() {
  const [reportType, setReportType] = useState<"financial" | "partners" | "growth">("financial");
  const [dateRange, setDateRange] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin?action=reports&type=${reportType}&range=${dateRange}`);
      const json = await res.json();
      if (json.success) {
        setReportData(json);
      } else {
        toast.error(json.error || "Failed to load report data.");
      }
    } catch (err: any) {
      toast.error(err.message || "Network error loading report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, dateRange]);

  const handleDownloadCSV = () => {
    if (!reportData?.csv) {
      toast.error("No CSV data available to download.");
      return;
    }

    const blob = new Blob([reportData.csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `rox-tech-${reportType}-report-${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Downloaded ${reportType} report CSV.`);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  // Filter items in active table
  const items = (reportData?.data || []).filter((item: any) => {
    const textToSearch = JSON.stringify(item).toLowerCase();
    const matchesSearch = !searchQuery || textToSearch.includes(searchQuery.toLowerCase());
    const matchesCat =
      categoryFilter === "all" ||
      (item.category && item.category === categoryFilter) ||
      (item.tier && item.tier === categoryFilter) ||
      (item.status && item.status === categoryFilter);
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
              Intelligence & Governance
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Executive Reports & Reconciliation
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Export verified reconciliation sheets, partner engagement statistics, and membership growth telemetry.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReport}
            disabled={loading}
            className="rounded-xl border-slate-200 text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrintPDF}
            className="rounded-xl border-slate-200 text-xs"
          >
            <Printer className="mr-1.5 h-3.5 w-3.5 text-slate-600" />
            Print / PDF
          </Button>

          <Button
            size="sm"
            onClick={handleDownloadCSV}
            disabled={!reportData?.csv}
            className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs font-semibold shadow-xs"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Download CSV
          </Button>
        </div>
      </div>

      {/* Report Selection Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => {
            setReportType("financial");
            setCategoryFilter("all");
          }}
          className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition ${
            reportType === "financial"
              ? "border-emerald-300 bg-emerald-50/50 shadow-xs ring-1 ring-emerald-500/20"
              : "border-slate-200 bg-white hover:bg-slate-50"
          }`}
        >
          <div className={`p-2.5 rounded-xl ${reportType === "financial" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>
            <CircleDollarSign className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Financial Reconciliation</div>
            <div className="text-xs text-slate-500 mt-0.5">Paystack revenues & refunds ledger</div>
          </div>
        </button>

        <button
          onClick={() => {
            setReportType("partners");
            setCategoryFilter("all");
          }}
          className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition ${
            reportType === "partners"
              ? "border-blue-300 bg-blue-50/50 shadow-xs ring-1 ring-blue-500/20"
              : "border-slate-200 bg-white hover:bg-slate-50"
          }`}
        >
          <div className={`p-2.5 rounded-xl ${reportType === "partners" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Partner Performance</div>
            <div className="text-xs text-slate-500 mt-0.5">Discounts, redemptions & ratings</div>
          </div>
        </button>

        <button
          onClick={() => {
            setReportType("growth");
            setCategoryFilter("all");
          }}
          className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition ${
            reportType === "growth"
              ? "border-purple-300 bg-purple-50/50 shadow-xs ring-1 ring-purple-500/20"
              : "border-slate-200 bg-white hover:bg-slate-50"
          }`}
        >
          <div className={`p-2.5 rounded-xl ${reportType === "growth" ? "bg-purple-600 text-white" : "bg-slate-100 text-slate-600"}`}>
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Membership Growth</div>
            <div className="text-xs text-slate-500 mt-0.5">User registrations, tiers & points</div>
          </div>
        </button>
      </div>

      {/* Date Range & Search Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl bg-white p-3 border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Calendar className="h-4 w-4 text-slate-400 shrink-0 ml-1" />
          <span className="text-xs font-medium text-slate-600 shrink-0">Date Range:</span>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 outline-none"
          >
            <option value="all">All Time</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="365d">Past 12 Months</option>
          </select>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search in table..."
              className="pl-8 h-8 rounded-xl border-slate-200 text-xs bg-slate-50"
            />
          </div>
        </div>
      </div>

      {/* Report Table Card */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-slate-900 capitalize">
              {reportType} Detailed Records
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Showing {items.length} records · Verified from MySQL primary database
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12 text-xs text-slate-500">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin text-blue-600" /> Compiling report data...
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No records found for the selected criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              {reportType === "financial" && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-xs font-semibold">
                    <tr>
                      <th className="p-3">Payment ID</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Reference</th>
                      <th className="p-3 text-right">Amount (NGN)</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((row: any) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="p-3 font-mono text-slate-600">#{row.id}</td>
                        <td className="p-3 text-slate-600">{row.date ? new Date(row.date).toLocaleDateString() : "—"}</td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-900">{row.userName}</div>
                          <div className="text-xs text-slate-500">{row.userEmail}</div>
                        </td>
                        <td className="p-3 font-mono text-xs text-slate-600">{row.reference}</td>
                        <td className="p-3 text-right font-bold text-slate-900">₦{Number(row.amount).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <Badge
                            className={`text-xs font-semibold px-2 py-0.5 ${
                              row.status === "success"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : row.status === "refunded"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {row.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {reportType === "partners" && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-xs font-semibold">
                    <tr>
                      <th className="p-3">Partner</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Location</th>
                      <th className="p-3">Perk Offer</th>
                      <th className="p-3 text-center">Redemptions</th>
                      <th className="p-3 text-center">Rating</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((row: any) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="p-3 font-semibold text-slate-900">{row.businessName}</td>
                        <td className="p-3 text-slate-600">{row.category}</td>
                        <td className="p-3 text-slate-500">{row.location}</td>
                        <td className="p-3 text-emerald-700 font-medium">{row.discountOffer}</td>
                        <td className="p-3 text-center font-bold text-slate-900">{row.redemptions}</td>
                        <td className="p-3 text-center font-semibold text-amber-600">
                          <span className="inline-flex items-center justify-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                            {row.rating}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <Badge className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-700 border-slate-200">
                            {row.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {reportType === "growth" && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-xs font-semibold">
                    <tr>
                      <th className="p-3">Member</th>
                      <th className="p-3">Membership Tier</th>
                      <th className="p-3">Role</th>
                      <th className="p-3 text-center">Points</th>
                      <th className="p-3">Joined Date</th>
                      <th className="p-3 text-center">Account Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((row: any) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="p-3">
                          <div className="font-semibold text-slate-900">{row.name}</div>
                          <div className="text-xs text-slate-500">{row.email}</div>
                        </td>
                        <td className="p-3">
                          <span className="capitalize font-medium text-slate-700">{row.tier}</span>
                        </td>
                        <td className="p-3 font-mono text-xs text-purple-700">{row.role}</td>
                        <td className="p-3 text-center font-bold text-slate-900">{row.points}</td>
                        <td className="p-3 text-slate-500">{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "—"}</td>
                        <td className="p-3 text-center">
                          <Badge
                            className={`text-xs font-semibold px-2 py-0.5 ${
                              row.status === "Active"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {row.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
