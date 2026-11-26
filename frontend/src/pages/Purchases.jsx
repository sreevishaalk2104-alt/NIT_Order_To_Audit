import { useEffect, useMemo, useState } from "react";
import {
  Boxes,
  Truck,
  ReceiptText,
  IndianRupee,
  Plus,
  Search,
  RefreshCw,
  X,
  CheckCircle2,
  AlertCircle,
  Package,
  Clock3,
  ArrowUpRight,
  FilePlus2,
  Building2,
  CalendarDays,
  Send,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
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
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors[color]}`}
        >
          <Icon size={22} />
        </div>
      </div>

      <h2 className="mt-5 text-3xl font-extrabold text-[#14213D]">
        {value}
      </h2>

      <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    POSTED: "bg-emerald-50 text-emerald-700",
    DRAFT: "bg-amber-50 text-amber-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1.5 text-xs font-bold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "UNKNOWN"}
    </span>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <ReceiptText size={26} />
      </div>

      <h3 className="mt-4 font-semibold text-slate-700">
        No records found
      </h3>

      <p className="mt-2 text-sm text-slate-400">{message}</p>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-600">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-teal-500";

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

export default function Purchases() {
  const { user } = useAuth();

  const canManage =
    ["ADMIN", "ACCOUNTANT"].includes(user?.role?.toUpperCase());

  const [activeTab, setActiveTab] = useState("Purchase Register");

  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [materials, setMaterials] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [search, setSearch] = useState("");

  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [postingId, setPostingId] = useState(null);

  const [supplierForm, setSupplierForm] = useState({
    supplier_name: "",
    gst_number: "",
    state: "",
    phone: "",
    address: "",
  });

  const [purchaseForm, setPurchaseForm] = useState({
    supplier_id: "",
    supplier_invoice_number: "",
    purchase_date: getLocalDate(),
    items: [
      {
        material_id: "",
        quantity: "",
        unit_cost: "",
      },
    ],
  });

  async function loadPurchases(showLoader = true) {
    if (showLoader) setLoading(true);
    else setRefreshing(true);

    setError("");

    try {
      const [purchaseResponse, supplierResponse, materialResponse] =
        await Promise.all([
          api.get("/purchases/"),
          api.get("/purchases/suppliers"),
          api.get("/inventory/stock"),
        ]);

      setPurchases(purchaseResponse.data || []);
      setSuppliers(supplierResponse.data || []);
      setMaterials(materialResponse.data?.stock || []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load purchase information. Please check the backend connection."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadPurchases();
  }, []);

  const supplierMap = useMemo(() => {
    return Object.fromEntries(
      suppliers.map((supplier) => [
        supplier.id,
        supplier.supplier_name,
      ])
    );
  }, [suppliers]);

  const filteredPurchases = useMemo(() => {
    const query = search.toLowerCase();

    return purchases.filter((purchase) => {
      const supplierName =
        supplierMap[purchase.supplier_id] || "";

      return [
        purchase.invoice_number,
        supplierName,
        purchase.status,
        String(purchase.id),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [purchases, supplierMap, search]);

  const postedPurchases = purchases.filter(
    (purchase) => purchase.status === "POSTED"
  );

  const draftPurchases = purchases.filter(
    (purchase) => purchase.status === "DRAFT"
  );

  const totalPurchaseValue = purchases.reduce(
    (total, purchase) => total + Number(purchase.total_amount || 0),
    0
  );

  function updatePurchaseField(field, value) {
    setPurchaseForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updatePurchaseItem(index, field, value) {
    setPurchaseForm((previous) => ({
      ...previous,
      items: previous.items.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  }

  function addPurchaseItem() {
    setPurchaseForm((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        {
          material_id: "",
          quantity: "",
          unit_cost: "",
        },
      ],
    }));
  }

  function removePurchaseItem(index) {
    setPurchaseForm((previous) => ({
      ...previous,
      items: previous.items.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  }

  const estimatedTotal = purchaseForm.items.reduce(
    (total, item) =>
      total +
      Number(item.quantity || 0) *
        Number(item.unit_cost || 0),
    0
  );

  async function handleCreateSupplier(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const payload = {
        supplier_name: supplierForm.supplier_name.trim(),
        gst_number: supplierForm.gst_number.trim() || null,
        state: supplierForm.state.trim() || null,
        phone: supplierForm.phone.trim() || null,
        address: supplierForm.address.trim() || null,
      };

      await api.post("/purchases/suppliers", payload);

      setSuccessMessage("Supplier created successfully.");

      setSupplierForm({
        supplier_name: "",
        gst_number: "",
        state: "",
        phone: "",
        address: "",
      });

      setShowSupplierForm(false);

      await loadPurchases(false);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to create supplier."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCreatePurchase(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      if (!purchaseForm.supplier_id) {
        throw new Error("Please select a supplier.");
      }

      if (!purchaseForm.supplier_invoice_number.trim()) {
        throw new Error("Please enter the supplier invoice number.");
      }

      const invalidItem = purchaseForm.items.some(
        (item) =>
          !item.material_id ||
          !item.quantity ||
          !item.unit_cost ||
          Number(item.quantity) <= 0 ||
          Number(item.unit_cost) < 0
      );

      if (invalidItem) {
        throw new Error(
          "Please enter a material, valid quantity and unit cost for every item."
        );
      }

      const payload = {
        supplier_id: Number(purchaseForm.supplier_id),
        supplier_invoice_number:
          purchaseForm.supplier_invoice_number.trim(),
        purchase_date: purchaseForm.purchase_date,
        items: purchaseForm.items.map((item) => ({
          material_id: Number(item.material_id),
          quantity: item.quantity,
          unit_cost: item.unit_cost,
        })),
      };

      const response = await api.post("/purchases/", payload);

      setSuccessMessage(
        `Purchase ${response.data.invoice_number || ""} created as a draft.`
      );

      setPurchaseForm({
        supplier_id: "",
        supplier_invoice_number: "",
        purchase_date: getLocalDate(),
        items: [
          {
            material_id: "",
            quantity: "",
            unit_cost: "",
          },
        ],
      });

      setShowPurchaseForm(false);

      await loadPurchases(false);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to create purchase."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePostPurchase(purchase) {
    const confirmed = window.confirm(
      `Post purchase ${purchase.invoice_number}?\n\nThis will add the purchased quantities to the stock ledger. This action should only be performed after verifying the supplier invoice and received materials.`
    );

    if (!confirmed) return;

    setPostingId(purchase.id);
    setError("");
    setSuccessMessage("");

    try {
      await api.post(`/purchases/${purchase.id}/post`);

      setSuccessMessage(
        `Purchase ${purchase.invoice_number} posted successfully. Inventory stock has been updated.`
      );

      await loadPurchases(false);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to post this purchase."
      );
    } finally {
      setPostingId(null);
    }
  }

  return (
    <div className="space-y-7">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <p className="text-sm text-slate-500">
            Workspace / Operations / Purchases
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-[#14213D]">
            Purchase Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage suppliers, record material purchases and update inventory through verified transactions.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => loadPurchases(false)}
            disabled={loading || refreshing}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                loading || refreshing ? "animate-spin" : ""
              }
            />
            Refresh
          </button>

          {canManage && (
            <>
              <button
                onClick={() => setShowSupplierForm(true)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#14213D] shadow-sm hover:bg-slate-50"
              >
                <Building2 size={17} />
                Add Supplier
              </button>

              <button
                onClick={() => setShowPurchaseForm(true)}
                className="flex items-center gap-2 rounded-xl bg-[#14213D] px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#1e3157]"
              >
                <Plus size={18} />
                New Purchase
              </button>
            </>
          )}
        </div>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="ml-auto"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} />
          <span>{successMessage}</span>
          <button
            onClick={() => setSuccessMessage("")}
            className="ml-auto"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Purchases"
          value={loading ? "—" : purchases.length}
          subtitle="All recorded purchase transactions"
          icon={ReceiptText}
          color="teal"
        />

        <StatCard
          title="Posted Purchases"
          value={loading ? "—" : postedPurchases.length}
          subtitle="Transactions reflected in inventory"
          icon={CheckCircle2}
          color="blue"
        />

        <StatCard
          title="Draft Purchases"
          value={loading ? "—" : draftPurchases.length}
          subtitle="Awaiting verification and posting"
          icon={Clock3}
          color="orange"
        />

        <StatCard
          title="Purchase Value"
          value={
            loading ? "—" : formatCurrency(totalPurchaseValue)
          }
          subtitle="Total recorded purchase value"
          icon={IndianRupee}
          color="violet"
        />
      </div>

      {/* PURCHASE REGISTER */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#14213D]">
                Purchase Register
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Track supplier invoices and purchase posting status.
              </p>
            </div>

            <div className="relative w-full xl:max-w-sm">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search invoice or supplier..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-5 flex gap-2">
            {["Purchase Register", "Suppliers"].map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  setSearch("");
                }}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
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

        {/* PURCHASE TABLE */}

        {activeTab === "Purchase Register" && (
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-500">
                <RefreshCw
                  size={19}
                  className="animate-spin text-teal-600"
                />
                Loading purchase records...
              </div>
            ) : filteredPurchases.length === 0 ? (
              <EmptyState message="No purchases match your search." />
            ) : (
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-4">Supplier Invoice</th>
                    <th className="px-6 py-4">Supplier</th>
                    <th className="px-6 py-4">Purchase Date</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Status</th>
                    {canManage && (
                      <th className="px-6 py-4">Action</th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPurchases.map((purchase) => (
                    <tr
                      key={purchase.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <ReceiptText size={19} />
                          </div>

                          <div>
                            <p className="font-semibold text-slate-800">
                              {purchase.invoice_number}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Purchase #{purchase.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <p className="font-semibold text-slate-700">
                          {supplierMap[purchase.supplier_id] ||
                            `Supplier #${purchase.supplier_id}`}
                        </p>
                      </td>

                      <td className="px-6 py-5 text-sm text-slate-500">
                        {formatDate(purchase.purchase_date)}
                      </td>

                      <td className="px-6 py-5 font-bold text-[#14213D]">
                        {formatCurrency(purchase.total_amount)}
                      </td>

                      <td className="px-6 py-5">
                        <StatusBadge status={purchase.status} />
                      </td>

                      {canManage && (
                        <td className="px-6 py-5">
                          {purchase.status === "DRAFT" ? (
                            <button
                              onClick={() =>
                                handlePostPurchase(purchase)
                              }
                              disabled={postingId === purchase.id}
                              className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-700 disabled:opacity-50"
                            >
                              {postingId === purchase.id ? (
                                <RefreshCw
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Send size={14} />
                              )}

                              {postingId === purchase.id
                                ? "Posting..."
                                : "Post Purchase"}
                            </button>
                          ) : (
                            <span className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
                              <CheckCircle2 size={15} />
                              Stock Updated
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {!loading && filteredPurchases.length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
                <p className="text-xs text-slate-400">
                  Showing {filteredPurchases.length} purchase records
                </p>

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Clock3 size={14} />
                  Live database records
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUPPLIER TABLE */}

        {activeTab === "Suppliers" && (
          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-20 text-center text-sm text-slate-500">
                Loading suppliers...
              </div>
            ) : suppliers.length === 0 ? (
              <EmptyState message="No active suppliers are registered yet." />
            ) : (
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-4">Supplier</th>
                    <th className="px-6 py-4">State</th>
                    <th className="px-6 py-4">GST Number</th>
                    <th className="px-6 py-4">Supplier ID</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {suppliers.map((supplier) => (
                    <tr
                      key={supplier.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                            <Building2 size={19} />
                          </div>

                          <span className="font-semibold text-slate-800">
                            {supplier.supplier_name}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-5 text-sm text-slate-500">
                        {supplier.state || "—"}
                      </td>

                      <td className="px-6 py-5 text-sm text-slate-500">
                        {supplier.gst_number || "Not provided"}
                      </td>

                      <td className="px-6 py-5 text-sm font-medium text-slate-500">
                        #{supplier.id}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* PURCHASE WORKFLOW INFORMATION */}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FilePlus2 size={21} />
          </div>

          <h3 className="mt-4 font-bold text-[#14213D]">
            01. Record Purchase
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Select a supplier, enter the supplier invoice and record the received raw materials.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Clock3 size={21} />
          </div>

          <h3 className="mt-4 font-bold text-[#14213D]">
            02. Verify Draft
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Review the supplier invoice, quantities and purchase costs before posting.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Package size={21} />
          </div>

          <h3 className="mt-4 font-bold text-[#14213D]">
            03. Update Inventory
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Posting creates stock ledger entries and updates available raw material quantities.
          </p>
        </div>
      </div>

      {/* CREATE SUPPLIER MODAL */}

      {showSupplierForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-xl font-bold text-[#14213D]">
                  Add New Supplier
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Register a supplier in the business master.
                </p>
              </div>

              <button
                onClick={() => setShowSupplierForm(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleCreateSupplier}
              className="space-y-5 p-6"
            >
              <FormField label="Supplier Name">
                <input
                  required
                  value={supplierForm.supplier_name}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      supplier_name: event.target.value,
                    })
                  }
                  placeholder="Enter supplier name"
                  className={inputClass}
                />
              </FormField>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormField label="GST Number">
                  <input
                    value={supplierForm.gst_number}
                    onChange={(event) =>
                      setSupplierForm({
                        ...supplierForm,
                        gst_number: event.target.value,
                      })
                    }
                    placeholder="GSTIN (optional)"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="State">
                  <input
                    value={supplierForm.state}
                    onChange={(event) =>
                      setSupplierForm({
                        ...supplierForm,
                        state: event.target.value,
                      })
                    }
                    placeholder="Tamil Nadu"
                    className={inputClass}
                  />
                </FormField>
              </div>

              <FormField label="Phone Number">
                <input
                  value={supplierForm.phone}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      phone: event.target.value,
                    })
                  }
                  placeholder="Contact number"
                  className={inputClass}
                />
              </FormField>

              <FormField label="Address">
                <textarea
                  rows={3}
                  value={supplierForm.address}
                  onChange={(event) =>
                    setSupplierForm({
                      ...supplierForm,
                      address: event.target.value,
                    })
                  }
                  placeholder="Supplier address"
                  className={inputClass}
                />
              </FormField>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowSupplierForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#14213D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1e3157] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Create Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE PURCHASE MODAL */}

      {showPurchaseForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-xl font-bold text-[#14213D]">
                  Create Purchase
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Record a supplier invoice and its material items.
                </p>
              </div>

              <button
                onClick={() => setShowPurchaseForm(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleCreatePurchase}
              className="space-y-6 p-6"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormField label="Supplier">
                  <select
                    required
                    value={purchaseForm.supplier_id}
                    onChange={(event) =>
                      updatePurchaseField(
                        "supplier_id",
                        event.target.value
                      )
                    }
                    className={inputClass}
                  >
                    <option value="">Select supplier</option>

                    {suppliers.map((supplier) => (
                      <option
                        key={supplier.id}
                        value={supplier.id}
                      >
                        {supplier.supplier_name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Purchase Date">
                  <input
                    required
                    type="date"
                    value={purchaseForm.purchase_date}
                    onChange={(event) =>
                      updatePurchaseField(
                        "purchase_date",
                        event.target.value
                      )
                    }
                    className={inputClass}
                  />
                </FormField>
              </div>

              <FormField label="Supplier Invoice Number">
                <input
                  required
                  value={purchaseForm.supplier_invoice_number}
                  onChange={(event) =>
                    updatePurchaseField(
                      "supplier_invoice_number",
                      event.target.value
                    )
                  }
                  placeholder="Example: SUP-INV-002"
                  className={inputClass}
                />
              </FormField>

              <div className="border-t border-slate-100 pt-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-[#14213D]">
                      Purchased Materials
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Select materials and enter received quantities.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addPurchaseItem}
                    className="flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100"
                  >
                    <Plus size={15} />
                    Add Item
                  </button>
                </div>

                {materials.length === 0 && (
                  <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                    No raw materials are available. Create a material in Inventory before recording a purchase.
                  </div>
                )}

                <div className="space-y-4">
                  {purchaseForm.items.map((item, index) => {
                    const selectedMaterial = materials.find(
                      (material) =>
                        String(material.material_id) ===
                        String(item.material_id)
                    );

                    return (
                      <div
                        key={index}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Item {index + 1}
                          </span>

                          {purchaseForm.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removePurchaseItem(index)}
                              className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                            >
                              <X size={17} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <div className="md:col-span-3">
                            <FormField label="Raw Material">
                              <select
                                required
                                value={item.material_id}
                                onChange={(event) =>
                                  updatePurchaseItem(
                                    index,
                                    "material_id",
                                    event.target.value
                                  )
                                }
                                className={inputClass}
                              >
                                <option value="">
                                  Select material
                                </option>

                                {materials.map((material) => (
                                  <option
                                    key={material.material_id}
                                    value={material.material_id}
                                  >
                                    {material.material_name} (
                                    {material.sku})
                                  </option>
                                ))}
                              </select>
                            </FormField>
                          </div>

                          <FormField
                            label={`Quantity${
                              selectedMaterial?.unit
                                ? ` (${selectedMaterial.unit})`
                                : ""
                            }`}
                          >
                            <input
                              required
                              type="number"
                              min="0.001"
                              step="0.001"
                              value={item.quantity}
                              onChange={(event) =>
                                updatePurchaseItem(
                                  index,
                                  "quantity",
                                  event.target.value
                                )
                              }
                              placeholder="0.000"
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="Unit Cost (₹)">
                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unit_cost}
                              onChange={(event) =>
                                updatePurchaseItem(
                                  index,
                                  "unit_cost",
                                  event.target.value
                                )
                              }
                              placeholder="0.00"
                              className={inputClass}
                            />
                          </FormField>

                          <FormField label="Line Total">
                            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-[#14213D]">
                              {formatCurrency(
                                Number(item.quantity || 0) *
                                  Number(item.unit_cost || 0)
                              )}
                            </div>
                          </FormField>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-xl bg-[#14213D] p-5 text-white sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-medium text-slate-300">
                    Estimated Purchase Total
                  </p>

                  <p className="mt-1 text-2xl font-extrabold">
                    {formatCurrency(estimatedTotal)}
                  </p>
                </div>

                <div className="text-xs text-slate-300">
                  This purchase will initially be saved as a DRAFT.
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowPurchaseForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || materials.length === 0}
                  className="flex items-center gap-2 rounded-xl bg-[#14213D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1e3157] disabled:opacity-50"
                >
                  <Plus size={17} />
                  {saving ? "Creating..." : "Create Draft Purchase"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}