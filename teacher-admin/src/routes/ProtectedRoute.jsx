import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ permission }) => {
  const { loading, isAuthenticated, hasPermission } = useAuth();

  const location = useLocation();

  // Authentication loading
  if (loading) {
    return (
      <div className="auth-loading">
        <div className="spinner-border text-primary" />
        <p>Verifying administrator access...</p>
      </div>
    );
  }

  // Check authentication
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Check permission
  if (permission && !hasPermission(permission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
