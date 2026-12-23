
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AdminLayout from "./components/layout/AdminLayout";

import AcademicSessions from "./pages/Academic/AcademicSessions";
import SemesterManagement from "./pages/Academic/SemesterManagement";
import SubjectManagement from "./pages/Academic/SubjectManagement";
import FacultyManagement from "./pages/Faculty/FacultyManagement";
import AdminManagement from "./pages/Admins/AdminManagement";
import Unauthorized from "./pages/Unauthorized";
import ActivityLogs from "./pages/ActivityLogs";

const PublicHome = () => {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return <div className="auth-loading">Loading...</div>;
  }

  return (
    <Navigate
      to={isAuthenticated ? "/dashboard" : "/login"}
      replace
    />
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" />

        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<PublicHome />} />
          <Route path="/login" element={<Login />} />

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>

              <Route path="/dashboard" element={<Dashboard />} />

              <Route path="/faculty" element={<FacultyManagement />} />

              <Route path="/academic" element={<AcademicSessions />} />

              <Route
                path="/academic/semesters"
                element={<SemesterManagement />}
              />

              <Route path="/subjects" element={<SubjectManagement />} />

              <Route path="/admins" element={<AdminManagement />} />

              <Route path="/unauthorized" element={<Unauthorized />} />

              <Route
                path="/reports"
                element={
                  <div className="coming-soon">
                    Subject Reports – Coming Soon
                  </div>
                }
              />

              <Route
                path="/visibility"
                element={
                  <div className="coming-soon">
                    Portal Visibility – Coming Soon
                  </div>
                }
              />

              {/* Activity Logs Permission Route */}
              <Route element={<ProtectedRoute permission="logs.view" />}>
                <Route
                  path="/activity-logs"
                  element={<ActivityLogs />}
                />
              </Route>

              <Route
                path="/settings"
                element={
                  <div className="coming-soon">
                    Settings – Coming Soon
                  </div>
                }
              />

            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
