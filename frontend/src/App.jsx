import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import {
  AuthProvider,
  useAuth,
} from "./context/AuthContext";

import MainLayout from "./layouts/MainLayout";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import SalesOrders from "./pages/SalesOrders";
import Inventory from "./pages/Inventory";
import Purchases from "./pages/Purchases";
import Production from "./pages/Production";
import Dispatch from "./pages/Dispatch";
import GSTInvoices from "./pages/GSTInvoices";
import Payments from "./pages/Payments";
import AuditReports from "./pages/AuditReports";

// Loading Screen
function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB]">
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-teal-500" />

        <p className="text-sm font-medium text-slate-500">
          Loading Order to Audit...
        </p>
      </div>
    </div>
  );
}

// Protected Layout
function ProtectedLayout({ children, activePage }) {
  const {
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <MainLayout
      activePage={activePage}
      user={user}
    >
      {children}
    </MainLayout>
  );
}

// Placeholder Page
function PlaceholderPage({ title, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
      <h2 className="mb-3 text-2xl font-bold text-slate-900">
        {title}
      </h2>

      <p className="mx-auto max-w-lg text-slate-500">
        {description}
      </p>

      <span className="mt-6 inline-flex rounded-full bg-amber-50 px-5 py-2 text-sm font-semibold text-amber-700">
        Configuration in progress
      </span>
    </div>
  );
}

// Application Routes
function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>

      {/* LOGIN */}
      <Route
        path="/login"
        element={
          isAuthenticated
            ? <Navigate to="/" replace />
            : <Login />
        }
      />

      {/* DASHBOARD */}
      <Route
        path="/"
        element={
          <ProtectedLayout activePage="Dashboard">
            <Dashboard />
          </ProtectedLayout>
        }
      />

      {/* SALES ORDERS */}
      <Route
        path="/sales-orders"
        element={
          <ProtectedLayout activePage="Sales Orders">
            <SalesOrders />
          </ProtectedLayout>
        }
      />

      {/* INVENTORY */}
      <Route
        path="/inventory"
        element={
          <ProtectedLayout activePage="Inventory">
            <Inventory />
          </ProtectedLayout>
        }
      />

      {/* PURCHASES */}
      <Route
        path="/purchases"
        element={
          <ProtectedLayout activePage="Purchases">
            <Purchases />
          </ProtectedLayout>
        }
      />

      {/* PRODUCTION */}
      <Route
        path="/production"
        element={
          <ProtectedLayout activePage="Production">
            <Production />
          </ProtectedLayout>
        }
      />

      {/* DISPATCH */}
      <Route
        path="/dispatch"
        element={
          <ProtectedLayout activePage="Dispatch">
            <Dispatch />
          </ProtectedLayout>
        }
      />

      {/* GST INVOICES */}
      <Route
        path="/invoices"
        element={
          <ProtectedLayout activePage="GST Invoices">
            <GSTInvoices />
          </ProtectedLayout>
        }
      />

      {/* PAYMENTS */}
      <Route
        path="/payments"
        element={
          <ProtectedLayout activePage="Payments">
            <Payments />
          </ProtectedLayout>
        }
      />

      {/* AUDIT REPORTS */}
      <Route
        path="/audit"
        element={
          <ProtectedLayout activePage="Audit Reports">
            <AuditReports />
          </ProtectedLayout>
        }
      />

      {/* CUSTOMERS */}
      <Route
        path="/customers"
        element={
          <ProtectedLayout activePage="Customers">
            <PlaceholderPage
              title="Customer Management"
              description="Manage retailer and distributor information."
            />
          </ProtectedLayout>
        }
      />

      {/* UNKNOWN ROUTES */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}

// Main Application
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}