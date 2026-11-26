import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const pageRoutes = {
  Dashboard: "/",
  "Sales Orders": "/sales-orders",
  Inventory: "/inventory",
  Purchases: "/purchases",
  Production: "/production",
  Dispatch: "/dispatch",
  "GST Invoices": "/invoices",
  Payments: "/payments",
  "Audit Reports": "/audit",
  Customers: "/customers",
};

export default function MainLayout({ children, activePage, user }) {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  const handleNavigation = (pageName) => {
    const route = pageRoutes[pageName];

    if (route) {
      navigate(route);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB]">
      <Sidebar
        activePage={activePage}
        setActivePage={handleNavigation}
        collapsed={collapsed}
      />

      <div
        className={`min-h-screen transition-all duration-300 ${
          collapsed ? "ml-[78px]" : "ml-[250px]"
        }`}
      >
        <Topbar
          activePage={activePage}
          user={user}
          onToggleSidebar={() => setCollapsed(!collapsed)}
        />

        <main className="mx-auto max-w-[1600px] p-5 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}