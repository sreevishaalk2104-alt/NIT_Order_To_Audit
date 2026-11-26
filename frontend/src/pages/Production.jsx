import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Factory,
  Layers3,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
  X,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const today = new Date().toISOString().split("T")[0];

export default function Production() {
  const { user } = useAuth();

  const [boms, setBoms] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("Overview");
  const [showModal, setShowModal] = useState(false);
  const [selectedBomId, setSelectedBomId] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [productionDate, setProductionDate] = useState(today);
  const [actualOutput, setActualOutput] = useState("");
  const [actualMaterials, setActualMaterials] = useState({});

  const canCreate = ["ADMIN", "PRODUCTION"].includes(
    user?.role?.toUpperCase()
  );

  const selectedBom = useMemo(
    () => boms.find((bom) => String(bom.bom_id) === String(selectedBomId)),
    [boms, selectedBomId]
  );

  const loadProductionData = async () => {
    setLoading(true);
    setError("");

    try {
      const [bomResponse, runResponse] = await Promise.all([
        api.get("/production/boms"),
        api.get("/production/runs"),
      ]);

      setBoms(Array.isArray(bomResponse.data) ? bomResponse.data : []);
      setRuns(Array.isArray(runResponse.data) ? runResponse.data : []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load production information. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProductionData();
  }, []);

  const totalPlanned = runs.reduce(
    (sum, run) => sum + Number(run.planned_output || 0),
    0
  );

  const totalActual = runs.reduce(
    (sum, run) => sum + Number(run.actual_good_output || 0),
    0
  );

  const yieldPercentage =
    totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;

  const outputVariance = totalActual - totalPlanned;

  const filteredRuns = runs.filter((run) => {
    const term = search.toLowerCase();

    return (
      run.batch_number?.toLowerCase().includes(term) ||
      String(run.bom_id).includes(term) ||
      run.status?.toLowerCase().includes(term)
    );
  });

  const openProductionModal = () => {
    setError("");
    setSuccess("");
    setBatchNumber(`PROD-${Date.now().toString().slice(-8)}`);
    setProductionDate(today);
    setActualOutput("");
    setSelectedBomId(boms.length ? String(boms[0].bom_id) : "");
    setShowModal(true);

    if (boms.length) {
      const initialMaterials = {};

      boms[0].materials.forEach((material) => {
        initialMaterials[material.material_id] =
          material.planned_quantity;
      });

      setActualMaterials(initialMaterials);
    } else {
      setActualMaterials({});
    }
  };

  const handleBomChange = (bomId) => {
    setSelectedBomId(bomId);

    const bom = boms.find(
      (item) => String(item.bom_id) === String(bomId)
    );

    const initialMaterials = {};

    bom?.materials?.forEach((material) => {
      initialMaterials[material.material_id] =
        material.planned_quantity;
    });

    setActualMaterials(initialMaterials);
    setActualOutput(bom?.planned_output || "");
  };

  const handleMaterialChange = (materialId, value) => {
    setActualMaterials((previous) => ({
      ...previous,
      [materialId]: value,
    }));
  };

  const handleSubmitProduction = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedBom) {
      setError("Please select a valid Bill of Materials.");
      return;
    }

    if (!batchNumber.trim()) {
      setError("Please enter a batch number.");
      return;
    }

    if (!actualOutput || Number(actualOutput) <= 0) {
      setError("Actual good output must be greater than zero.");
      return;
    }

    const materials = selectedBom.materials.map((material) => ({
      material_id: material.material_id,
      actual_quantity: String(
        actualMaterials[material.material_id] ?? ""
      ),
    }));

    const invalidMaterial = materials.some(
      (material) =>
        !material.actual_quantity ||
        Number(material.actual_quantity) <= 0
    );

    if (invalidMaterial) {
      setError("Enter a valid actual quantity for every material.");
      return;
    }

    const payload = {
      bom_id: Number(selectedBomId),
      batch_number: batchNumber.trim(),
      production_date: productionDate,
      actual_good_output: String(actualOutput),
      materials,
    };

    setSubmitting(true);

    try {
      const response = await api.post("/production/runs", payload);

      setSuccess(
        response.data.message ||
          "Production batch posted successfully."
      );

      setShowModal(false);
      await loadProductionData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to post production batch."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const tabs = ["Overview", "BOM Management", "Production History"];

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <div className="text-center">
          <LoaderCircle
            size={38}
            className="mx-auto animate-spin text-teal-600"
          />
          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading production workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-teal-600">
            <Factory size={15} />
            Manufacturing Operations
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#14213D]">
            Production Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage production batches, recipes, material consumption and
            manufacturing output.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadProductionData}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canCreate && (
            <button
              onClick={openProductionModal}
              disabled={!boms.length}
              className="flex items-center gap-2 rounded-xl bg-[#14213D] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              New Production Batch
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {error && !showModal && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Production Batches"
          value={runs.length}
          subtitle="Recorded manufacturing runs"
          icon={Layers3}
          iconClass="bg-blue-50 text-blue-600"
        />

        <MetricCard
          title="Planned Output"
          value={`${formatNumber(totalPlanned)}`}
          subtitle="Total planned production"
          icon={ClipboardList}
          iconClass="bg-violet-50 text-violet-600"
        />

        <MetricCard
          title="Actual Good Output"
          value={`${formatNumber(totalActual)}`}
          subtitle="Successfully produced units"
          icon={Package}
          iconClass="bg-teal-50 text-teal-600"
        />

        <MetricCard
          title="Production Yield"
          value={`${formatNumber(yieldPercentage)}%`}
          subtitle="Actual output against planned"
          icon={TrendingUp}
          iconClass="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Navigation tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
              activeTab === tab
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === "Overview" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#14213D]">
                  Production Performance
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Planned output versus actual good output.
                </p>
              </div>

              <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                <Activity size={21} />
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Planned Production
                </p>
                <p className="mt-3 text-3xl font-extrabold text-[#14213D]">
                  {formatNumber(totalPlanned)}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <ClipboardList size={14} />
                  Total units planned
                </div>
              </div>

              <div className="rounded-xl bg-teal-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Actual Good Output
                </p>
                <p className="mt-3 text-3xl font-extrabold text-teal-800">
                  {formatNumber(totalActual)}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-teal-700">
                  <CheckCircle2 size={14} />
                  Total units produced
                </div>
              </div>
            </div>

            <div className="mt-7">
              <div className="mb-3 flex justify-between text-sm">
                <span className="font-semibold text-slate-600">
                  Overall production yield
                </span>
                <span className="font-bold text-teal-700">
                  {formatNumber(yieldPercentage)}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all"
                  style={{
                    width: `${Math.min(yieldPercentage, 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Output variance
                  </p>
                  <p
                    className={`mt-1 text-lg font-bold ${
                      outputVariance < 0
                        ? "text-red-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {outputVariance > 0 ? "+" : ""}
                    {formatNumber(outputVariance)}
                  </p>
                </div>

                {outputVariance < 0 ? (
                  <ArrowDownRight className="text-red-500" />
                ) : (
                  <ArrowUpRight className="text-emerald-500" />
                )}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Completed batches
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#14213D]">
                    {runs.filter((run) => run.status === "POSTED").length}
                  </p>
                </div>

                <CheckCircle2 className="text-teal-600" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#14213D]">
                  Manufacturing Recipes
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Active Bills of Materials
                </p>
              </div>

              <Layers3 className="text-teal-600" size={22} />
            </div>

            <div className="mt-5 space-y-3">
              {boms.length ? (
                boms.map((bom) => (
                  <div
                    key={bom.bom_id}
                    className="rounded-xl border border-slate-100 p-4 transition hover:border-teal-200 hover:bg-teal-50/30"
                  >
                    <p className="font-semibold text-[#14213D]">
                      {bom.bom_name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {bom.product || "Product unavailable"}
                    </p>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Planned output
                      </span>
                      <span className="font-bold text-teal-700">
                        {formatNumber(bom.planned_output)}{" "}
                        {bom.output_unit || "units"}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Raw materials
                      </span>
                      <span className="font-semibold text-slate-700">
                        {bom.materials?.length || 0} items
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState message="No active BOMs found." />
              )}
            </div>
          </div>
        </div>
      )}

      {/* BOM Management */}
      {activeTab === "BOM Management" && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-lg font-bold text-[#14213D]">
              Bill of Materials
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View the standard recipe and planned material requirements
              for each product.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 p-6 lg:grid-cols-2">
            {boms.map((bom) => (
              <div
                key={bom.bom_id}
                className="overflow-hidden rounded-xl border border-slate-200"
              >
                <div className="bg-[#14213D] p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-teal-300">
                        BOM #{bom.bom_id}
                      </p>
                      <h3 className="mt-2 text-lg font-bold">
                        {bom.bom_name}
                      </h3>
                      <p className="mt-1 text-sm text-slate-300">
                        {bom.product}
                      </p>
                    </div>

                    <div className="rounded-xl bg-white/10 p-3">
                      <Factory size={22} />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                    <span className="text-xs text-slate-300">
                      Standard batch output
                    </span>
                    <span className="text-lg font-bold">
                      {formatNumber(bom.planned_output)}{" "}
                      {bom.output_unit}
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Material requirements
                  </p>

                  <div className="space-y-3">
                    {bom.materials?.map((material) => (
                      <div
                        key={material.material_id}
                        className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-700">
                            {material.material_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Material ID #{material.material_id}
                          </p>
                        </div>

                        <span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-bold text-teal-700">
                          {formatNumber(material.planned_quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      setActiveTab("Overview");
                      setSelectedBomId(String(bom.bom_id));
                    }}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700"
                  >
                    View production workspace
                    <ChevronDown size={15} />
                  </button>
                </div>
              </div>
            ))}

            {!boms.length && (
              <EmptyState message="No active Bills of Materials are available." />
            )}
          </div>
        </div>
      )}

      {/* Production History */}
      {activeTab === "Production History" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#14213D]">
                Production Register
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Historical record of posted production batches.
              </p>
            </div>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search batch number..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500 md:w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Batch number</th>
                  <th className="px-6 py-4 font-semibold">BOM ID</th>
                  <th className="px-6 py-4 font-semibold">Production date</th>
                  <th className="px-6 py-4 font-semibold">Planned output</th>
                  <th className="px-6 py-4 font-semibold">Actual output</th>
                  <th className="px-6 py-4 font-semibold">Variance</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredRuns.map((run) => {
                  const variance =
                    Number(run.actual_good_output) -
                    Number(run.planned_output);

                  return (
                    <tr
                      key={run.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4">
                        <span className="font-bold text-[#14213D]">
                          {run.batch_number}
                        </span>
                        <p className="mt-1 text-xs text-slate-400">
                          Run #{run.id}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        BOM #{run.bom_id}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {formatDate(run.production_date)}
                      </td>

                      <td className="px-6 py-4 text-sm font-medium text-slate-700">
                        {formatNumber(run.planned_output)}
                      </td>

                      <td className="px-6 py-4 text-sm font-bold text-[#14213D]">
                        {formatNumber(run.actual_good_output)}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`text-sm font-bold ${
                            variance < 0
                              ? "text-red-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {variance > 0 ? "+" : ""}
                          {formatNumber(variance)}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                          {run.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {!filteredRuns.length && (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <EmptyState message="No matching production batches found." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-500">
            Showing {filteredRuns.length} of {runs.length} production
            batches
          </div>
        </div>
      )}

      {/* Create Production Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B1428]/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#14213D] px-6 py-5 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                  Manufacturing Operations
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  Create Production Batch
                </h2>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitProduction}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-6"
            >
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={17} />
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Batch Number">
                  <input
                    required
                    value={batchNumber}
                    onChange={(event) =>
                      setBatchNumber(event.target.value)
                    }
                    className="form-input"
                    placeholder="PROD-2026-003"
                  />
                </FormField>

                <FormField label="Production Date">
                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      required
                      type="date"
                      value={productionDate}
                      onChange={(event) =>
                        setProductionDate(event.target.value)
                      }
                      className="form-input pl-10"
                    />
                  </div>
                </FormField>
              </div>

              <FormField label="Select Bill of Materials">
                <select
                  required
                  value={selectedBomId}
                  onChange={(event) =>
                    handleBomChange(event.target.value)
                  }
                  className="form-input"
                >
                  {boms.map((bom) => (
                    <option key={bom.bom_id} value={bom.bom_id}>
                      {bom.bom_name} — {bom.product}
                    </option>
                  ))}
                </select>
              </FormField>

              {selectedBom && (
                <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                        Standard batch output
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-[#14213D]">
                        {formatNumber(selectedBom.planned_output)}{" "}
                        {selectedBom.output_unit}
                      </p>
                    </div>

                    <Factory size={27} className="text-teal-600" />
                  </div>
                </div>
              )}

              <FormField label="Actual Good Output">
                <input
                  required
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={actualOutput}
                  onChange={(event) =>
                    setActualOutput(event.target.value)
                  }
                  className="form-input"
                  placeholder="Enter actual finished quantity"
                />
              </FormField>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-[#14213D]">
                      Actual Material Consumption
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Enter the actual quantities consumed in this batch.
                    </p>
                  </div>

                  <Package size={20} className="text-teal-600" />
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <span>Raw material</span>
                    <span>Actual quantity</span>
                  </div>

                  {selectedBom?.materials?.map((material) => (
                    <div
                      key={material.material_id}
                      className="grid grid-cols-2 items-center gap-3 border-t border-slate-100 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-700">
                          {material.material_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Planned: {formatNumber(material.planned_quantity)}
                        </p>
                      </div>

                      <input
                        required
                        type="number"
                        min="0.001"
                        step="0.001"
                        value={
                          actualMaterials[material.material_id] ?? ""
                        }
                        onChange={(event) =>
                          handleMaterialChange(
                            material.material_id,
                            event.target.value
                          )
                        }
                        className="form-input"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting || !selectedBom}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#14213D] px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Posting Batch...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      Post Production Batch
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .form-input {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          background: white;
          padding: 11px 13px;
          font-size: 13px;
          color: #334155;
          outline: none;
          transition: border-color 150ms ease;
        }

        .form-input:focus {
          border-color: #0d9488;
          box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.08);
        }
      `}</style>
    </div>
  );
}

function MetricCard({ title, value, subtitle, icon: Icon, iconClass }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[#14213D]">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      {children}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="mb-3 rounded-xl bg-slate-100 p-3 text-slate-400">
        <ClipboardList size={22} />
      </div>
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}