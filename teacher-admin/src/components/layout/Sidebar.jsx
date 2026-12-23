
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

// Sidebar menu items
const menuItems = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Faculty Management",
    path: "/faculty",
    icon: Users,
  },
  {
    title: "Academic Management",
    path: "/academic",
    icon: CalendarDays,
  },
  {
    title: "Semester Management",
    path: "/academic/semesters",
    icon: Layers,
  },
  {
    title: "Subject Management",
    path: "/subjects",
    icon: BookOpen,
  },
  {
    title: "Admin Management",
    path: "/admins",
    icon: ShieldCheck,
  },
  {
    title: "Subject Reports",
    path: "/reports",
    icon: FileSpreadsheet,
  },
  {
    title: "Portal Visibility",
    path: "/visibility",
    icon: Eye,
  },
  {
    title: "Activity Logs",
    path: "/activity-logs",
    icon: History,
  },
  {
    title: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

const Sidebar = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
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

        {/* MENU LABEL */}
        <div className="sidebar-section-label">
          {!collapsed && "MAIN MENU"}
        </div>

        {/* NAVIGATION */}
        <nav className="sidebar-navigation">

          {menuItems.map((item) => {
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
