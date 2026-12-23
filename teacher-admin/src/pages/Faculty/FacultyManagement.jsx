import { useEffect, useMemo, useState } from "react";

import {
  Users,
  Plus,
  Search,
  RefreshCw,
  Edit,
  UserCheck,
  UserX,
  X,
  Mail,
  Building2,
  Briefcase,
  Eye,
  EyeOff,
  LockKeyhole,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getFacultyMembers,
  updateFaculty,
  updateFacultyStatus,
  createFaculty,
} from "../../services/facultyService";

const initialForm = {
  full_name: "",
  employee_id: "",
  email: "",
  department: "",
  designation: "",
  password: "",
};

function FacultyManagement() {
  const [faculty, setFaculty] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);

  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState(initialForm);

  // ========================================
  // LOAD FACULTY
  // ========================================

  const loadFaculty = async () => {
    try {
      setLoading(true);

      const data = await getFacultyMembers();

      setFaculty(data || []);
    } catch (error) {
      console.error("Faculty loading error:", error);
      toast.error(error.message || "Failed to load faculty.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFaculty();
  }, []);

  // ========================================
  // DEPARTMENTS
  // ========================================

  const departments = useMemo(() => {
    return [
      ...new Set(faculty.map((item) => item.department).filter(Boolean)),
    ].sort();
  }, [faculty]);

  // ========================================
  // STATISTICS
  // ========================================

  const activeCount = faculty.filter(
    (item) => item.account_status === "active",
  ).length;

  const inactiveCount = faculty.filter(
    (item) => item.account_status !== "active",
  ).length;

  // ========================================
  // FILTER FACULTY
  // ========================================

  const filteredFaculty = useMemo(() => {
    const query = search.toLowerCase().trim();

    return faculty.filter((item) => {
      const matchesSearch =
        !query ||
        item.full_name?.toLowerCase().includes(query) ||
        item.email?.toLowerCase().includes(query) ||
        item.employee_id?.toLowerCase().includes(query);

      const matchesDepartment =
        departmentFilter === "all" || item.department === departmentFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && item.account_status === "active") ||
        (statusFilter === "inactive" && item.account_status !== "active");

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [faculty, search, departmentFilter, statusFilter]);

  // ========================================
  // FORM UPDATE
  // ========================================

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // ========================================
  // OPEN ADD MODAL
  // ========================================

  const openAddModal = () => {
    setEditingFaculty(null);
    setForm(initialForm);
    setShowPassword(false);
    setShowModal(true);
  };

  // ========================================
  // OPEN EDIT MODAL
  // ========================================

  const openEditModal = (item) => {
    setEditingFaculty(item);

    setForm({
      full_name: item.full_name || "",
      employee_id: item.employee_id || "",
      email: item.email || "",
      department: item.department || "",
      designation: item.designation || "",
      password: "",
    });

    setShowPassword(false);
    setShowModal(true);
  };

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingFaculty(null);
    setForm(initialForm);
    setShowPassword(false);
  };

  // ========================================
  // SAVE FACULTY
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !form.full_name.trim() ||
      !form.employee_id.trim() ||
      !form.email.trim() ||
      !form.department.trim() ||
      !form.designation.trim()
    ) {
      toast.error("Please complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!editingFaculty && form.password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    try {
      setSaving(true);

      if (editingFaculty) {
        await updateFaculty(editingFaculty.id, {
          ...form,
          full_name: form.full_name,
          employee_id: form.employee_id,
          department: form.department,
          designation: form.designation,
        });

        toast.success("Faculty information updated.");
      } else {
        await createFaculty({
          full_name: form.full_name.trim(),
          email: form.email.trim().toLowerCase(),
          employee_id: form.employee_id.trim(),
          department: form.department.trim(),
          designation: form.designation.trim(),
          password: form.password,
        });

        toast.success("Faculty account created successfully.");
      }

      setShowModal(false);
      setEditingFaculty(null);
      setForm(initialForm);

      await loadFaculty();
    } catch (error) {
      console.error("Faculty save error:", error);

      toast.error(error.message || "Unable to save faculty information.");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // CHANGE ACCOUNT STATUS
  // ========================================

  const toggleStatus = async (item) => {
    const nextStatus = item.account_status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus === "active" ? "activate" : "deactivate"
      } ${item.full_name}'s account?`,
    );

    if (!confirmed) return;

    try {
      await updateFacultyStatus(item.id, nextStatus);

      toast.success(
        `Faculty account ${
          nextStatus === "active" ? "activated" : "deactivated"
        }.`,
      );

      await loadFaculty();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Status update failed.");
    }
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="faculty-page">
      {/* PAGE HEADER */}

      <div className="page-heading">
        <div>
          <h2>Faculty Management</h2>
          <p>Manage faculty profiles and account status.</p>
        </div>

        <button type="button" className="primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add Faculty
        </button>
      </div>

      {/* STATISTICS */}

      <div className="semester-stats">
        <div className="semester-stat-card">
          <div className="stat-icon blue">
            <Users size={21} />
          </div>

          <div>
            <span>Total Faculty</span>
            <h3>{faculty.length}</h3>
          </div>
        </div>

        <div className="semester-stat-card">
          <div className="stat-icon green">
            <UserCheck size={21} />
          </div>

          <div>
            <span>Active Faculty</span>
            <h3>{activeCount}</h3>
          </div>
        </div>

        <div className="semester-stat-card">
          <div className="stat-icon orange">
            <UserX size={21} />
          </div>

          <div>
            <span>Inactive Faculty</span>
            <h3>{inactiveCount}</h3>
          </div>
        </div>
      </div>

      {/* FACULTY DIRECTORY */}

      <div className="semester-table-card">
        <div className="semester-table-heading">
          <div>
            <h3>Faculty Directory</h3>
            <p>Registered faculty members</p>
          </div>

          <button
            type="button"
            className="refresh-btn"
            onClick={loadFaculty}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* FILTERS */}

        <div className="semester-filters">
          <div className="semester-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search name, email or employee ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <option value="all">All Departments</option>

            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* TABLE */}

        <div className="table-responsive">
          <table className="semester-table faculty-table">
            <thead>
              <tr>
                <th>SL</th>
                <th>FACULTY</th>
                <th>EMPLOYEE ID</th>
                <th>DEPARTMENT</th>
                <th>DESIGNATION</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="empty-state">
                    Loading faculty...
                  </td>
                </tr>
              ) : filteredFaculty.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-state">
                    No faculty members found.
                  </td>
                </tr>
              ) : (
                filteredFaculty.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>

                    <td>
                      <div className="faculty-name-cell">
                        <div className="faculty-avatar">
                          {item.full_name?.charAt(0).toUpperCase() || "F"}
                        </div>

                        <div>
                          <strong>{item.full_name}</strong>

                          <small>
                            <Mail size={12} />
                            {item.email}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>{item.employee_id || "—"}</td>

                    <td>
                      <span className="faculty-info">
                        <Building2 size={14} />
                        {item.department || "—"}
                      </span>
                    </td>

                    <td>
                      <span className="faculty-info">
                        <Briefcase size={14} />
                        {item.designation || "—"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`visibility-badge ${
                          item.account_status === "active"
                            ? "visible"
                            : "hidden"
                        }`}
                      >
                        {item.account_status === "active"
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="semester-actions">
                        <button
                          type="button"
                          className="edit-action"
                          title="Edit Faculty"
                          onClick={() => openEditModal(item)}
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          type="button"
                          className={
                            item.account_status === "active"
                              ? "delete-action"
                              : "visibility-action"
                          }
                          title={
                            item.account_status === "active"
                              ? "Deactivate"
                              : "Activate"
                          }
                          onClick={() => toggleStatus(item)}
                        >
                          {item.account_status === "active" ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="semester-table-footer">
          Showing {filteredFaculty.length} of {faculty.length} faculty members
        </div>
      </div>

      {/* ADD / EDIT FACULTY MODAL */}

      {showModal && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="semester-modal faculty-modal">
            <div className="modal-header">
              <div>
                <h3>
                  {editingFaculty
                    ? "Edit Faculty Information"
                    : "Add New Faculty"}
                </h3>

                <p>
                  {editingFaculty
                    ? "Update faculty profile details."
                    : "Enter faculty account information below."}
                </p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                {/* FULL NAME */}

                <div className="form-group full-width">
                  <label>Full Name *</label>

                  <input
                    type="text"
                    value={form.full_name}
                    onChange={(e) => updateField("full_name", e.target.value)}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                {/* EMPLOYEE ID */}

                <div className="form-group">
                  <label>Employee ID *</label>

                  <input
                    type="text"
                    value={form.employee_id}
                    onChange={(e) => updateField("employee_id", e.target.value)}
                    placeholder="Enter employee ID"
                    required
                  />
                </div>

                {/* EMAIL */}

                <div className="form-group">
                  <label>Email Address *</label>

                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="faculty@example.com"
                    required
                    disabled={Boolean(editingFaculty)}
                  />
                </div>

                {/* DEPARTMENT */}

                <div className="form-group">
                  <label>Department *</label>

                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => updateField("department", e.target.value)}
                    placeholder="e.g. CSE"
                    required
                  />
                </div>

                {/* DESIGNATION */}

                <div className="form-group">
                  <label>Designation *</label>

                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => updateField("designation", e.target.value)}
                    placeholder="e.g. Assistant Professor"
                    required
                  />
                </div>

                {/* PASSWORD - CREATE ONLY */}

                {!editingFaculty && (
                  <div className="form-group full-width">
                    <label>Initial Password *</label>

                    <div className="faculty-password-field">
                      <LockKeyhole size={17} />

                      <input
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={(e) =>
                          updateField("password", e.target.value)
                        }
                        placeholder="Minimum 8 characters"
                        minLength={8}
                        autoComplete="new-password"
                        required
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((previous) => !previous)}
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>

                    <small className="faculty-password-help">
                      Share the initial password securely with the faculty
                      member.
                    </small>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingFaculty
                      ? "Update Faculty"
                      : "Create Faculty Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyManagement;
