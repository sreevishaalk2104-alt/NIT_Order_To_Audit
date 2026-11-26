import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  RefreshCw,
  Search,
  Download,
  ShieldCheck,
  ShoppingCart,
  Package,
  Factory,
  ReceiptText,
  Wallet,
  ClipboardList,
  ArrowDownLeft,
  ArrowUpRight,
  FileSpreadsheet,
  CalendarDays,
} from "lucide-react";

import api from "../services/api";

const endpoints = {
  summary: "/audit/summary",
  logs: "/audit/logs",
  raw: "/audit/inventory/raw-materials",
  finished: "/audit/inventory/finished-goods",
  purchases: "/audit/purchases",
  production: "/audit/production",
  payments: "/audit/payments",
};

const tabs = [
  { name: "Overview", key: "overview", icon: Activity },
  { name: "Audit Trail", key: "logs", icon: ClipboardList },
  { name: "Raw Materials", key: "raw", icon: Package },
  { name: "Finished Goods", key: "finished", icon: Factory },
  { name: "Purchases", key: "purchases", icon: ShoppingCart },
  { name: "Production", key: "production", icon: Factory },
  { name: "Payments", key: "payments", icon: Wallet },
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const dateTime = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const dateOnly = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold text-slate-900">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message = "No records available." }) {
  return (
    <div className="py-14 text-center text-sm text-slate-400">
      <ClipboardList size={30} className="mx-auto mb-3 opacity-40" />
      {message}
    </div>
  );
}

function TableWrapper({ title, subtitle, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <h2 className="font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function DataTable({ headers, children, empty, loading }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[750px] text-left">
        <thead className="bg-slate-50">
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {loading ? (
            <tr>
              <td
                colSpan={headers.length}
                className="px-5 py-12 text-center text-sm text-slate-400"
              >
                Loading records...
              </td>
            </tr>
          ) : children.length === 0 ? (
            <tr>
              <td colSpan={headers.length}>
                <EmptyState message={empty} />
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

function exportCSV(filename, rows) {
  if (!rows || rows.length === 0) {
    alert("There are no records available to export.");
    return;
  }

  const headers = Object.keys(rows[0]);

  const escapeCSV = (value) => {
    const text = String(value ?? "");
    return `"${text.replaceAll('"', '""')}"`;
  };

  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCSV(row[header])).join(",")
    ),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export default function AuditReports() {
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");

  const [data, setData] = useState({
    summary: null,
    logs: [],
    raw: [],
    finished: [],
    purchases: [],
    production: [],
    payments: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadAuditData(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const [
        summaryRes,
        logsRes,
        rawRes,
        finishedRes,
        purchasesRes,
        productionRes,
        paymentsRes,
      ] = await Promise.all([
        api.get(endpoints.summary),
        api.get(endpoints.logs),
        api.get(endpoints.raw),
        api.get(endpoints.finished),
        api.get(endpoints.purchases),
        api.get(endpoints.production),
        api.get(endpoints.payments),
      ]);

      setData({
        summary: summaryRes.data.audit_summary || {},
        logs: logsRes.data.audit_logs || [],
        raw: rawRes.data.movements || [],
        finished: finishedRes.data.movements || [],
        purchases: purchasesRes.data.purchase_records || [],
        production: productionRes.data.production_records || [],
        payments: paymentsRes.data.payment_records || [],
      });
    } catch (err) {
      console.error("Audit loading error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load audit information. Please check the backend."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAuditData();
  }, []);

  const summary = data.summary || {};

  const totalEvents = Object.values(summary).reduce(
    (total, value) => total + Number(value || 0),
    0
  );

  const searchable = (records, fields) =>
    records.filter((record) =>
      fields
        .map((field) => record[field] ?? "")
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  const filteredLogs = useMemo(
    () =>
      searchable(data.logs, [
        "action",
        "remarks",
        "sales_order_id",
        "order_number",
        "performed_by_name",
        "attribution_status",
      ]),
    [data.logs, search]
  );

  const filteredRaw = useMemo(
    () =>
      searchable(data.raw, [
        "transaction_type",
        "reference_number",
        "material_id",
      ]),
    [data.raw, search]
  );

  const filteredFinished = useMemo(
    () =>
      searchable(data.finished, [
        "transaction_type",
        "reference_number",
        "product_id",
      ]),
    [data.finished, search]
  );

  const filteredPurchases = useMemo(
    () =>
      searchable(data.purchases, [
        "supplier_invoice_number",
        "status",
      ]),
    [data.purchases, search]
  );

  const filteredProduction = useMemo(
    () =>
      searchable(data.production, [
        "batch_number",
        "status",
        "bom_id",
      ]),
    [data.production, search]
  );

  const filteredPayments = useMemo(
    () =>
      searchable(data.payments, [
        "payment_reference",
        "invoice_number",
        "payment_mode",
      ]),
    [data.payments, search]
  );

  function exportCurrentTab() {
    const exports = {
      logs: ["Audit_Trail.csv", filteredLogs],
      raw: ["Raw_Material_Audit.csv", filteredRaw],
      finished: ["Finished_Goods_Audit.csv", filteredFinished],
      purchases: ["Purchase_Audit.csv", filteredPurchases],
      production: ["Production_Audit.csv", filteredProduction],
      payments: ["Payment_Audit.csv", filteredPayments],
    };

    if (activeTab === "overview") {
      exportCSV("Audit_Summary.csv", [
        { category: "Sales Audit Events", records: summary.sales_audit_events },
        { category: "Raw Material Movements", records: summary.raw_material_movements },
        { category: "Finished Goods Movements", records: summary.finished_goods_movements },
        { category: "Purchase Records", records: summary.purchase_records },
        { category: "Production Runs", records: summary.production_runs },
        { category: "Invoices", records: summary.invoices },
        { category: "Payment Records", records: summary.payment_records },
      ]);
      return;
    }

    const selected = exports[activeTab];

    if (selected) exportCSV(selected[0], selected[1]);
  }

  return (
    <div className="space-y-7">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            Management / Audit & Reports
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            Audit & Compliance Center
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor transactions, trace inventory movements and review business records.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={exportCurrentTab}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Download size={16} />
            Export CSV
          </button>

          <button
            onClick={() => loadAuditData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-[#14213D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1c3157] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Records Tracked"
          value={totalEvents}
          subtitle="Across sales, inventory and financial records"
          icon={ShieldCheck}
          color="bg-teal-50 text-teal-700"
        />

        <StatCard
          title="Sales Audit Events"
          value={summary.sales_audit_events ?? "—"}
          subtitle="Order approval and dispatch activity"
          icon={ShoppingCart}
          color="bg-blue-50 text-blue-700"
        />

        <StatCard
          title="Inventory Movements"
          value={
            Number(summary.raw_material_movements || 0) +
            Number(summary.finished_goods_movements || 0)
          }
          subtitle="Raw materials and finished goods"
          icon={Package}
          color="bg-violet-50 text-violet-700"
        />

        <StatCard
          title="Financial Records"
          value={
            Number(summary.purchase_records || 0) +
            Number(summary.invoices || 0) +
            Number(summary.payment_records || 0)
          }
          subtitle="Purchases, invoices and payments"
          icon={Wallet}
          color="bg-amber-50 text-amber-700"
        />
      </div>

      {/* AUDIT STATUS */}
      <section className="rounded-2xl bg-[#14213D] p-6 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-white/10 p-3">
              <ShieldCheck size={25} className="text-teal-300" />
            </div>

            <div>
              <h2 className="text-lg font-bold">Audit Data Integrity Overview</h2>
              <p className="mt-1 text-sm text-slate-300">
                Business activity records retrieved from the PostgreSQL database.
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-400/15 px-4 py-2 text-xs font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            API Connected
          </span>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-5 border-t border-white/10 pt-6 md:grid-cols-4">
          {[
            ["Production Runs", summary.production_runs],
            ["GST Invoices", summary.invoices],
            ["Purchase Records", summary.purchase_records],
            ["Payment Records", summary.payment_records],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-2xl font-bold">{value ?? "—"}</p>
              <p className="mt-1 text-xs text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* NAVIGATION TABS */}
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setSearch("");
              }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                active
                  ? "bg-[#14213D] text-white shadow-sm"
                  : "text-slate-500 hover:bg-white hover:text-slate-900"
              }`}
            >
              <Icon size={16} />
              {tab.name}
            </button>
          );
        })}
      </div>

      {/* SEARCH AND EXPORT */}
      {activeTab !== "overview" && (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search audit records..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500"
            />
          </div>

          <span className="text-xs text-slate-400">
            Live database records
          </span>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === "overview" && (
        <TableWrapper
          title="Audit Category Breakdown"
          subtitle="Record count across each business process"
        >
          <div className="divide-y divide-slate-100">
            {[
              ["Sales Audit Events", summary.sales_audit_events, ShoppingCart],
              ["Raw Material Movements", summary.raw_material_movements, Package],
              ["Finished Goods Movements", summary.finished_goods_movements, Factory],
              ["Purchase Records", summary.purchase_records, ClipboardList],
              ["Production Runs", summary.production_runs, Factory],
              ["GST Invoices", summary.invoices, ReceiptText],
              ["Payment Records", summary.payment_records, Wallet],
            ].map(([label, value, Icon]) => (
              <div
                key={label}
                className="flex items-center justify-between px-5 py-4 transition hover:bg-slate-50"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                    <Icon size={17} />
                  </div>
                  <span className="text-sm font-medium text-slate-700">
                    {label}
                  </span>
                </div>

                <span className="rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-bold text-teal-700">
                  {loading ? "..." : value ?? 0}
                </span>
              </div>
            ))}
          </div>
        </TableWrapper>
      )}

      {/* SALES AUDIT LOGS */}
      {activeTab === "logs" && (
        <TableWrapper
          title="Business Activity Audit Trail"
          subtitle="Order approvals, dispatch events and recorded remarks"
        >
          <DataTable
            headers={["Audit ID", "Order Number", "Action", "Performed By / Attribution", "Timestamp", "Remarks"]}
            loading={loading}
            empty="No audit events found."
          >
            {filteredLogs.map((item) => (
              <tr key={item.audit_id} className="hover:bg-slate-50">
                <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                  #{item.audit_id}
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                  {item.order_number || `Order #${item.sales_order_id}`}
                </td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700">
                    {item.action}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-col items-start gap-1.5">
                    <span className="text-sm font-medium text-slate-700">
                      {item.performed_by_name || "Attribution unavailable"}
                    </span>
                    {item.attribution_status === "UNATTRIBUTED" ? (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                        Unattributed
                      </span>
                    ) : (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        User attributed
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-4 text-sm text-slate-500">
                  {dateTime(item.timestamp)}
                </td>
                <td className="max-w-sm px-5 py-4 text-sm text-slate-500">
                  {item.remarks}
                </td>
              </tr>
            ))}
          </DataTable>
        </TableWrapper>
      )}

      {/* RAW MATERIAL AUDIT */}
      {activeTab === "raw" && (
        <TableWrapper
          title="Raw Material Movement Ledger"
          subtitle="Opening stock, purchases and production issues"
        >
          <DataTable
            headers={["Ledger ID", "Material ID", "Transaction", "Reference", "Quantity In", "Quantity Out", "Unit Cost", "Timestamp"]}
            loading={loading}
            empty="No raw material movements found."
          >
            {filteredRaw.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                  #{item.id}
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  #{item.material_id}
                </td>
                <td className="px-5 py-4 text-xs font-bold text-slate-700">
                  {item.transaction_type}
                </td>
                <td className="px-5 py-4 text-sm font-medium text-slate-700">
                  {item.reference_number}
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-emerald-700">
                  {item.quantity_in}
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-rose-600">
                  {item.quantity_out}
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  {money(item.unit_cost)}
                </td>
                <td className="px-5 py-4 text-xs text-slate-500">
                  {dateTime(item.created_at)}
                </td>
              </tr>
            ))}
          </DataTable>
        </TableWrapper>
      )}

      {/* FINISHED GOODS AUDIT */}
      {activeTab === "finished" && (
        <TableWrapper
          title="Finished Goods Movement Ledger"
          subtitle="Production output, opening stock and sales dispatches"
        >
          <DataTable
            headers={["Ledger ID", "Product ID", "Transaction", "Reference", "Quantity In", "Quantity Out", "Production Run", "Timestamp"]}
            loading={loading}
            empty="No finished goods movements found."
          >
            {filteredFinished.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                  #{item.id}
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  #{item.product_id}
                </td>
                <td className="px-5 py-4 text-xs font-bold text-slate-700">
                  {item.transaction_type}
                </td>
                <td className="px-5 py-4 text-sm font-medium text-slate-700">
                  {item.reference_number}
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-emerald-700">
                  {item.quantity_in}
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-rose-600">
                  {item.quantity_out}
                </td>
                <td className="px-5 py-4 text-sm text-slate-500">
                  {item.production_run_id ?? "—"}
                </td>
                <td className="px-5 py-4 text-xs text-slate-500">
                  {dateTime(item.created_at)}
                </td>
              </tr>
            ))}
          </DataTable>
        </TableWrapper>
      )}

      {/* PURCHASE AUDIT */}
      {activeTab === "purchases" && (
        <TableWrapper
          title="Purchase Audit Register"
          subtitle="Supplier purchase records and transaction values"
        >
          <DataTable
            headers={["Purchase ID", "Supplier ID", "Supplier Invoice", "Purchase Date", "Total Amount", "Status", "Created At"]}
            loading={loading}
            empty="No purchase records found."
          >
            {filteredPurchases.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                  #{item.id}
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  #{item.supplier_id}
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                  {item.supplier_invoice_number}
                </td>
                <td className="px-5 py-4 text-sm text-slate-500">
                  {dateOnly(item.purchase_date)}
                </td>
                <td className="px-5 py-4 text-sm font-bold text-slate-800">
                  {money(item.total_amount)}
                </td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                    {item.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-xs text-slate-500">
                  {dateTime(item.created_at)}
                </td>
              </tr>
            ))}
          </DataTable>
        </TableWrapper>
      )}

      {/* PRODUCTION AUDIT */}
      {activeTab === "production" && (
        <TableWrapper
          title="Production Audit Register"
          subtitle="Production batches and planned-versus-actual output"
        >
          <DataTable
            headers={["Batch Number", "BOM ID", "Production Date", "Planned Output", "Actual Output", "Variance", "Status"]}
            loading={loading}
            empty="No production records found."
          >
            {filteredProduction.map((item) => {
              const variance =
                Number(item.actual_good_output) -
                Number(item.planned_output);

              return (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                    {item.batch_number}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    #{item.bom_id}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-500">
                    {dateOnly(item.production_date)}
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {item.planned_output}
                  </td>
                  <td className="px-5 py-4 text-sm font-bold text-slate-800">
                    {item.actual_good_output}
                  </td>
                  <td className={`px-5 py-4 text-sm font-bold ${variance < 0 ? "text-rose-600" : "text-emerald-700"}`}>
                    {variance > 0 ? "+" : ""}{variance.toFixed(3)}
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                      {item.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </DataTable>
        </TableWrapper>
      )}

      {/* PAYMENT AUDIT */}
      {activeTab === "payments" && (
        <TableWrapper
          title="Payment Audit Register"
          subtitle="Recorded customer collections and invoice references"
        >
          <DataTable
            headers={["Payment ID", "Payment Reference", "Invoice", "Payment Date", "Payment Mode", "Amount"]}
            loading={loading}
            empty="No payment audit records found."
          >
            {filteredPayments.map((item) => (
              <tr key={item.payment_id} className="hover:bg-slate-50">
                <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                  #{item.payment_id}
                </td>
                <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                  {item.payment_reference}
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  {item.invoice_number}
                </td>
                <td className="px-5 py-4 text-sm text-slate-500">
                  {dateOnly(item.payment_date)}
                </td>
                <td className="px-5 py-4 text-xs font-semibold text-slate-600">
                  {item.payment_mode?.replaceAll("_", " ")}
                </td>
                <td className="px-5 py-4 text-sm font-bold text-emerald-700">
                  {money(item.amount)}
                </td>
              </tr>
            ))}
          </DataTable>
        </TableWrapper>
      )}

      {/* FOOTER */}
      <div className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-500 sm:flex-row">
        <span className="flex items-center gap-2">
          <ShieldCheck size={15} className="text-teal-600" />
          Order to Audit · Business Traceability System
        </span>

        <span>
          Audit records are retrieved directly from the backend.
        </span>
      </div>
    </div>
  );
}