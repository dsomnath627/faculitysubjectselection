
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Layers,
  BookOpen,
  ShieldCheck,
  FileSpreadsheet,
  Eye,
  History,
  Settings,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

// Sidebar menu items with permissions
const menuItems = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard.view",
  },
  {
    title: "Faculty Management",
    path: "/faculty",
    icon: Users,
    permission: "faculty.manage",
  },
  {
    title: "Academic Management",
    path: "/academic",
    icon: CalendarDays,
    permission: "academic.manage",
  },
  {
    title: "Semester Management",
    path: "/academic/semesters",
    icon: Layers,
    permission: "academic.manage",
  },
  {
    title: "Subject Management",
    path: "/subjects",
    icon: BookOpen,
    permission: "subjects.manage",
  },
  {
    title: "Admin Management",
    path: "/admins",
    icon: ShieldCheck,
    permission: "admins.manage",
  },
  {
    title: "Subject Reports",
    path: "/reports",
    icon: FileSpreadsheet,
    permission: "reports.view",
  },
  {
    title: "Portal Visibility",
    path: "/visibility",
    icon: Eye,
    permission: "settings.manage",
  },
  {
    title: "Activity Logs",
    path: "/activity-logs",
    icon: History,
    permission: "logs.view",
  },
  {
    title: "Settings",
    path: "/settings",
    icon: Settings,
    permission: "settings.manage",
  },
];

const Sidebar = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const { hasPermission, profile } = useAuth();

  // Display only permitted menu items
  const visibleMenuItems = menuItems.filter((item) =>
    hasPermission(item.permission)
  );

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${
          collapsed ? "collapsed" : ""
        } ${mobileOpen ? "mobile-open" : ""}`}
      >
        {/* BRAND */}
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <GraduationCap size={25} />
          </div>

          {!collapsed && (
            <div className="brand-text">
              <h5>Teacher Portal</h5>
              <span>Administration</span>
            </div>
          )}
        </div>

        {/* USER ROLE */}
        {!collapsed && (
          <div className="sidebar-user-info">
            <strong>{profile?.full_name || "Administrator"}</strong>
            <small>
              {profile?.role === "super_admin"
                ? "Super Admin"
                : "Sub Admin"}
            </small>
          </div>
        )}

        {/* MENU LABEL */}
        <div className="sidebar-section-label">
          {!collapsed && "MAIN MENU"}
        </div>

        {/* NAVIGATION */}
        <nav className="sidebar-navigation">
          {visibleMenuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={
                  item.path === "/dashboard" ||
                  item.path === "/academic"
                }
                title={collapsed ? item.title : ""}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `sidebar-link ${
                    isActive ? "active" : ""
                  }`
                }
              >
                <Icon size={19} />

                {!collapsed && (
                  <span>{item.title}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* COLLAPSE BUTTON */}
        <button
          type="button"
          className="sidebar-collapse"
          onClick={() => setCollapsed(!collapsed)}
          title={
            collapsed
              ? "Expand sidebar"
              : "Collapse sidebar"
          }
        >
          {collapsed ? (
            <ChevronRight size={18} />
          ) : (
            <ChevronLeft size={18} />
          )}

          {!collapsed && "Collapse Sidebar"}
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
