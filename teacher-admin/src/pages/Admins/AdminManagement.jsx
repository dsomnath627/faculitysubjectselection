import "./AdminManagement.css";
import { useEffect, useMemo, useState } from "react";

import {
  ShieldCheck,
  Users,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  Plus,
  Edit,
  X,
  Save,
  Settings,
  Lock,
  CheckSquare,
  Square,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getAdminMembers,
  getAdminPermissions,
  updateAdmin,
  updateAdminStatus,
  saveAdminPermissions,
  createAdmin,
} from "../../services/adminService";

// ========================================
// PERMISSION CONFIGURATION
// Keys must match AuthContext and Sidebar.
// ========================================

const permissionGroups = [
  {
    title: "Dashboard",
    items: [
      {
        key: "dashboard.view",
        label: "View Dashboard",
        description: "Access the administration dashboard.",
      },
    ],
  },
  {
    title: "Faculty Management",
    items: [
      {
        key: "faculty.manage",
        label: "Manage Faculty",
        description: "View and manage faculty accounts.",
      },
    ],
  },
  {
    title: "Academic Management",
    items: [
      {
        key: "academic.manage",
        label: "Manage Academic Sessions and Semesters",
        description: "Create and update academic sessions and semesters.",
      },
    ],
  },
  {
    title: "Subject Management",
    items: [
      {
        key: "subjects.manage",
        label: "Manage Subjects",
        description: "Create, edit and manage theory and practical subjects.",
      },
    ],
  },
  {
    title: "Admin Management",
    items: [
      {
        key: "admins.manage",
        label: "Manage Administrators",
        description: "Access administrator management and permissions.",
      },
    ],
  },
  {
    title: "Reports",
    items: [
      {
        key: "reports.view",
        label: "View Subject Reports",
        description: "Access faculty subject selection reports.",
      },
    ],
  },
  {
    title: "Portal Settings",
    items: [
      {
        key: "settings.manage",
        label: "Manage Portal Settings",
        description: "Manage portal configuration and visibility.",
      },
    ],
  },
  {
    title: "Activity Logs",
    items: [
      {
        key: "logs.view",
        label: "View Activity Logs",
        description: "View administrative activity records.",
      },
    ],
  },
];

const allPermissionKeys = permissionGroups.flatMap((group) =>
  group.items.map((item) => item.key),
);

const emptyForm = {
  full_name: "",
  employee_id: "",
  department: "",
  designation: "",
};

const emptyCreateForm = {
  full_name: "",
  email: "",
  employee_id: "",
  department: "",
  designation: "",
};

function AdminManagement() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  const [selectedAdmin, setSelectedAdmin] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [permissions, setPermissions] = useState({});

  // ========================================
  // LOAD ADMINS
  // ========================================

  const loadAdmins = async () => {
    try {
      setLoading(true);
      const data = await getAdminMembers();
      setAdmins(data || []);
    } catch (error) {
      console.error("Load Admin Error:", error);
      toast.error(error.message || "Unable to load admins.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  // ========================================
  // STATISTICS
  // ========================================

  const superAdmins = admins.filter(
    (admin) => admin.role === "super_admin",
  ).length;

  const subAdmins = admins.filter((admin) => admin.role === "sub_admin").length;

  const activeAdmins = admins.filter(
    (admin) => admin.account_status === "active",
  ).length;

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredAdmins = useMemo(() => {
    const query = search.toLowerCase().trim();

    return admins.filter((admin) => {
      const matchesSearch =
        !query ||
        admin.full_name?.toLowerCase().includes(query) ||
        admin.email?.toLowerCase().includes(query) ||
        admin.employee_id?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || admin.account_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [admins, search, statusFilter]);

  // ========================================
  // CREATE SUB ADMIN
  // ========================================

  const openCreateModal = () => {
    setCreateForm(emptyCreateForm);
    setShowCreateModal(true);
  };

  const handleCreateAdmin = async (event) => {
    event.preventDefault();

    if (saving) return;

    const payload = {
      full_name: createForm.full_name.trim(),
      email: createForm.email.trim().toLowerCase(),
      employee_id: createForm.employee_id.trim(),
      department: createForm.department.trim(),
      designation: createForm.designation.trim(),
    };

    if (Object.values(payload).some((value) => !value)) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setSaving(true);

      const result = await createAdmin(payload);

      toast.success(
        result.message || "Sub Admin invitation sent successfully.",
      );

      setShowCreateModal(false);
      setCreateForm(emptyCreateForm);

      await loadAdmins();
    } catch (error) {
      console.error("Create Admin Error:", error);
      toast.error(error.message || "Unable to create Sub Admin.");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // EDIT ADMIN
  // ========================================

  const openEditModal = (admin) => {
    setSelectedAdmin(admin);

    setForm({
      full_name: admin.full_name || "",
      employee_id: admin.employee_id || "",
      department: admin.department || "",
      designation: admin.designation || "",
    });

    setShowModal(true);
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();

    if (!selectedAdmin || saving) return;

    try {
      setSaving(true);

      await updateAdmin(selectedAdmin.id, form);

      toast.success("Admin information updated.");

      setShowModal(false);
      setSelectedAdmin(null);

      await loadAdmins();
    } catch (error) {
      console.error("Update Admin Error:", error);
      toast.error(error.message || "Admin update failed.");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // ACTIVATE / DEACTIVATE
  // ========================================

  const toggleStatus = async (admin) => {
    if (admin.role === "super_admin") {
      toast.error("Super Admin status cannot be changed here.");
      return;
    }

    const nextStatus =
      admin.account_status === "active" ? "inactive" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus === "active" ? "activate" : "deactivate"
      } ${admin.full_name}?`,
    );

    if (!confirmed) return;

    try {
      setSaving(true);

      await updateAdminStatus(admin.id, nextStatus);

      toast.success(`Admin account ${nextStatus}.`);

      await loadAdmins();
    } catch (error) {
      console.error("Status Update Error:", error);
      toast.error(error.message || "Status update failed.");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // PERMISSION MANAGEMENT
  // ========================================

  const openPermissionModal = async (admin) => {
    if (admin.role === "super_admin") {
      toast.error("Super Admin already has full access.");
      return;
    }

    try {
      setSelectedAdmin(admin);

      const existing = await getAdminPermissions(admin.id);

      const permissionState = {};

      allPermissionKeys.forEach((key) => {
        permissionState[key] = false;
      });

      existing.forEach((item) => {
        if (allPermissionKeys.includes(item.permission_key)) {
          permissionState[item.permission_key] = item.granted === true;
        }
      });

      setPermissions(permissionState);
      setShowPermissionModal(true);
    } catch (error) {
      console.error("Permission Load Error:", error);
      toast.error(error.message || "Unable to load permissions.");
    }
  };

  const togglePermission = (key) => {
    setPermissions((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const selectAllPermissions = () => {
    const updated = {};

    allPermissionKeys.forEach((key) => {
      updated[key] = true;
    });

    setPermissions(updated);
  };

  const clearAllPermissions = () => {
    const updated = {};

    allPermissionKeys.forEach((key) => {
      updated[key] = false;
    });

    setPermissions(updated);
  };

  const enabledPermissionCount = allPermissionKeys.filter(
    (key) => permissions[key] === true,
  ).length;

  const handleSavePermissions = async () => {
    if (!selectedAdmin || saving) return;

    try {
      setSaving(true);

      await saveAdminPermissions(selectedAdmin.id, permissions);

      toast.success("Permissions updated successfully.");

      setShowPermissionModal(false);
      setSelectedAdmin(null);
    } catch (error) {
      console.error("Permission Save Error:", error);
      toast.error(error.message || "Permission update failed.");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // REUSABLE FORM FIELDS
  // ========================================

  const renderFields = (values, setValues, fields) =>
    fields.map(([key, label]) => (
      <div className="form-group" key={key}>
        <label htmlFor={`admin-${key}`}>{label} *</label>

        <input
          id={`admin-${key}`}
          type={key === "email" ? "email" : "text"}
          value={values[key]}
          onChange={(event) =>
            setValues((previous) => ({
              ...previous,
              [key]: event.target.value,
            }))
          }
          placeholder={`Enter ${label}`}
          required
        />
      </div>
    ));

  const adminFields = [
    ["full_name", "Full Name"],
    ["email", "Email Address"],
    ["employee_id", "Employee ID"],
    ["department", "Department"],
    ["designation", "Designation"],
  ];

  const editFields = adminFields.filter(([key]) => key !== "email");

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="admin-management-page">
      {/* PAGE HEADER */}

      <div className="page-heading">
        <div>
          <h2>Admin Management</h2>
          <p>Manage administrators and their access permissions.</p>
        </div>

        <button type="button" className="primary-btn" onClick={openCreateModal}>
          <Plus size={18} />
          Add Sub Admin
        </button>
      </div>

      {/* STATISTICS */}

      <div className="semester-stats">
        <div className="semester-stat-card">
          <div className="stat-icon blue">
            <ShieldCheck size={21} />
          </div>
          <div>
            <span>Total Admins</span>
            <h3>{admins.length}</h3>
          </div>
        </div>

        <div className="semester-stat-card">
          <div className="stat-icon green">
            <UserCheck size={21} />
          </div>
          <div>
            <span>Active Admins</span>
            <h3>{activeAdmins}</h3>
          </div>
        </div>

        <div className="semester-stat-card">
          <div className="stat-icon orange">
            <Users size={21} />
          </div>
          <div>
            <span>Sub Admins</span>
            <h3>{subAdmins}</h3>
          </div>
        </div>
      </div>

      {/* ADMIN DIRECTORY */}

      <div className="semester-table-card">
        <div className="semester-table-heading">
          <div>
            <h3>Administrator Directory</h3>
            <p>
              Super Admins: {superAdmins} | Sub Admins: {subAdmins}
            </p>
          </div>

          <button
            type="button"
            className="refresh-btn"
            onClick={loadAdmins}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* SEARCH AND FILTER */}

        <div className="semester-filters">
          <div className="semester-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search name, email or employee ID..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* TABLE */}

        <div className="table-responsive">
          <table className="semester-table">
            <thead>
              <tr>
                <th>SL</th>
                <th>ADMINISTRATOR</th>
                <th>EMPLOYEE ID</th>
                <th>DEPARTMENT</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="empty-state">
                    Loading administrators...
                  </td>
                </tr>
              ) : filteredAdmins.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-state">
                    No administrators found.
                  </td>
                </tr>
              ) : (
                filteredAdmins.map((admin, index) => (
                  <tr key={admin.id}>
                    <td>{index + 1}</td>

                    <td>
                      <div className="faculty-name-cell">
                        <div className="faculty-avatar">
                          {admin.full_name?.charAt(0).toUpperCase() || "A"}
                        </div>

                        <div>
                          <strong>{admin.full_name}</strong>
                          <small>{admin.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>{admin.employee_id || "—"}</td>
                    <td>{admin.department || "—"}</td>

                    <td>
                      <span className="subject-category-badge">
                        {admin.role === "super_admin"
                          ? "Super Admin"
                          : "Sub Admin"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`visibility-badge ${
                          admin.account_status === "active"
                            ? "visible"
                            : "hidden"
                        }`}
                      >
                        {admin.account_status}
                      </span>
                    </td>

                    <td>
                      <div className="semester-actions">
                        {admin.role === "sub_admin" ? (
                          <>
                            <button
                              type="button"
                              className="edit-action"
                              title="Edit Admin"
                              onClick={() => openEditModal(admin)}
                            >
                              <Edit size={16} />
                            </button>

                            <button
                              type="button"
                              className="visibility-action"
                              title="Manage Permissions"
                              onClick={() => openPermissionModal(admin)}
                            >
                              <Settings size={16} />
                            </button>

                            <button
                              type="button"
                              className="delete-action"
                              title={
                                admin.account_status === "active"
                                  ? "Deactivate"
                                  : "Activate"
                              }
                              onClick={() => toggleStatus(admin)}
                              disabled={saving}
                            >
                              {admin.account_status === "active" ? (
                                <UserX size={16} />
                              ) : (
                                <UserCheck size={16} />
                              )}
                            </button>
                          </>
                        ) : (
                          <span className="admin-protected-label">
                            <Lock size={13} />
                            Protected
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="semester-table-footer">
          Showing {filteredAdmins.length} of {admins.length} administrators
        </div>
      </div>

      {/* CREATE SUB ADMIN MODAL */}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="semester-modal">
            <div className="modal-header">
              <div>
                <h3>Add New Sub Admin</h3>
                <p>Enter administrator details to send an invitation.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin}>
              <div className="form-grid">
                {renderFields(createForm, setCreateForm, adminFields)}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowCreateModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn" disabled={saving}>
                  <Plus size={16} />
                  {saving ? "Creating..." : "Create Sub Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ADMIN MODAL */}

      {showModal && (
        <div className="modal-overlay">
          <div className="semester-modal">
            <div className="modal-header">
              <div>
                <h3>Edit Administrator</h3>
                <p>Update Sub Admin information.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="form-grid">
                {renderFields(form, setForm, editFields)}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn" disabled={saving}>
                  <Save size={16} />
                  {saving ? "Saving..." : "Update Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PERMISSION MODAL */}

      {showPermissionModal && (
        <div className="modal-overlay">
          <div className="semester-modal admin-permission-modal">
            <div className="modal-header">
              <div>
                <h3>Admin Permissions</h3>
                <p>Configure access for {selectedAdmin?.full_name}.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowPermissionModal(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <div className="admin-permission-content">
              {/* PERMISSION SUMMARY */}

              <div className="permission-summary">
                <div>
                  <strong>
                    {enabledPermissionCount} / {allPermissionKeys.length}
                  </strong>
                  <small>Permissions enabled</small>
                </div>

                <div className="permission-bulk-actions">
                  <button
                    type="button"
                    onClick={selectAllPermissions}
                    disabled={saving}
                  >
                    <CheckSquare size={15} />
                    Select All
                  </button>

                  <button
                    type="button"
                    onClick={clearAllPermissions}
                    disabled={saving}
                  >
                    <Square size={15} />
                    Clear All
                  </button>
                </div>
              </div>

              {/* PERMISSION GROUPS */}

              {permissionGroups.map((group) => (
                <div className="admin-permission-group" key={group.title}>
                  <h4>{group.title}</h4>

                  {group.items.map((item) => (
                    <label className="admin-permission-item" key={item.key}>
                      <div>
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </div>

                      <input
                        type="checkbox"
                        checked={Boolean(permissions[item.key])}
                        onChange={() => togglePermission(item.key)}
                        disabled={saving}
                      />
                    </label>
                  ))}
                </div>
              ))}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setShowPermissionModal(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="primary-btn"
                onClick={handleSavePermissions}
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Permissions"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminManagement;
