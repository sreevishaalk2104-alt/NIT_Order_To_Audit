import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Factory,
  FileText,
  Wallet,
  ClipboardCheck,
  Users,
  Boxes,
  Truck,
  Settings,
  ChevronRight,
} from "lucide-react";

const navigation = [
  {
    label: "OVERVIEW",
    items: [
      { name: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "OPERATIONS",
    items: [
      { name: "Sales Orders", icon: ShoppingCart },
      { name: "Inventory", icon: Package },
      { name: "Purchases", icon: Boxes },
      { name: "Production", icon: Factory },
      { name: "Dispatch", icon: Truck },
    ],
  },
  {
    label: "FINANCE",
    items: [
      { name: "GST Invoices", icon: FileText },
      { name: "Payments", icon: Wallet },
    ],
  },
  {
    label: "MANAGEMENT",
    items: [
      { name: "Audit Reports", icon: ClipboardCheck },
      { name: "Customers", icon: Users },
    ],
  },
];

export default function Sidebar({
  activePage,
  setActivePage,
  collapsed,
}) {
  return (
    <aside
      className={`fixed left-0 top-0 z-30 flex h-screen flex-col bg-[#111C32] text-white transition-all duration-300 ${
        collapsed ? "w-[78px]" : "w-[250px]"
      }`}
    >
      {/* BRAND */}

      <div className="flex h-[82px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16B8A6]">
          <Boxes size={23} />
        </div>

        {!collapsed && (
          <div>
            <h1 className="font-[Manrope] text-[15px] font-extrabold tracking-tight">
              ORDER <span className="text-[#16B8A6]">TO AUDIT</span>
            </h1>

            <p className="mt-0.5 text-[9px] tracking-[2px] text-slate-400">
              MANUFACTURING ERP
            </p>
          </div>
        )}
      </div>

      {/* NAVIGATION */}

      <nav className="flex-1 overflow-y-auto px-3 py-7">
        {navigation.map((section) => (
          <div key={section.label} className="mb-7">
            {!collapsed && (
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[2px] text-slate-500">
                {section.label}
              </p>
            )}

            {section.items.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => setActivePage(item.name)}
                  title={item.name}
                  className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition-all ${
                    active
                      ? "bg-[#16B8A6] text-white shadow-lg shadow-teal-950/20"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={19} className="shrink-0" />

                  {!collapsed && (
                    <>
                      <span className="flex-1">{item.name}</span>

                      {active && <ChevronRight size={15} />}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* FOOTER */}

      {!collapsed && (
        <div className="m-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2">
            <Settings size={15} className="text-[#16B8A6]" />
            <p className="text-xs font-semibold">System Workspace</p>
          </div>

          <p className="mt-2 text-[11px] leading-5 text-slate-400">
            Integrated order, production and audit management.
          </p>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-full rounded-full bg-[#16B8A6]" />
          </div>

          <p className="mt-2 text-[10px] text-slate-500">
            Version 1.0.0
          </p>
        </div>
      )}
    </aside>
  );
}