import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Download,
  Search,
  RefreshCw,
  IndianRupee,
  Receipt,
  CheckCircle2,
  Clock,
  X,
  Eye,
  TrendingUp,
  Building2,
} from "lucide-react";

import api from "../services/api";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

export default function GSTInvoices() {
  const [invoices, setInvoices] = useState([]);
  const [totalInvoices, setTotalInvoices] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/invoices/");
      setInvoices(response.data.invoices || []);
      setTotalInvoices(response.data.total_invoices || 0);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load invoices. Please check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const filteredInvoices = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return invoices;

    return invoices.filter((invoice) =>
      [
        invoice.invoice_number,
        invoice.sales_order_id,
        invoice.status,
        invoice.invoice_date,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [invoices, search]);

  const totals = useMemo(
    () =>
      invoices.reduce(
        (result, invoice) => ({
          taxable: result.taxable + Number(invoice.taxable_amount || 0),
          cgst: result.cgst + Number(invoice.cgst || 0),
          sgst: result.sgst + Number(invoice.sgst || 0),
          igst: result.igst + Number(invoice.igst || 0),
          total: result.total + Number(invoice.total_amount || 0),
        }),
        { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }
      ),
    [invoices]
  );

  const openInvoiceDetails = async (invoice) => {
    try {
      setDetailsLoading(true);
      setSelectedInvoice(invoice);

      const response = await api.get(`/invoices/${invoice.id}`);
      setSelectedInvoice(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to retrieve invoice details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const downloadInvoice = async (invoice) => {
    try {
      setDownloadingId(invoice.id);

      const response = await api.get(`/invoices/${invoice.id}/pdf`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${invoice.invoice_number}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch {
      setError("Unable to download the invoice PDF.");
    } finally {
      setDownloadingId(null);
    }
  };

  const StatCard = ({ title, value, subtitle, icon: Icon, accent }) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-3 ${accent}`}>
          <Icon size={21} />
        </div>
      </div>
      <h2 className="mt-5 text-2xl font-bold tracking-tight text-[#14213D]">
        {value}
      </h2>
      <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
    </div>
  );

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className="text-sm text-slate-400">
            Workspace / Finance / GST Invoices
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#14213D]">
            GST Invoice Management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage tax invoices, GST calculations and customer billing records.
          </p>
        </div>

        <button
          onClick={loadInvoices}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh Records
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Invoices"
          value={loading ? "—" : totalInvoices}
          subtitle="Recorded GST invoices"
          icon={Receipt}
          accent="bg-teal-50 text-teal-600"
        />

        <StatCard
          title="Taxable Value"
          value={loading ? "—" : currency(totals.taxable)}
          subtitle="Total value before GST"
          icon={IndianRupee}
          accent="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Total GST"
          value={loading ? "—" : currency(totals.cgst + totals.sgst + totals.igst)}
          subtitle="CGST + SGST + IGST"
          icon={TrendingUp}
          accent="bg-purple-50 text-purple-600"
        />

        <StatCard
          title="Invoice Value"
          value={loading ? "—" : currency(totals.total)}
          subtitle="Total invoice amount including GST"
          icon={FileText}
          accent="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Invoice register */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#14213D]">
              GST Invoice Register
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Invoice records retrieved directly from the database.
            </p>
          </div>

          <div className="relative w-full lg:max-w-sm">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search invoice or order..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-6 py-5 font-semibold">Invoice Details</th>
                <th className="px-6 py-5 font-semibold">Sales Order</th>
                <th className="px-6 py-5 font-semibold">Invoice Date</th>
                <th className="px-6 py-5 font-semibold">Taxable Value</th>
                <th className="px-6 py-5 font-semibold">GST</th>
                <th className="px-6 py-5 font-semibold">Total Amount</th>
                <th className="px-6 py-5 font-semibold">Status</th>
                <th className="px-6 py-5 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-16 text-center text-slate-400">
                    Loading invoice records...
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-16 text-center text-slate-400">
                    No invoice records found.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((invoice) => {
                  const gst =
                    Number(invoice.cgst || 0) +
                    Number(invoice.sgst || 0) +
                    Number(invoice.igst || 0);

                  return (
                    <tr
                      key={invoice.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                            <FileText size={20} />
                          </div>
                          <div>
                            <p className="font-semibold text-[#14213D]">
                              {invoice.invoice_number}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Invoice #{invoice.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5">
                        <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600">
                          SO-{String(invoice.sales_order_id).padStart(4, "0")}
                        </span>
                      </td>

                      <td className="px-6 py-5 text-sm text-slate-500">
                        {formatDate(invoice.invoice_date)}
                      </td>

                      <td className="px-6 py-5 text-sm font-semibold text-slate-700">
                        {currency(invoice.taxable_amount)}
                      </td>

                      <td className="px-6 py-5 text-sm font-medium text-slate-600">
                        {currency(gst)}
                        <p className="mt-1 text-xs text-slate-400">
                          {Number(invoice.igst || 0) > 0
                            ? "IGST"
                            : "CGST + SGST"}
                        </p>
                      </td>

                      <td className="px-6 py-5 text-sm font-bold text-[#14213D]">
                        {currency(invoice.total_amount)}
                      </td>

                      <td className="px-6 py-5">
                        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} />
                          {invoice.status}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openInvoiceDetails(invoice)}
                            title="View invoice"
                            className="rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            onClick={() => downloadInvoice(invoice)}
                            disabled={downloadingId === invoice.id}
                            title="Download PDF"
                            className="rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                          >
                            <Download
                              size={17}
                              className={
                                downloadingId === invoice.id
                                  ? "animate-bounce"
                                  : ""
                              }
                            />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-slate-100 px-6 py-4 text-xs text-slate-400 sm:flex-row">
          <span>
            Showing {filteredInvoices.length} of {totalInvoices} invoices
          </span>
          <span className="flex items-center gap-2">
            <Clock size={14} />
            Live database records
          </span>
        </div>
      </section>

      {/* Invoice details modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-xl font-bold text-[#14213D]">
                  Invoice Details
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {selectedInvoice.invoice_number}
                </p>
              </div>

              <button
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={21} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {detailsLoading ? (
                <p className="py-10 text-center text-slate-400">
                  Loading invoice details...
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-400">Invoice Number</p>
                      <p className="mt-2 font-bold text-[#14213D]">
                        {selectedInvoice.invoice_number}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-400">Invoice Date</p>
                      <p className="mt-2 font-bold text-[#14213D]">
                        {formatDate(selectedInvoice.invoice_date)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-400">Sales Order ID</p>
                      <p className="mt-2 font-bold text-[#14213D]">
                        {selectedInvoice.sales_order_id}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-400">Status</p>
                      <p className="mt-2 font-bold text-emerald-600">
                        {selectedInvoice.status}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-5">
                    <div className="mb-4 flex items-center gap-2">
                      <Building2 size={18} className="text-teal-600" />
                      <h3 className="font-bold text-[#14213D]">
                        GST Calculation
                      </h3>
                    </div>

                    {[
                      ["Taxable Amount", selectedInvoice.taxable_amount],
                      ["CGST", selectedInvoice.cgst],
                      ["SGST", selectedInvoice.sgst],
                      ["IGST", selectedInvoice.igst],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex justify-between border-b border-slate-100 py-3 text-sm"
                      >
                        <span className="text-slate-500">{label}</span>
                        <span className="font-semibold text-slate-700">
                          {currency(value)}
                        </span>
                      </div>
                    ))}

                    <div className="mt-3 flex justify-between rounded-lg bg-teal-50 p-4">
                      <span className="font-bold text-[#14213D]">
                        Invoice Total
                      </span>
                      <span className="text-lg font-bold text-teal-700">
                        {currency(selectedInvoice.total_amount)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => downloadInvoice(selectedInvoice)}
                    disabled={downloadingId === selectedInvoice.id}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14213D] px-5 py-3 font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
                  >
                    <Download size={18} />
                    Download Invoice PDF
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}