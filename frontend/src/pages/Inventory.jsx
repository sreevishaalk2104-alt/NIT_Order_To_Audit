import { useEffect, useMemo, useState } from "react";

import {
  Boxes,
  Package,
  RefreshCw,
  Search,
  Plus,
  X,
  Layers3,
  Activity,
  Warehouse,
  AlertCircle,
  CheckCircle2,
  Clock3,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const tabs = [
  "Raw Materials",
  "Finished Goods",
  "Raw Material Ledger",
  "Finished Goods Ledger",
];

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 3,
  });

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const colors = {
    teal: "bg-teal-50 text-teal-600",
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors[color]}`}
        >
          <Icon size={22} />
        </div>
      </div>

      <h2 className="mt-5 text-3xl font-extrabold text-[#14213D]">
        {value}
      </h2>

      <p className="mt-2 text-xs text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Package size={26} />
      </div>

      <h3 className="mt-4 font-semibold text-slate-700">
        No records found
      </h3>

      <p className="mt-2 text-sm text-slate-400">
        {message}
      </p>
    </div>
  );
}

export default function Inventory() {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState("Raw Materials");

  const [rawStock, setRawStock] = useState([]);
  const [finishedStock, setFinishedStock] = useState([]);
  const [rawLedger, setRawLedger] = useState([]);
  const [finishedLedger, setFinishedLedger] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [transactionFilter, setTransactionFilter] = useState("ALL");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    material_name: "",
    sku: "",
    unit: "",
  });

  // LOAD INVENTORY DATA

  async function loadInventory(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [
        rawResponse,
        finishedResponse,
        rawLedgerResponse,
        finishedLedgerResponse,
      ] = await Promise.all([
        api.get("/inventory/stock"),
        api.get("/inventory/finished-goods"),
        api.get("/inventory/ledger"),
        api.get("/inventory/finished-goods/ledger"),
      ]);

      setRawStock(
        rawResponse.data.stock || []
      );

      setFinishedStock(
        finishedResponse.data.finished_goods || []
      );

      setRawLedger(
        Array.isArray(rawLedgerResponse.data)
          ? rawLedgerResponse.data
          : rawLedgerResponse.data.ledger || []
      );

      setFinishedLedger(
        Array.isArray(finishedLedgerResponse.data)
          ? finishedLedgerResponse.data
          : finishedLedgerResponse.data.ledger || []
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load inventory information. Please check the backend connection."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadInventory();
  }, []);

  // ACTIVE TAB DATA

  const activeRecords = useMemo(() => {
    let records = [];

    if (activeTab === "Raw Materials") {
      records = rawStock;
    }

    if (activeTab === "Finished Goods") {
      records = finishedStock;
    }

    if (activeTab === "Raw Material Ledger") {
      records = rawLedger;
    }

    if (activeTab === "Finished Goods Ledger") {
      records = finishedLedger;
    }

    return records.filter((item) => {
      const searchable = [
        item.material_name,
        item.product_name,
        item.sku,
        item.reference_number,
        item.transaction_type,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchable.includes(
        search.toLowerCase()
      );

      const matchesTransaction =
        transactionFilter === "ALL" ||
        item.transaction_type === transactionFilter;

      return matchesSearch && matchesTransaction;
    });
  }, [
    activeTab,
    rawStock,
    finishedStock,
    rawLedger,
    finishedLedger,
    search,
    transactionFilter,
  ]);

  // SUMMARY CALCULATIONS

  const totalRawTypes = rawStock.length;

  const totalFinishedProducts = finishedStock.length;

  const rawUnits = rawStock.reduce(
    (total, item) =>
      total + Number(item.closing_stock || 0),
    0
  );

  const totalFinishedUnits = finishedStock.reduce(
    (total, item) =>
      total + Number(item.closing_stock || 0),
    0
  );

  const isLedger =
    activeTab === "Raw Material Ledger" ||
    activeTab === "Finished Goods Ledger";

  const isRawStock = activeTab === "Raw Materials";

  const isFinishedStock = activeTab === "Finished Goods";

  // CREATE MATERIAL

  async function handleCreateMaterial(event) {
    event.preventDefault();

    if (
      !form.material_name.trim() ||
      !form.sku.trim() ||
      !form.unit.trim()
    ) {
      setError("Please complete all material fields.");
      return;
    }

    setCreating(true);
    setError("");
    setSuccessMessage("");

    try {
      await api.post("/inventory/materials", null, {
        params: {
          material_name: form.material_name.trim(),
          sku: form.sku.trim(),
          unit: form.unit.trim(),
        },
      });

      setSuccessMessage(
        "Raw material created successfully."
      );

      setForm({
        material_name: "",
        sku: "",
        unit: "",
      });

      setShowCreateForm(false);

      await loadInventory();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to create raw material."
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <p className="text-sm text-slate-500">
            Workspace / Operations / Inventory
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-[#14213D]">
            Inventory Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor raw materials, finished goods and every stock movement.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            onClick={() => loadInventory(true)}
            disabled={loading || refreshing}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                refreshing ? "animate-spin" : ""
              }
            />

            Refresh
          </button>

          {user?.role?.toUpperCase() === "ADMIN" && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-2 rounded-xl bg-[#14213D] px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#1e3157]"
            >
              <Plus size={18} />
              Add Material
            </button>
          )}
        </div>
      </div>

      {/* ALERT MESSAGES */}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} />
          {successMessage}
        </div>
      )}

      {/* INVENTORY STATISTICS */}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Raw Material Types"
          value={loading ? "—" : totalRawTypes}
          subtitle="Active raw material categories"
          icon={Boxes}
          color="teal"
        />

        <StatCard
          title="Finished Products"
          value={loading ? "—" : totalFinishedProducts}
          subtitle="Active finished goods products"
          icon={Package}
          color="blue"
        />

        <StatCard
          title="Raw Material Balance"
          value={loading ? "—" : formatNumber(rawUnits)}
          subtitle="Combined quantities across units"
          icon={Warehouse}
          color="violet"
        />

        <StatCard
          title="Finished Goods Balance"
          value={
            loading
              ? "—"
              : formatNumber(totalFinishedUnits)
          }
          subtitle="Combined finished goods quantities"
          icon={Layers3}
          color="orange"
        />
      </div>

      {/* INVENTORY REGISTER */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5">

          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

            <div>
              <h2 className="text-xl font-bold text-[#14213D]">
                Inventory Register
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Live inventory records from the stock ledger.
              </p>
            </div>

            <div className="relative w-full xl:max-w-sm">

              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search material, SKU or reference..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white"
              />
            </div>
          </div>

          {/* TABS */}

          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">

            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  setSearch("");
                  setTransactionFilter("ALL");
                }}
                className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  activeTab === tab
                    ? "bg-[#14213D] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab}
              </button>
            ))}

          </div>
        </div>

        {/* LEDGER FILTER */}

        {isLedger && (
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">

            <Activity
              size={17}
              className="text-slate-400"
            />

            <span className="text-sm font-medium text-slate-500">
              Transaction Type:
            </span>

            <select
              value={transactionFilter}
              onChange={(e) =>
                setTransactionFilter(e.target.value)
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="ALL">
                All Transactions
              </option>

              <option value="OPENING_STOCK">
                Opening Stock
              </option>

              <option value="PURCHASE_IN">
                Purchase
              </option>

              <option value="PRODUCTION_ISSUE">
                Production Issue
              </option>

              <option value="PRODUCTION_OUTPUT">
                Production Output
              </option>

              <option value="SALES_DISPATCH">
                Sales Dispatch
              </option>
            </select>
          </div>
        )}

        {/* INVENTORY TABLE */}

        <div className="overflow-x-auto">

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-500">

              <RefreshCw
                size={19}
                className="animate-spin text-teal-600"
              />

              Loading inventory records...
            </div>
          ) : activeRecords.length === 0 ? (
            <EmptyState message="Try changing your search or selected filters." />
          ) : (
            <table className="w-full min-w-[850px] text-left">

              <thead className="bg-slate-50">

                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-400">

                  {(isRawStock || isFinishedStock) && (
                    <>
                      <th className="px-6 py-4">
                        {isRawStock ? "Material" : "Product"}
                      </th>

                      <th className="px-6 py-4">
                        SKU
                      </th>

                      <th className="px-6 py-4">
                        Unit
                      </th>

                      <th className="px-6 py-4">
                        Stock In
                      </th>

                      <th className="px-6 py-4">
                        Stock Out
                      </th>

                      <th className="px-6 py-4">
                        Closing Stock
                      </th>
                    </>
                  )}

                  {isLedger && (
                    <>
                      <th className="px-6 py-4">
                        Item
                      </th>

                      <th className="px-6 py-4">
                        Transaction
                      </th>

                      <th className="px-6 py-4">
                        Reference
                      </th>

                      <th className="px-6 py-4">
                        Stock In
                      </th>

                      <th className="px-6 py-4">
                        Stock Out
                      </th>

                      {activeTab === "Raw Material Ledger" && (
                        <th className="px-6 py-4">
                          Unit Cost
                        </th>
                      )}

                      <th className="px-6 py-4">
                        Date
                      </th>
                    </>
                  )}

                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {activeRecords.map((item, index) => (

                  <tr
                    key={
                      item.id ??
                      item.ledger_id ??
                      `${item.material_id || item.product_id}-${item.reference_number}-${index}`
                    }
                    className="transition hover:bg-slate-50"
                  >

                    {/* RAW MATERIAL STOCK */}

                    {isRawStock && (
                      <>
                        <td className="px-6 py-5">
                          <p className="font-semibold text-slate-800">
                            {item.material_name}
                          </p>
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-500">
                          {item.sku}
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-500">
                          {item.unit}
                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-emerald-600">
                          +{formatNumber(item.quantity_in)}
                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-red-500">
                          -{formatNumber(item.quantity_out)}
                        </td>

                        <td className="px-6 py-5">
                          <span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-bold text-teal-700">
                            {formatNumber(item.closing_stock)}{" "}
                            {item.unit}
                          </span>
                        </td>
                      </>
                    )}

                    {/* FINISHED GOODS STOCK */}

                    {isFinishedStock && (
                      <>
                        <td className="px-6 py-5 font-semibold text-slate-800">
                          {item.product_name}
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-500">
                          {item.sku}
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-500">
                          {item.unit}
                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-emerald-600">
                          +{formatNumber(item.quantity_in)}
                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-red-500">
                          -{formatNumber(item.quantity_out)}
                        </td>

                        <td className="px-6 py-5">
                          <span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-bold text-teal-700">
                            {formatNumber(item.closing_stock)}{" "}
                            {item.unit}
                          </span>
                        </td>
                      </>
                    )}

                    {/* LEDGER */}

                    {isLedger && (
                      <>
                        <td className="px-6 py-5">

                          <p className="font-semibold text-slate-800">
                            {item.material_name || item.product_name}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {item.sku}
                          </p>

                        </td>

                        <td className="px-6 py-5">

                          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                            {item.transaction_type}
                          </span>

                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-slate-600">
                          {item.reference_number}
                        </td>

                        <td className="px-6 py-5 text-sm font-semibold text-emerald-600">
                          {Number(item.quantity_in) > 0
                            ? `+${formatNumber(item.quantity_in)}`
                            : "—"}
                        </td>

                        <td className="px-6 py-5 text-sm font-semibold text-red-500">
                          {Number(item.quantity_out) > 0
                            ? `-${formatNumber(item.quantity_out)}`
                            : "—"}
                        </td>

                        {activeTab === "Raw Material Ledger" && (
                          <td className="px-6 py-5 text-sm text-slate-600">
                            {formatCurrency(item.unit_cost)}
                          </td>
                        )}

                        <td className="px-6 py-5 text-sm text-slate-500">
                          {formatDate(item.created_at)}
                        </td>
                      </>
                    )}

                  </tr>
                ))}

              </tbody>
            </table>
          )}

        </div>

        {!loading && activeRecords.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">

            <p className="text-xs text-slate-400">
              Showing {activeRecords.length} records
            </p>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Clock3 size={14} />
              Live database records
            </div>

          </div>
        )}

      </div>

      {/* ADD MATERIAL MODAL */}

      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-100 p-6">

              <div>
                <h2 className="text-xl font-bold text-[#14213D]">
                  Add Raw Material
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Create a new material master record.
                </p>
              </div>

              <button
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={21} />
              </button>

            </div>

            <form
              onSubmit={handleCreateMaterial}
              className="space-y-5 p-6"
            >

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-600">
                  Material Name
                </label>

                <input
                  required
                  value={form.material_name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      material_name: e.target.value,
                    })
                  }
                  placeholder="Example: Rice Flour"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-600">
                  SKU
                </label>

                <input
                  required
                  value={form.sku}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      sku: e.target.value,
                    })
                  }
                  placeholder="Example: RM-RICE-FLOUR"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-600">
                  Unit of Measurement
                </label>

                <select
                  required
                  value={form.unit}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      unit: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
                >
                  <option value="">Select unit</option>
                  <option value="kg">Kilogram (kg)</option>
                  <option value="L">Litre (L)</option>
                  <option value="pieces">Pieces</option>
                  <option value="packets">Packets</option>
                  <option value="units">Units</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">

                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[#14213D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1e3157] disabled:opacity-50"
                >
                  {creating
                    ? "Creating..."
                    : "Create Material"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}