import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  ShoppingCart,
  Clock3,
  CheckCircle2,
  Truck,
  Eye,
  X,
  Package,
  CalendarDays,
  UserRound,
  IndianRupee,
  AlertCircle,
  LoaderCircle,
  FilePlus2,
} from "lucide-react";

import api from "../services/api";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const number = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const statusStyles = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PARTIALLY_APPROVED: "bg-orange-50 text-orange-700 border-orange-200",
  DISPATCHED: "bg-blue-50 text-blue-700 border-blue-200",
  PARTIALLY_DISPATCHED: "bg-violet-50 text-violet-700 border-violet-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${
        statusStyles[status] || "bg-slate-100 text-slate-600 border-slate-200"
      }`}
    >
      {String(status || "UNKNOWN").replaceAll("_", " ")}
    </span>
  );
}

function SummaryCard({ title, value, subtitle, icon: Icon, iconStyle }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconStyle}`}>
          <Icon size={21} />
        </div>
      </div>

      <h3 className="mt-5 text-2xl font-extrabold text-[#14213D]">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

export default function SalesOrders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [approvingId, setApprovingId] = useState(null);
  const [approvalError, setApprovalError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [form, setForm] = useState({
    order_number: "",
    customer_id: "",
    order_date: new Date().toISOString().slice(0, 10),
    product_id: "",
    quantity: "",
  });

  const loadData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const [ordersResponse, customersResponse] = await Promise.all([
        api.get("/sales/orders"),
        api.get("/customers"),
      ]);

      setOrders(ordersResponse.data.orders || []);
      setCustomers(customersResponse.data.customers || []);
      try {
        const userResponse = await api.get("/auth/me");
        setCurrentUser(userResponse.data);
      } catch {
        setCurrentUser(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load sales orders. Please check the backend connection."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const customerMap = useMemo(() => {
    return Object.fromEntries(
      customers.map((customer) => [
        customer.id,
        customer,
      ])
    );
  }, [customers]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const customer = customerMap[order.customer_id];

      const customerName = customer?.customer_name || "";

      const matchesSearch =
        order.order_number.toLowerCase().includes(search.toLowerCase()) ||
        customerName.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        activeFilter === "ALL" || order.status === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [orders, customerMap, search, activeFilter]);

  const totalValue = orders.reduce(
    (sum, order) => sum + Number(order.subtotal || 0),
    0
  );

  const pendingCount = orders.filter(
    (order) => order.status === "PENDING"
  ).length;

  const dispatchedCount = orders.filter(
    (order) => order.status === "DISPATCHED"
  ).length;

  const partialCount = orders.filter(
    (order) => order.status === "PARTIALLY_DISPATCHED"
  ).length;

  const viewOrder = async (order) => {
    setSelectedOrder({ ...order, details: null });
    setDetailLoading(true);

    try {
      const response = await api.get(`/sales/orders/${order.id}`);

      setSelectedOrder({
        ...order,
        details: response.data,
      });
    } catch (err) {
      setSelectedOrder({
        ...order,
        details: null,
        detailError:
          err.response?.data?.detail || "Unable to load order details.",
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApproveOrder = async (order) => {
    if (order.status !== "PENDING" || approvingId !== null) return;

    const confirmed = window.confirm(
      `Review ${order.order_number} for approval? The backend will approve only the quantity currently available in finished-goods stock. Any shortage will remain unapproved or cause the order to be rejected.`
    );

    if (!confirmed) return;

    setApprovalError("");
    setSuccessMessage("");
    setApprovingId(order.id);

    try {
      const response = await api.post(`/sales/orders/${order.id}/approve`);
      const resultStatus =
        response.data?.status ||
        response.data?.order_status ||
        "processed";

      setSuccessMessage(
        `${order.order_number} approval request completed. Result: ${String(
          resultStatus
        ).replaceAll("_", " ")}.`
      );

      await loadData(true);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(null);
      }
    } catch (err) {
      setApprovalError(
        err.response?.data?.detail ||
          "Unable to approve this order. Please verify your role and try again."
      );
    } finally {
      setApprovingId(null);
    }
  };

  const handleCreateOrder = async (event) => {
    event.preventDefault();

    setFormError("");
    setSuccessMessage("");

    if (
      !form.order_number.trim() ||
      !form.customer_id ||
      !form.product_id ||
      !form.quantity ||
      Number(form.quantity) <= 0
    ) {
      setFormError("Please complete all fields with valid values.");
      return;
    }

    setCreating(true);

    try {
      const payload = {
        order_number: form.order_number.trim(),
        customer_id: Number(form.customer_id),
        order_date: form.order_date,
        items: [
          {
            product_id: Number(form.product_id),
            quantity: Number(form.quantity),
          },
        ],
      };

      const response = await api.post("/sales/orders", payload);

      setSuccessMessage(
        `${response.data.order_number} created successfully.`
      );

      setForm({
        order_number: "",
        customer_id: "",
        order_date: new Date().toISOString().slice(0, 10),
        product_id: "",
        quantity: "",
      });

      setShowCreate(false);

      await loadData(true);
    } catch (err) {
      setFormError(
        err.response?.data?.detail ||
          "Unable to create the sales order."
      );
    } finally {
      setCreating(false);
    }
  };

  const filters = [
    "ALL",
    "PENDING",
    "APPROVED",
    "DISPATCHED",
    "PARTIALLY_DISPATCHED",
  ];

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <p className="text-sm text-slate-500">
            Workspace / Operations / Sales Orders
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-[#14213D]">
            Sales Orders
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage customer orders, approvals and fulfilment.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => {
              setFormError("");
              setShowCreate(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-[#14213D] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#20385E]"
          >
            <Plus size={18} />
            Create New Order
          </button>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={19} />
          {successMessage}
          <button
            onClick={() => setSuccessMessage("")}
            className="ml-auto"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {approvalError && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          <AlertCircle size={19} />
          {approvalError}
          <button
            onClick={() => setApprovalError("")}
            className="ml-auto"
            aria-label="Dismiss approval error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Orders"
          value={orders.length}
          subtitle="All recorded customer orders"
          icon={ShoppingCart}
          iconStyle="bg-teal-50 text-teal-600"
        />

        <SummaryCard
          title="Pending Approval"
          value={pendingCount}
          subtitle="Awaiting administrator review"
          icon={Clock3}
          iconStyle="bg-amber-50 text-amber-600"
        />

        <SummaryCard
          title="Dispatched Orders"
          value={dispatchedCount}
          subtitle="Successfully dispatched"
          icon={Truck}
          iconStyle="bg-blue-50 text-blue-600"
        />

        <SummaryCard
          title="Total Order Value"
          value={currency(totalValue)}
          subtitle={`${partialCount} partially dispatched`}
          icon={IndianRupee}
          iconStyle="bg-violet-50 text-violet-600"
        />
      </div>

      {/* ORDER TABLE */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#14213D]">
              Order Register
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Live customer order records
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search order or customer..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white"
            />
          </div>
        </div>

        {/* FILTERS */}
        <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-4">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeFilter === filter
                  ? "bg-[#14213D] text-white"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {filter.replaceAll("_", " ")}
            </button>
          ))}
        </div>

        {error && (
          <div className="m-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <LoaderCircle size={30} className="animate-spin text-teal-600" />
            <p className="text-sm text-slate-500">
              Loading sales orders...
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4 font-semibold">Order Number</th>
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Order Date</th>
                  <th className="px-6 py-4 font-semibold">Quantity</th>
                  <th className="px-6 py-4 font-semibold">Order Value</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const customer = customerMap[order.customer_id];

                  return (
                    <tr
                      key={order.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-5">
                        <p className="font-bold text-[#14213D]">
                          {order.order_number}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          ID #{order.id}
                        </p>
                      </td>

                      <td className="px-6 py-5">
                        <p className="text-sm font-semibold text-slate-700">
                          {customer?.customer_name || `Customer #${order.customer_id}`}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {customer?.customer_type || "Customer"}
                        </p>
                      </td>

                      <td className="px-6 py-5 text-sm text-slate-600">
                        {order.order_date}
                      </td>

                      <td className="px-6 py-5 text-sm font-medium text-slate-700">
                        {number(order.total_quantity)}
                      </td>

                      <td className="px-6 py-5 text-sm font-bold text-[#14213D]">
                        {currency(order.subtotal)}
                      </td>

                      <td className="px-6 py-5">
                        <StatusBadge status={order.status} />
                      </td>

                      <td className="px-6 py-5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {currentUser?.role?.toUpperCase() === "ADMIN" &&
                            order.status === "PENDING" && (
                              <button
                                onClick={() => handleApproveOrder(order)}
                                disabled={approvingId !== null}
                                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {approvingId === order.id ? (
                                  <LoaderCircle size={15} className="animate-spin" />
                                ) : (
                                  <CheckCircle2 size={15} />
                                )}
                                {approvingId === order.id ? "Processing..." : "Approve"}
                              </button>
                            )}
                          <button
                            onClick={() => viewOrder(order)}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                          >
                            <Eye size={15} />
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-6 py-16 text-center">
                      <Package
                        size={35}
                        className="mx-auto mb-3 text-slate-300"
                      />
                      <p className="font-semibold text-slate-600">
                        No orders found
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Try changing your search or filter.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-400 sm:flex-row">
          <span>
            Showing {filteredOrders.length} of {orders.length} orders
          </span>
          <span>Data source: PostgreSQL</span>
        </div>
      </div>

      {/* CREATE ORDER MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-xl font-bold text-[#14213D]">
                  Create Sales Order
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Enter customer and product details
                </p>
              </div>

              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-5 p-6">

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Order Number
                </label>
                <input
                  required
                  value={form.order_number}
                  onChange={(e) =>
                    setForm({ ...form, order_number: e.target.value })
                  }
                  placeholder="SO-2026-003"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Customer
                </label>
                <select
                  required
                  value={form.customer_id}
                  onChange={(e) =>
                    setForm({ ...form, customer_id: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
                >
                  <option value="">Select customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.customer_name} — {customer.state}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Order Date
                </label>
                <input
                  type="date"
                  required
                  value={form.order_date}
                  onChange={(e) =>
                    setForm({ ...form, order_date: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Product ID
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.product_id}
                    onChange={(e) =>
                      setForm({ ...form, product_id: e.target.value })
                    }
                    placeholder="1"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    required
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
                    placeholder="100"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-blue-50 p-4 text-xs leading-5 text-blue-700">
                The backend retrieves the product selling price automatically.
                New orders are created with PENDING status and require administrator approval.
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#14213D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#20385E] disabled:opacity-60"
                >
                  {creating ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <FilePlus2 size={17} />
                  )}
                  {creating ? "Creating..." : "Create Order"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                  Order Details
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#14213D]">
                  {selectedOrder.order_number}
                </h2>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex min-h-60 items-center justify-center">
                <LoaderCircle
                  size={30}
                  className="animate-spin text-teal-600"
                />
              </div>
            ) : (
              <div className="space-y-6 p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <UserRound size={15} />
                      Customer
                    </div>
                    <p className="mt-2 font-bold text-[#14213D]">
                      {customerMap[selectedOrder.customer_id]?.customer_name ||
                        `Customer #${selectedOrder.customer_id}`}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {customerMap[selectedOrder.customer_id]?.state || ""}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <CalendarDays size={15} />
                      Order Date
                    </div>
                    <p className="mt-2 font-bold text-[#14213D]">
                      {selectedOrder.order_date}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Package size={15} />
                      Total Quantity
                    </div>
                    <p className="mt-2 font-bold text-[#14213D]">
                      {number(selectedOrder.total_quantity)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <IndianRupee size={15} />
                      Order Value
                    </div>
                    <p className="mt-2 font-bold text-[#14213D]">
                      {currency(selectedOrder.subtotal)}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold text-[#14213D]">
                      Order Status
                    </h3>
                    <StatusBadge status={selectedOrder.status} />
                  </div>
                </div>

                {selectedOrder.detailError && (
                  <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    {selectedOrder.detailError}
                  </p>
                )}

                {selectedOrder.details && (
                  <div>
                    <h3 className="mb-3 font-bold text-[#14213D]">
                      Order Items
                    </h3>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-[450px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-400">
                          <tr>
                            <th className="p-3">Product ID</th>
                            <th className="p-3">Ordered</th>
                            <th className="p-3">Approved</th>
                            <th className="p-3">Unit Price</th>
                            <th className="p-3">Total</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {selectedOrder.details.items.map((item, index) => (
                            <tr key={index}>
                              <td className="p-3 font-semibold">
                                #{item.product_id}
                              </td>
                              <td className="p-3">
                                {number(item.ordered_quantity)}
                              </td>
                              <td className="p-3">
                                {number(item.approved_quantity)}
                              </td>
                              <td className="p-3">
                                {currency(item.unit_price)}
                              </td>
                              <td className="p-3 font-semibold">
                                {currency(item.line_total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end border-t border-slate-100 p-5">
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl bg-[#14213D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#20385E]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}