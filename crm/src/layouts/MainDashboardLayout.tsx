import React from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AppLayout } from "../components/common/AppLayout";

const PATH_ALIASES: Record<string, string> = { bookings: "orders", dispatch: "calendar" };

export const MainDashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user?.role === "ROLE_ADMIN";

  const getSelectedKey = () => {
    const segment = location.pathname.split("/")[1];
    return PATH_ALIASES[segment] ?? (segment || "dashboard");
  };

  const handleMenuClick = (key: string) => {
    if (key === "dashboard") navigate("/");
    else navigate(`/${key}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <AppLayout
      userName={user?.fullName || "Người dùng"}
      userRole={isAdmin ? "Admin" : "Nhân viên"}
      isAdmin={isAdmin}
      selectedKey={getSelectedKey()}
      onMenuClick={handleMenuClick}
      onLogout={handleLogout}
    >
      <Outlet />
    </AppLayout>
  );
};

export default MainDashboardLayout;
