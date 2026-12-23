
import { useEffect, useMemo, useState } from "react";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  CalendarDays,
  X,
  RefreshCw,
  CheckCircle,
  Power,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getAcademicSessions,
  createAcademicSession,
  updateAcademicSession,
  updateAcademicSessionStatus,
  deleteAcademicSession,
} from "../../services/academicService";

const emptyForm = {
  session_name: "",
  starts_on: "",
  ends_on: "",
  is_active: false,
};

const AcademicSessions = () => {
  const [sessions, setSessions] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const loadSessions = async () => {
    try {
      setLoading(true);

      const data = await getAcademicSessions();
      setSessions(data);
    } catch (error) {
      toast.error(error.message || "Unable to load academic sessions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const matchesSearch = session.session_name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && session.is_active) ||
        (statusFilter === "inactive" && !session.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [sessions, search, statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (session) => {
    setEditingId(session.id);

    setForm({
      session_name: session.session_name,
      starts_on: session.starts_on || "",
      ends_on: session.ends_on || "",
      is_active: session.is_active,
    });

    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const sessionName = form.session_name.trim();

    if (!sessionName) {
      toast.error("Enter an academic session name.");
      return;
    }

    if (
      form.starts_on &&
      form.ends_on &&
      form.ends_on < form.starts_on
    ) {
      toast.error("End date cannot be earlier than start date.");
      return;
    }

    const payload = {
      session_name: sessionName,
      starts_on: form.starts_on || null,
      ends_on: form.ends_on || null,
      is_active: form.is_active,
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateAcademicSession(editingId, payload);
        toast.success("Academic session updated.");
      } else {
        await createAcademicSession(payload);
        toast.success("Academic session created.");
      }

      setModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadSessions();
    } catch (error) {
      toast.error(error.message || "Unable to save academic session.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (session) => {
    try {
      setActionId(session.id);

      await updateAcademicSessionStatus(
        session.id,
        !session.is_active
      );

      toast.success(
        session.is_active
          ? "Academic session deactivated."
          : "Academic session activated."
      );

      await loadSessions();
    } catch (error) {
      toast.error(error.message || "Unable to update session status.");
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (session) => {
    const confirmed = window.confirm(
      `Delete academic session "${session.session_name}"?`
    );

    if (!confirmed) return;

    try {
      setActionId(session.id);

      await deleteAcademicSession(session.id);

      toast.success("Academic session deleted.");
      await loadSessions();
    } catch (error) {
      toast.error(
        "Cannot delete this session. It may contain semesters."
      );
    } finally {
      setActionId(null);
    }
  };

  const activeCount = sessions.filter(
    (session) => session.is_active
  ).length;

  return (
    <div className="academic-page">

      {/* Page heading */}
      <div className="page-heading">
        <div>
          <h2>Academic Sessions</h2>
          <p>
            Create and manage academic years for the Teacher Portal.
          </p>
        </div>

        <button
          className="primary-action-button"
          onClick={openCreateModal}
        >
          <Plus size={18} />
          Add Academic Session
        </button>
      </div>

      {/* Summary cards */}
      <div className="academic-summary-grid">

        <div className="academic-summary-card">
          <div className="academic-summary-icon blue">
            <CalendarDays size={22} />
          </div>

          <div>
            <span>Total Sessions</span>
            <h3>{sessions.length}</h3>
          </div>
        </div>

        <div className="academic-summary-card">
          <div className="academic-summary-icon green">
            <CheckCircle size={22} />
          </div>

          <div>
            <span>Active Sessions</span>
            <h3>{activeCount}</h3>
          </div>
        </div>

        <div className="academic-summary-card">
          <div className="academic-summary-icon orange">
            <Power size={22} />
          </div>

          <div>
            <span>Inactive Sessions</span>
            <h3>{sessions.length - activeCount}</h3>
          </div>
        </div>

      </div>

      {/* Search and filters */}
      <div className="academic-table-panel">

        <div className="academic-toolbar">
          <div>
            <h4>Academic Session List</h4>
            <p>Manage your institution's academic calendar.</p>
          </div>

          <button
            className="table-refresh-button"
            onClick={loadSessions}
            disabled={loading}
          >
            <RefreshCw
              size={15}
              className={loading ? "spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="academic-filters">

          <div className="academic-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search academic session..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Sessions</option>
            <option value="active">Active Sessions</option>
            <option value="inactive">Inactive Sessions</option>
          </select>

        </div>

        {/* Data table */}
        <div className="table-responsive">
          <table className="academic-table">

            <thead>
              <tr>
                <th>SL NO.</th>
                <th>ACADEMIC SESSION</th>
                <th>START DATE</th>
                <th>END DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="table-message">
                    Loading academic sessions...
                  </td>
                </tr>
              ) : filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="table-message">
                    No academic sessions found.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((session, index) => (
                  <tr key={session.id}>

                    <td>{index + 1}</td>

                    <td>
                      <strong className="session-name">
                        {session.session_name}
                      </strong>
                    </td>

                    <td>{session.starts_on || "Not specified"}</td>

                    <td>{session.ends_on || "Not specified"}</td>

                    <td>
                      <span
                        className={`session-status ${
                          session.is_active ? "active" : "inactive"
                        }`}
                      >
                        {session.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="table-action-buttons">

                        <button
                          className="edit-action"
                          title="Edit session"
                          onClick={() => openEditModal(session)}
                          disabled={actionId === session.id}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="status-action"
                          title={
                            session.is_active
                              ? "Deactivate session"
                              : "Activate session"
                          }
                          onClick={() => handleStatusChange(session)}
                          disabled={actionId === session.id}
                        >
                          <Power size={16} />
                        </button>

                        <button
                          className="delete-action"
                          title="Delete session"
                          onClick={() => handleDelete(session)}
                          disabled={actionId === session.id}
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>

        <div className="academic-table-footer">
          Showing {filteredSessions.length} of {sessions.length} sessions
        </div>

      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="academic-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="academic-modal">

            <div className="academic-modal-header">
              <div>
                <h4>
                  {editingId
                    ? "Edit Academic Session"
                    : "Create Academic Session"}
                </h4>

                <p>Enter the academic session details.</p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="modal-close-button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="academic-form-group">
                <label>Academic Session Name *</label>

                <input
                  type="text"
                  placeholder="Example: 2026-2027"
                  value={form.session_name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      session_name: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="academic-form-grid">

                <div className="academic-form-group">
                  <label>Start Date</label>

                  <input
                    type="date"
                    value={form.starts_on}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        starts_on: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="academic-form-group">
                  <label>End Date</label>

                  <input
                    type="date"
                    min={form.starts_on || undefined}
                    value={form.ends_on}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ends_on: e.target.value,
                      })
                    }
                  />
                </div>

              </div>

              <label className="academic-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      is_active: e.target.checked,
                    })
                  }
                />

                <span>Set this academic session as active</span>
              </label>

              <div className="academic-modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-action-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Session"
                    : "Create Session"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};

export default AcademicSessions;
