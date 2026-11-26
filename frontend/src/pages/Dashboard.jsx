import { useEffect, useState } from "react";

import {
  IndianRupee,
  Wallet,
  Factory,
  Boxes,
  Package,
  CalendarDays,
  MoreHorizontal,
  RefreshCw,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import api from "../services/api";


const monthNames = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec",
];


const formatCurrency = (value) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
};


const formatNumber = (value) => {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
};


const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};


function KpiCard({ title, value, change, icon: Icon, accent }) {

  const styles = {
    teal: "bg-teal-50 text-teal-600",
    orange: "bg-orange-50 text-orange-600",
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">

      <div className="mb-5 flex items-center justify-between">

        <p className="text-xs font-semibold text-slate-500">
          {title}
        </p>

        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${styles[accent]}`}>
          <Icon size={19} />
        </div>

      </div>

      <h2 className="font-[Manrope] text-[27px] font-extrabold text-[#172033]">
        {value}
      </h2>

      <p className="mt-3 text-[11px] text-slate-500">
        {change}
      </p>

    </div>
  );
}


export default function Dashboard() {

  const [dashboard, setDashboard] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");


  const fetchDashboard = async () => {

    try {

      setLoading(true);
      setError("");

      const response = await api.get("/dashboard/summary");

      setDashboard(response.data);

    } catch (err) {

      console.error("Dashboard API Error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load dashboard information. Please try again."
      );

    } finally {

      setLoading(false);

    }
  };


  useEffect(() => {
    fetchDashboard();
  }, []);


  const currentDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });


  if (loading) {

    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center">

        <div className="h-11 w-11 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />

        <p className="mt-5 text-sm font-semibold text-slate-600">
          Loading your business dashboard...
        </p>

        <p className="mt-2 text-xs text-slate-400">
          Connecting to your manufacturing database
        </p>

      </div>
    );
  }


  if (error || !dashboard) {

    return (
      <div className="flex min-h-[60vh] items-center justify-center">

        <div className="max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">

          <AlertCircle
            size={38}
            className="mx-auto text-red-500"
          />

          <h2 className="mt-4 text-lg font-bold text-slate-800">
            Dashboard unavailable
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {error || "No dashboard data is available."}
          </p>

          <button
            onClick={fetchDashboard}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#14243E] px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <RefreshCw size={15} />
            Retry Connection
          </button>

        </div>

      </div>
    );
  }


  const sales = dashboard.sales || {};

  const production = dashboard.production || {};

  const inventory = dashboard.inventory || {};


  const salesData = (dashboard.monthly_sales || []).map((item) => ({
    month: monthNames[Number(item.month) - 1] || "",
    sales: Number(item.total || 0),
  }));


  const recentOrders = dashboard.recent_orders || [];

  const rawMaterials = inventory.raw_materials || [];


  return (

    <div>

      {/* PAGE INTRODUCTION */}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="text-sm text-slate-500">
            {currentDate}
          </p>

          <h1 className="mt-1 font-[Manrope] text-2xl font-extrabold tracking-tight text-[#172033]">
            Business Overview
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Here's what's happening with your business today.
          </p>

        </div>


        <div className="flex gap-3">

          <button className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold shadow-sm">
            <CalendarDays size={15} />
            Current Year
          </button>

          <button
            onClick={fetchDashboard}
            className="flex items-center gap-2 rounded-xl bg-[#14243E] px-4 py-2.5 text-xs font-semibold text-white shadow-lg hover:bg-slate-800"
          >
            <RefreshCw size={15} />
            Refresh Data
          </button>

        </div>

      </div>


      {/* KPI CARDS */}

      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        <KpiCard
          title="Total Sales"
          value={formatCurrency(sales.total_sales)}
          change={`${sales.invoice_count || 0} posted invoices`}
          icon={IndianRupee}
          accent="teal"
        />


        <KpiCard
          title="Outstanding"
          value={formatCurrency(sales.outstanding)}
          change={`${formatCurrency(sales.total_collected)} collected`}
          icon={Wallet}
          accent="orange"
        />


        <KpiCard
          title="Production Output"
          value={formatNumber(production.total_output)}
          change={`${production.production_batches || 0} completed batches`}
          icon={Factory}
          accent="blue"
        />


        <KpiCard
          title="Raw Materials"
          value={inventory.raw_material_types || 0}
          change="Active material types"
          icon={Boxes}
          accent="purple"
        />

      </div>


      {/* SALES CHART AND INVENTORY */}

      <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-3">


        {/* SALES PERFORMANCE */}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm xl:col-span-2">

          <div className="mb-7 flex items-center justify-between">

            <div>

              <h3 className="font-[Manrope] text-base font-bold">
                Sales Performance
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Monthly posted invoice sales
              </p>

            </div>

            <MoreHorizontal size={20} className="text-slate-400" />

          </div>


          <div className="h-[260px] w-full">

            {salesData.length > 0 ? (

              <ResponsiveContainer width="100%" height="100%">

                <AreaChart data={salesData}>

                  <defs>

                    <linearGradient
                      id="salesGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >

                      <stop
                        offset="0%"
                        stopColor="#16B8A6"
                        stopOpacity={0.2}
                      />

                      <stop
                        offset="95%"
                        stopColor="#16B8A6"
                        stopOpacity={0}
                      />

                    </linearGradient>

                  </defs>


                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#EEF1F5"
                  />


                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                  />


                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    tickFormatter={(value) =>
                      `₹${value / 1000}k`
                    }
                  />


                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(value),
                      "Sales",
                    ]}
                  />


                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#16B8A6"
                    strokeWidth={3}
                    fill="url(#salesGradient)"
                  />

                </AreaChart>

              </ResponsiveContainer>

            ) : (

              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No monthly sales data available.
              </div>

            )}

          </div>

        </section>


        {/* INVENTORY */}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">

          <div className="mb-6 flex items-center justify-between">

            <div>

              <h3 className="font-[Manrope] text-base font-bold">
                Inventory Overview
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Current raw material balances
              </p>

            </div>

            <Package size={19} className="text-[#16B8A6]" />

          </div>


          <div className="space-y-5">

            {rawMaterials.length > 0 ? (

              rawMaterials.map((item) => (

                <div key={item.material_id}>

                  <div className="mb-2 flex items-center justify-between gap-3">

                    <span className="text-xs font-semibold text-slate-600">
                      {item.material_name}
                    </span>

                    <span className="whitespace-nowrap text-xs font-bold text-slate-800">
                      {formatNumber(item.quantity)} {item.unit}
                    </span>

                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{item.sku}</span>
                    <span>Current balance</span>
                  </div>

                </div>

              ))

            ) : (

              <p className="text-sm text-slate-400">
                No inventory records available.
              </p>

            )}

          </div>

        </section>

      </div>


      {/* RECENT ORDERS */}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">

          <div>

            <h3 className="font-[Manrope] text-base font-bold">
              Recent Sales Orders
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Latest order activity
            </p>

          </div>


          <button className="flex items-center gap-1 text-xs font-bold text-[#119C8D] hover:underline">
            View All Orders
            <ArrowUpRight size={14} />
          </button>

        </div>


        <div className="overflow-x-auto">

          <table className="w-full min-w-[650px] text-left">

            <thead className="bg-slate-50">

              <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-400">

                <th className="px-6 py-4">
                  Order ID
                </th>

                <th className="px-6 py-4">
                  Customer
                </th>

                <th className="px-6 py-4">
                  Date
                </th>

                <th className="px-6 py-4">
                  Order Value
                </th>

                <th className="px-6 py-4">
                  Status
                </th>

              </tr>

            </thead>


            <tbody>

              {recentOrders.length > 0 ? (

                recentOrders.map((order) => {

                  const status = String(order.status || "").toUpperCase();

                  const isCompleted = [
                    "DISPATCHED",
                    "COMPLETED",
                  ].includes(status);

                  return (

                    <tr
                      key={order.order_number}
                      className="border-t border-slate-100 text-xs"
                    >

                      <td className="px-6 py-5 font-bold text-slate-700">
                        {order.order_number}
                      </td>


                      <td className="px-6 py-5 font-medium text-slate-600">
                        {order.customer_name}
                      </td>


                      <td className="px-6 py-5 text-slate-500">
                        {formatDate(order.order_date)}
                      </td>


                      <td className="px-6 py-5 font-bold text-slate-700">
                        {formatCurrency(order.subtotal)}
                      </td>


                      <td className="px-6 py-5">

                        <span
                          className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                            isCompleted
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {String(order.status || "UNKNOWN").replaceAll("_", " ")}
                        </span>

                      </td>

                    </tr>

                  );

                })

              ) : (

                <tr>

                  <td
                    colSpan="5"
                    className="px-6 py-10 text-center text-sm text-slate-400"
                  >
                    No recent sales orders available.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>


      {/* FOOTER */}

      <footer className="mt-8 flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">

        <p>
          © 2026 Order to Audit System.
        </p>

        <p>
          Integrated Manufacturing & Business Management
        </p>

      </footer>

    </div>

  );

}