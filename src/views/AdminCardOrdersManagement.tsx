"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CreditCard,
  Truck,
  MapPin,
  Phone,
  Search,
  CheckCircle2,
  Clock,
  Package,
  RefreshCw,
  ExternalLink,
  Edit,
  Trash2,
  Copy,
  AlertCircle,
  X,
  Loader2,
  Calendar,
  Building,
} from "lucide-react";
import { toast } from "sonner";
import {
  CARD_PRICE_NAIRA,
  type CardDeliveryStatus,
  type MembershipCardOrder,
} from "@/types/card-orders";

const COURIER_PRESETS = [
  "GIG Logistics",
  "DHL Express",
  "Speedaf Nigeria",
  "FedEx Nigeria",
  "Red Star Express",
  "Kwik Delivery",
  "Local City Dispatch",
];

export function AdminCardOrdersManagement() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | CardDeliveryStatus>("all");
  const [editingOrder, setEditingOrder] = useState<MembershipCardOrder | null>(null);

  // Status edit form state
  const [editStatus, setEditStatus] = useState<CardDeliveryStatus>("processing");
  const [editCourier, setEditCourier] = useState("");
  const [editTracking, setEditTracking] = useState("");
  const [editAdminNotes, setEditAdminNotes] = useState("");

  const utils = trpc.useUtils();
  const ordersQuery = trpc.cardOrders.adminOrders.useQuery();

  const updateStatusMutation = trpc.cardOrders.updateStatus.useMutation({
    onSuccess: (res) => {
      if (!res.success) {
        toast.error(res.error || "Failed to update order.");
        return;
      }
      toast.success("Order status and dispatch details updated!");
      utils.cardOrders.adminOrders.invalidate();
      utils.cardOrders.myOrders.invalidate();
      setEditingOrder(null);
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteOrderMutation = trpc.cardOrders.deleteOrder.useMutation({
    onSuccess: () => {
      toast.success("Order deleted.");
      utils.cardOrders.adminOrders.invalidate();
      utils.cardOrders.myOrders.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleOpenEdit = (order: MembershipCardOrder) => {
    setEditingOrder(order);
    setEditStatus(order.deliveryStatus);
    setEditCourier(order.courierPartner || "GIG Logistics");
    setEditTracking(order.trackingNumber || "");
    setEditAdminNotes(order.adminNotes || "");
  };

  const handleSaveStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;

    updateStatusMutation.mutate({
      orderId: editingOrder.id,
      deliveryStatus: editStatus,
      courierPartner: editCourier.trim() || undefined,
      trackingNumber: editTracking.trim() || undefined,
      adminNotes: editAdminNotes.trim() || undefined,
    });
  };

  const handleDelete = (orderId: string) => {
    if (confirm("Are you sure you want to delete this card order?")) {
      deleteOrderMutation.mutate(orderId);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label}: ${text}`);
  };

  const allOrders = ordersQuery.data?.orders || [];
  const stats = ordersQuery.data?.stats || {
    totalOrders: allOrders.length,
    totalRevenue: allOrders.length * CARD_PRICE_NAIRA,
    processingCount: 0,
    inTransitCount: 0,
    deliveredCount: 0,
  };

  // Filter orders
  const filtered = allOrders.filter((order) => {
    const matchesFilter = statusFilter === "all" || order.deliveryStatus === statusFilter;
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      order.recipientName.toLowerCase().includes(q) ||
      order.recipientPhone.toLowerCase().includes(q) ||
      order.city.toLowerCase().includes(q) ||
      order.state.toLowerCase().includes(q) ||
      order.deliveryAddress.toLowerCase().includes(q) ||
      (order.trackingNumber && order.trackingNumber.toLowerCase().includes(q)) ||
      order.id.toLowerCase().includes(q);

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
              <CreditCard className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">
              Membership Card Orders
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Physical smart membership cards priced at ₦2,080 each. Free office pick up, physical delivery can be arranged.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => ordersQuery.refetch()}
          disabled={ordersQuery.isLoading}
          className="rounded-full border-slate-300"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${ordersQuery.isLoading ? "animate-spin" : ""}`} />
          Refresh Orders
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Total Card Orders</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalOrders}</div>
              <div className="text-xs text-slate-500 mt-0.5">Physical card requests</div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <CreditCard className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Total Revenue</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                ₦{stats.totalRevenue.toLocaleString()}
              </div>
              <div className="text-xs text-emerald-600 font-medium mt-0.5">
                ₦{CARD_PRICE_NAIRA.toLocaleString()} / card
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">In Production / Processing</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">
                {stats.processingCount}
              </div>
              <div className="text-xs text-amber-700 mt-0.5">Production & preparation</div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Package className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">In Transit & Delivered</div>
              <div className="text-2xl font-bold text-sky-600 mt-1">
                {stats.inTransitCount + stats.deliveredCount}
              </div>
              <div className="text-xs text-sky-700 mt-0.5">
                {stats.inTransitCount} on the way · {stats.deliveredCount} delivered
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
              <Truck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-200/80 shadow-sm">
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by recipient name, phone, address, city, state, or tracking #..."
              className="pl-9 rounded-xl border-slate-200 text-sm"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            {(
              [
                { id: "all", label: `All (${allOrders.length})` },
                { id: "processing", label: `Processing (${stats.processingCount})` },
                { id: "in_transit", label: `In Transit (${stats.inTransitCount})` },
                { id: "delivered", label: `Delivered (${stats.deliveredCount})` },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.id}
                size="sm"
                variant={statusFilter === tab.id ? "default" : "outline"}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-full text-xs font-medium shrink-0 ${
                  statusFilter === tab.id
                    ? "bg-slate-950 text-white"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Orders List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 p-12 text-center bg-white">
            <CreditCard className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No card orders found</h3>
            <p className="mt-1 text-xs text-slate-500">
              {search
                ? "No orders matched your search criteria."
                : "No physical membership card orders placed yet."}
            </p>
          </div>
        ) : (
          filtered.map((order) => {
            const isProcessing = order.deliveryStatus === "processing";
            const isInTransit = order.deliveryStatus === "in_transit";
            const isDelivered = order.deliveryStatus === "delivered";

            return (
              <Card
                key={order.id}
                className="overflow-hidden border-slate-200/80 shadow-sm transition hover:shadow-md hover:border-orange-200"
              >
                <div className="p-5 sm:p-6 space-y-4">
                  {/* Order Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {order.id}
                      </span>
                      <Badge className="bg-orange-50 text-orange-700 border-orange-200 text-xs font-semibold px-2 py-0.5">
                        {order.memberTier.toUpperCase()} MEMBER
                      </Badge>
                      <Badge
                        className={`text-xs font-semibold px-2 py-0.5 ${
                          order.paymentStatus === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {order.paymentStatus === "paid" ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Paid ₦2,080
                          </span>
                        ) : (
                          "Pending Payment"
                        )}
                      </Badge>
                      <Badge
                        className={`text-xs font-semibold px-2 py-0.5 ${
                          order.fulfillmentMethod === "delivery"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {order.fulfillmentMethod === "delivery" ? (
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3 w-3" /> Physical Delivery
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Building className="h-3 w-3" /> Free Office Pick-Up
                          </span>
                        )}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        Placed {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge
                        className={`text-xs px-2.5 py-0.5 font-bold ${
                          isDelivered
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : isInTransit
                            ? "bg-sky-50 text-sky-800 border-sky-300"
                            : "bg-amber-50 text-amber-800 border-amber-300"
                        }`}
                      >
                        {isDelivered ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Delivered / Picked Up
                          </span>
                        ) : isInTransit ? (
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3 w-3" /> In Transit / Dispatched
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Package className="h-3 w-3" /> Processing / In Production
                          </span>
                        )}
                      </Badge>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenEdit(order)}
                        className="rounded-full border-slate-300 text-xs h-8"
                      >
                        <Edit className="mr-1.5 h-3.5 w-3.5 text-slate-600" />
                        Update Status
                      </Button>

                      <button
                        type="button"
                        onClick={() => handleDelete(order.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        title="Delete order"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Order Details Body */}
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {/* Recipient info */}
                    <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 space-y-2">
                      <div className="text-xs uppercase font-bold tracking-wider text-slate-500">
                        Recipient & Contact
                      </div>
                      <div className="font-semibold text-slate-900 text-base">
                        {order.recipientName}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Phone className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                        <a
                          href={`tel:${order.recipientPhone}`}
                          className="font-medium hover:text-orange-600 transition"
                        >
                          {order.recipientPhone}
                        </a>
                        <button
                          type="button"
                          onClick={() => copyText(order.recipientPhone, "Phone")}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                      {order.userEmail && (
                        <div className="text-xs text-slate-500 truncate">{order.userEmail}</div>
                      )}
                    </div>

                    {/* Delivery Address */}
                    <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 space-y-2">
                      <div className="text-xs uppercase font-bold tracking-wider text-slate-500">
                        Physical Delivery Address
                      </div>
                      <div className="flex items-start gap-2 text-xs text-slate-800 leading-relaxed font-medium">
                        <MapPin className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                        <div>
                          <div>{order.deliveryAddress}</div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {order.city}, {order.state}
                          </div>
                        </div>
                      </div>
                      {order.landmark && (
                        <div className="text-xs text-slate-600 italic bg-white/80 px-2.5 py-1 rounded border border-slate-200/60">
                          Landmark: {order.landmark}
                        </div>
                      )}
                    </div>

                    {/* Courier Dispatch & Tracking */}
                    <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 space-y-2 md:col-span-2 lg:col-span-1">
                      <div className="text-xs uppercase font-bold tracking-wider text-slate-500">
                        Courier & Tracking
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Partner:</span>
                        <span className="font-semibold text-slate-900">
                          {order.courierPartner || "Not assigned yet"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Tracking Code:</span>
                        {order.trackingNumber ? (
                          <div className="flex items-center gap-1.5 font-mono font-bold text-orange-700 bg-orange-100/70 px-2 py-0.5 rounded">
                            <span>{order.trackingNumber}</span>
                            <button
                              type="button"
                              onClick={() => copyText(order.trackingNumber!, "Tracking #")}
                              className="text-orange-900 hover:text-orange-700"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </div>
                      {order.notes && (
                        <div className="text-xs text-slate-600 bg-amber-50/60 p-2.5 rounded border border-amber-200/40">
                          <strong>Member Note:</strong> {order.notes}
                        </div>
                      )}
                      {order.adminNotes && (
                        <div className="text-xs text-slate-600 bg-sky-50/60 p-2.5 rounded border border-sky-200/40">
                          <strong>Admin Note:</strong> {order.adminNotes}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    Update Dispatch & Tracking
                  </h3>
                  <p className="text-xs text-slate-500">Order #{editingOrder.id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStatus} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Delivery Status *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "processing", label: "Processing", Icon: Package },
                      { id: "in_transit", label: "In Transit", Icon: Truck },
                      { id: "delivered", label: "Delivered", Icon: CheckCircle2 },
                    ] as const
                  ).map((st) => {
                    const StatusIcon = st.Icon;
                    return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setEditStatus(st.id)}
                      className={`h-10 inline-flex items-center justify-center gap-1.5 text-xs font-bold rounded-xl border transition ${
                        editStatus === st.id
                          ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      {st.label}
                    </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Courier Partner Name
                </label>
                <div className="flex gap-2">
                  <Input
                    value={editCourier}
                    onChange={(e) => setEditCourier(e.target.value)}
                    placeholder="e.g. GIG Logistics, DHL Express, Speedaf"
                    className="rounded-xl border-slate-300"
                  />
                  <select
                    onChange={(e) => {
                      if (e.target.value) setEditCourier(e.target.value);
                    }}
                    value=""
                    className="h-10 px-2 text-xs border border-slate-300 rounded-xl bg-slate-50 text-slate-700"
                  >
                    <option value="">Presets...</option>
                    {COURIER_PRESETS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Waybill / Tracking Code
                </label>
                <Input
                  value={editTracking}
                  onChange={(e) => setEditTracking(e.target.value)}
                  placeholder="e.g. GIG-LG-982341 or DHL-441209"
                  className="rounded-xl border-slate-300 font-mono text-sm"
                />
                <span className="text-xs text-slate-500 mt-1 block">
                  The member will see this code on their dashboard and in their notifications.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Admin Dispatch Notes (Optional)
                </label>
                <Textarea
                  value={editAdminNotes}
                  onChange={(e) => setEditAdminNotes(e.target.value)}
                  placeholder="e.g. Package dispatched via Lekki terminal rider. Estimated arrival Thursday."
                  rows={2}
                  className="rounded-xl border-slate-300 text-xs"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingOrder(null)}
                  className="flex-1 rounded-full border-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateStatusMutation.isPending}
                  className="flex-1 rounded-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white font-medium"
                >
                  {updateStatusMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    "Save & Notify Member"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
