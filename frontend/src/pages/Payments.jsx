import { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  Clock,
  CreditCard,
  Search,
  RefreshCw,
  ArrowUpRight,
  ReceiptText,
  CalendarDays,
  CircleDollarSign,
} from "lucide-react";

import api from "../services/api";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (date) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusStyles = {
  PAID: "bg-emerald-50 text-emerald-700",
  PARTIALLY_PAID: "bg-amber-50 text-amber-700",
  UNPAID: "bg-rose-50 text-rose-700",
};

function StatCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {formatCurrency(value)}
          </h2>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${accent}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [receivables, setReceivables] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPaymentData = async () => {
    setLoading(true);
    setError("");

    try {
      const [paymentResponse, receivableResponse] = await Promise.all([
        api.get("/payments/"),
        api.get("/payments/receivables/report"),
      ]);

      setPayments(paymentResponse.data.payments || []);
      setReceivables(receivableResponse.data);
    } catch (err) {
      console.error("Payment data loading failed:", err);
      setError("Unable to load payment information. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentData();
  }, []);

  const summary = receivables?.receivables_summary || {};

  const filteredPayments = payments.filter((payment) => {
    const query = search.toLowerCase();

    return (
      payment.payment_reference?.toLowerCase().includes(query) ||
      String(payment.invoice_id).includes(query) ||
      payment.payment_mode?.toLowerCase().includes(query)
    );
  });

  const invoiceDetails = receivables?.invoice_details || [];

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            Finance / Payments
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            Payment Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track collections, payment history and outstanding receivables.
          </p>
        </div>

        <button
          onClick={fetchPaymentData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Financial Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Invoiced"
          value={summary.total_invoiced}
          subtitle="Total value of posted invoices"
          icon={ReceiptText}
          accent="bg-blue-50 text-blue-700"
        />

        <StatCard
          title="Total Received"
          value={summary.total_received}
          subtitle="Payments successfully recorded"
          icon={TrendingUp}
          accent="bg-emerald-50 text-emerald-700"
        />

        <StatCard
          title="Outstanding Receivables"
          value={summary.total_outstanding}
          subtitle="Amount pending collection"
          icon={Clock}
          accent="bg-amber-50 text-amber-700"
        />
      </div>

      {/* Collection Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-900">Collection Overview</h2>
            <p className="mt-1 text-sm text-slate-500">
              Payments collected against total invoiced value
            </p>
          </div>

          <span className="rounded-full bg-teal-50 px-3 py-1.5 text-sm font-bold text-teal-700">
            {summary.total_invoiced
              ? (
                  (Number(summary.total_received) /
                    Number(summary.total_invoiced)) *
                  100
                ).toFixed(1)
              : "0.0"}
            % collected
          </span>
        </div>

        <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-700"
            style={{
              width: `${
                summary.total_invoiced
                  ? Math.min(
                      100,
                      (Number(summary.total_received) /
                        Number(summary.total_invoiced)) *
                        100
                    )
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="mt-3 flex justify-between text-xs text-slate-500">
          <span>Received: {formatCurrency(summary.total_received)}</span>
          <span>Pending: {formatCurrency(summary.total_outstanding)}</span>
        </div>
      </section>

      {/* Receivables Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-slate-900">Invoice Receivables</h2>
            <p className="mt-1 text-sm text-slate-500">
              Invoice-wise collection and outstanding balances
            </p>
          </div>

          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
            <CircleDollarSign size={20} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Invoice Number</th>
                <th className="px-6 py-4 font-semibold">Invoice Amount</th>
                <th className="px-6 py-4 font-semibold">Received</th>
                <th className="px-6 py-4 font-semibold">Outstanding</th>
                <th className="px-6 py-4 font-semibold">Payment Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-slate-400">
                    Loading receivables...
                  </td>
                </tr>
              ) : invoiceDetails.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-slate-400">
                    No invoice receivables found.
                  </td>
                </tr>
              ) : (
                invoiceDetails.map((invoice) => (
                  <tr
                    key={invoice.invoice_number}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                          <ReceiptText size={17} />
                        </div>
                        <span className="font-semibold text-slate-800">
                          {invoice.invoice_number}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-slate-700">
                      {formatCurrency(invoice.invoice_amount)}
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-emerald-700">
                      {formatCurrency(invoice.received_amount)}
                    </td>

                    <td className="px-6 py-4 text-sm font-bold text-slate-900">
                      {formatCurrency(invoice.outstanding_amount)}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                          statusStyles[invoice.payment_status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {invoice.payment_status.replaceAll("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Payment Register */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-900">Payment Register</h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete record of received payments
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search payment reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Payment Reference</th>
                <th className="px-6 py-4 font-semibold">Invoice ID</th>
                <th className="px-6 py-4 font-semibold">Payment Date</th>
                <th className="px-6 py-4 font-semibold">Payment Mode</th>
                <th className="px-6 py-4 text-right font-semibold">Amount</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-slate-400">
                    Loading payments...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-slate-400">
                    No matching payments found.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                          <CreditCard size={17} />
                        </div>
                        <span className="font-semibold text-slate-800">
                          {payment.payment_reference}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      #{payment.invoice_id}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={15} className="text-slate-400" />
                        {formatDate(payment.payment_date)}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                        {payment.payment_mode?.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right text-sm font-bold text-emerald-700">
                      {formatCurrency(payment.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
          <span className="text-xs text-slate-500">
            Showing {filteredPayments.length} of {payments.length} payments
          </span>

          <span className="flex items-center gap-1 text-xs font-semibold text-teal-700">
            Live database records
            <ArrowUpRight size={14} />
          </span>
        </div>
      </section>
    </div>
  );
}