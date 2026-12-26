import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { AuthProvider } from "./context/AuthContext";
import { RoleGuard } from "./routes/RoleGuard";
import { LoginPage } from "./pages/auth/LoginPage";
import { ForbiddenPage } from "./pages/ForbiddenPage";
import { DashboardHome } from "./pages/DashboardHome";
import { CategoriesPage } from "./pages/categories/CategoriesPage";
import { StaffsPage } from "./pages/staffs/StaffsPage";
import { ProductsPage } from "./pages/products/ProductsPage";
import { OrdersPage } from "./pages/orders/OrdersPage";
import { ReportsPage } from "./pages/reports/ReportsPage";
import { SettingsPage } from "./pages/settings/SettingsPage";
import { CustomersPage } from "./pages/customers/CustomersPage";
import { LaundryPage } from "./pages/laundry/LaundryPage";
import { FittingsPage } from "./pages/fittings/FittingsPage";
import { CombosPage } from "./pages/combos/CombosPage";
import { CouponsPage } from "./pages/coupons/CouponsPage";
import { ContentPage } from "./pages/content/ContentPage";
import { CalendarPage } from "./pages/dispatch/CalendarPage";
import { MainDashboardLayout } from "./layouts/MainDashboardLayout";
import { DevComponentsPage } from "./pages/DevComponentsPage";
import { Toaster } from "./components/ui/Notify";
import "./i18n";

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/403" element={<ForbiddenPage />} />

          {/* Development Showcase */}
          <Route path="/dev/components" element={<DevComponentsPage />} />

          {/* Protected CRM Routes */}
          <Route element={<RoleGuard />}>
            <Route element={<MainDashboardLayout />}>
              <Route path="/" element={<DashboardHome />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/bookings" element={<OrdersPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/dispatch" element={<Navigate to="/calendar" replace />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/laundry" element={<LaundryPage />} />
              <Route path="/fittings" element={<FittingsPage />} />
              <Route path="/combos" element={<CombosPage />} />
              <Route path="/content" element={<ContentPage />} />

              {/* Tuyến đường chỉ dành riêng cho Admin (AUTH-002, CAT-001, AUTH-004) */}
              <Route element={<RoleGuard allowedRoles={["ROLE_ADMIN"]} />}>
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/staffs" element={<StaffsPage />} />
                <Route path="/coupons" element={<CouponsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);
};

export default App;
