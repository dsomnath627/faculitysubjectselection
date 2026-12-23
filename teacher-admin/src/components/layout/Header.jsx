
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Menu,
  Bell,
  ChevronDown,
  LogOut,
  UserCircle,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const Header = ({ setMobileOpen }) => {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      toast.success("Logged out successfully.");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(error.message || "Logout failed.");
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = (profile?.full_name || "Admin")
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="admin-header">
      <div className="header-left">
        <button
          className="mobile-menu-button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <h6>Administration Panel</h6>
          <span>Teacher Subject Selection System</span>
        </div>
      </div>

      <div className="header-right">
        <button className="header-icon-button" title="Notifications">
          <Bell size={19} />
          <span className="notification-dot" />
        </button>

        <div className="profile-container">
          <button
            className="profile-button"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <div className="profile-avatar">{initials}</div>

            <div className="profile-info">
              <strong>{profile?.full_name || "Administrator"}</strong>
              <span>
                {profile?.role === "super_admin"
                  ? "Super Admin"
                  : "Sub Admin"}
              </span>
            </div>

            <ChevronDown size={17} />
          </button>

          {menuOpen && (
            <>
              <div
                className="dropdown-backdrop"
                onClick={() => setMenuOpen(false)}
              />

              <div className="profile-dropdown">
                <div className="dropdown-user">
                  <UserCircle size={20} />
                  <div>
                    <strong>{profile?.full_name}</strong>
                    <small>{profile?.email}</small>
                  </div>
                </div>

                <div className="dropdown-role">
                  <ShieldCheck size={16} />
                  {profile?.role === "super_admin"
                    ? "Super Administrator"
                    : "Sub Administrator"}
                </div>

                <button
                  className="logout-button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  <LogOut size={17} />
                  {loggingOut ? "Logging out..." : "Logout"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
