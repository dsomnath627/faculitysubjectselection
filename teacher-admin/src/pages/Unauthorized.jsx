
import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

const Unauthorized = () => {
  return (
    <div className="container min-vh-100 d-flex align-items-center justify-content-center">
      <div className="text-center">
        <ShieldAlert
          size={65}
          className="text-danger mb-3"
        />

        <h1 className="fw-bold">403</h1>

        <h4>Access Denied</h4>

        <p className="text-muted">
          You do not have permission to access this page.
        </p>

        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default Unauthorized;
