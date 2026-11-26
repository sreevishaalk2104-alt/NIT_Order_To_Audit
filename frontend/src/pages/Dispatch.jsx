import { useEffect, useMemo, useState } from "react";
import {
  Truck,
  Package,
  CheckCircle2,
  Search,
  RefreshCw,
  FileText,
  CalendarDays,
  MapPin,
  ArrowUpRight,
  Clock3,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";

export default function Dispatch() {
  const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadDispatches = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dispatches/");
      const data = response.data;

      const records = Array.isArray(data)
        ? data
        : data?.dispatches || data?.records || data?.items || [];

      setDispatches(records);
    } catch (err) {
      console.error("Dispatch loading error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load dispatch records. Please check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDispatches();
  }, []);

  const filteredDispatches = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return dispatches;

    return dispatches.filter((item) =>
      [
        item.dispatch_number,
        item.order_number,
        item.customer_name,
        item.invoice_number,
        item.status,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [dispatches, search]);

  const totalQuantity = dispatches.reduce(
    (total, item) => total + Number(item.dispatched_quantity || 0),
    0
  );

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatQuantity = (quantity) =>
    Number(quantity || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 text-sm text-slate-400">
            Workspace / Operations / Dispatch
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#14213D]">
            Dispatch Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor finished goods movement and customer deliveries.
          </p>
        </div>

        <button
          onClick={loadDispatches}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Records
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Dispatches"
          value={dispatches.length}
          description="Recorded dispatch transactions"
          icon={<Truck size={22} />}
          color="teal"
        />

        <StatCard
          title="Total Dispatched"
          value={`${formatQuantity(totalQuantity)} packets`}
          description="Finished goods dispatched"
          icon={<Package size={22} />}
          color="blue"
        />

        <StatCard
          title="Dispatch Transactions"
          value={dispatches.length}
          description="Recorded delivery movements"
          icon={<CheckCircle2 size={22} />}
          color="purple"
        />
      </div>

      {/* Dispatch Register */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#14213D]">
              Dispatch Register
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Live dispatch transactions retrieved from the database.
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search dispatch, customer or invoice..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Responsive Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[1180px] table-auto text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="w-[20%] whitespace-nowrap px-6 py-4 font-semibold">
                  Dispatch Details
                </th>

                <th className="w-[17%] whitespace-nowrap px-6 py-4 font-semibold">
                  Customer
                </th>

                <th className="w-[14%] whitespace-nowrap px-6 py-4 font-semibold">
                  Sales Order
                </th>

                <th className="w-[16%] whitespace-nowrap px-6 py-4 font-semibold">
                  Invoice
                </th>

                <th className="w-[14%] whitespace-nowrap px-6 py-4 font-semibold">
                  Dispatch Date
                </th>

                <th className="w-[10%] whitespace-nowrap px-6 py-4 font-semibold">
                  Quantity
                </th>

                <th className="w-[9%] whitespace-nowrap px-6 py-4 font-semibold">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-16 text-center">
                    <RefreshCw
                      size={25}
                      className="mx-auto animate-spin text-teal-600"
                    />

                    <p className="mt-3 text-sm text-slate-400">
                      Loading dispatch records...
                    </p>
                  </td>
                </tr>
              ) : filteredDispatches.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-16 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Truck size={25} />
                    </div>

                    <p className="mt-4 font-semibold text-slate-700">
                      No dispatch records found
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      Try changing your search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredDispatches.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-slate-50/80"
                  >
                    {/* Dispatch Details */}
                    <td className="whitespace-nowrap px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                          <Truck size={19} />
                        </div>

                        <div>
                          <p className="font-bold text-[#14213D]">
                            {item.dispatch_number}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            Dispatch #{item.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="whitespace-nowrap px-6 py-5">
                      <p className="font-semibold text-slate-700">
                        {item.customer_name || "—"}
                      </p>

                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                        <MapPin size={12} />
                        {item.customer_state || "—"}
                      </p>
                    </td>

                    {/* Sales Order */}
                    <td className="whitespace-nowrap px-6 py-5">
                      <span className="inline-block rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                        {item.order_number || `Order #${item.sales_order_id}`}
                      </span>
                    </td>

                    {/* Invoice */}
                    <td className="whitespace-nowrap px-6 py-5">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                        <FileText
                          size={15}
                          className="shrink-0 text-blue-500"
                        />

                        <span>{item.invoice_number || "—"}</span>
                      </div>
                    </td>

                    {/* Dispatch Date */}
                    <td className="whitespace-nowrap px-6 py-5">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <CalendarDays
                          size={15}
                          className="shrink-0 text-slate-400"
                        />

                        {formatDate(item.dispatch_date)}
                      </div>
                    </td>

                    {/* Quantity */}
                    <td className="whitespace-nowrap px-6 py-5">
                      <span className="font-bold text-[#14213D]">
                        {formatQuantity(item.dispatched_quantity)}
                      </span>

                      <span className="ml-1 text-xs text-slate-400">
                        packets
                      </span>
                    </td>

                    {/* Status */}
                    <td className="whitespace-nowrap px-6 py-5">
                      <StatusBadge status={item.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Register Footer */}
        <div className="flex flex-col justify-between gap-2 border-t border-slate-100 px-6 py-4 text-xs text-slate-400 sm:flex-row">
          <span>
            Showing {filteredDispatches.length} of {dispatches.length} records
          </span>

          <span className="flex items-center gap-1">
            <Clock3 size={13} />
            Live database records
          </span>
        </div>
      </section>

      {/* Operational Note */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-5">
        <div className="rounded-lg bg-white p-2 text-blue-600 shadow-sm">
          <ArrowUpRight size={19} />
        </div>

        <div>
          <h3 className="font-bold text-slate-800">
            Inventory Traceability
          </h3>

          <p className="mt-1 text-sm leading-6 text-slate-500">
            Dispatch transactions are linked to sales orders and GST invoices.
            Finished goods movements are recorded in the inventory ledger to
            maintain stock traceability.
          </p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, description, icon, color }) {
  const styles = {
    teal: "bg-teal-50 text-teal-600",
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <div className={`rounded-xl p-3 ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <h3 className="mt-5 text-3xl font-extrabold tracking-tight text-[#14213D]">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = (status || "").toUpperCase();
  const isCompleted = normalized === "DISPATCHED";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
        isCompleted
          ? "bg-emerald-50 text-emerald-700"
          : "bg-amber-50 text-amber-700"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isCompleted ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />

      {normalized || "UNKNOWN"}
    </span>
  );
}