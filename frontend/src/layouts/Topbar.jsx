import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  CalendarDays,
} from "lucide-react";

export default function Topbar({ activePage, onToggleSidebar, user }) {
  return (
    <header className="sticky top-0 z-20 flex h-[82px] items-center justify-between border-b border-slate-200 bg-white/95 px-5 md:px-8 backdrop-blur-xl">

      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
          aria-label="Toggle sidebar"
        >
          <Menu size={21} />
        </button>

        <div>
          <p className="text-[11px] text-slate-400">
            Workspace / {activePage}
          </p>

          <h2 className="mt-0.5 font-[Manrope] text-lg font-bold text-[#172033]">
            {activePage}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-5">

        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 lg:flex">
          <Search size={16} className="text-slate-400" />

          <input
            type="search"
            placeholder="Search anything..."
            className="w-36 bg-transparent text-xs outline-none"
          />

          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
            /
          </span>
        </div>

        <button
          className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
          aria-label="Notifications"
        >
          <Bell size={20} />

          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#16B8A6]" />
        </button>

        <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 xl:flex">
          <CalendarDays size={16} className="text-slate-400" />

          <span className="text-xs text-slate-500">
            Manufacturing Workspace
          </span>
        </div>

        <div className="flex items-center gap-2 border-l border-slate-200 pl-3 md:pl-5">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E0F5F2] text-sm font-bold text-[#119C8D]">
            {user?.full_name
              ? user.full_name
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()
              : "SA"}
          </div>

          <div className="hidden sm:block">
            <p className="text-xs font-bold text-slate-800">
              {user?.full_name || "System Admin"}
            </p>

            <p className="text-[10px] text-slate-400">
              {user?.role || "Administrator"}
            </p>
          </div>

          <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
        </div>

      </div>
    </header>
  );
}