import { useEffect, useMemo, useState } from "react";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  BookOpen,
  FlaskConical,
  RefreshCw,
  X,
  Layers,
  Leaf,
  Flower2,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getAcademicSessionsForSemester,
  getSemesters,
  createSemester,
  updateSemester,
  updateSemesterVisibility,
  deleteSemester,
} from "../../services/semesterService";

const emptyForm = {
  academic_session_id: "",
  semester_number: "1",
  semester_name: "Semester 1",
  display_order: 1,
};

const getTerm = (number) => (Number(number) % 2 === 1 ? "autumn" : "spring");

const SemesterManagement = () => {
  const [sessions, setSessions] = useState([]);
  const [semesters, setSemesters] = useState([]);

  const [activeTerm, setActiveTerm] = useState("autumn");
  const [selectedSession, setSelectedSession] = useState("all");

  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("all");

  const [form, setForm] = useState(emptyForm);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  // Load data.
  const loadData = async () => {
    try {
      setLoading(true);

      const [sessionData, semesterData] = await Promise.all([
        getAcademicSessionsForSemester(),
        getSemesters(),
      ]);

      setSessions(sessionData);
      setSemesters(semesterData);
    } catch (error) {
      toast.error(error.message || "Unable to load semester data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter semesters by term, session, search and visibility.
  const filteredSemesters = useMemo(() => {
    return semesters.filter((semester) => {
      const matchesTerm = semester.semester_term === activeTerm;

      const matchesSession =
        selectedSession === "all" ||
        semester.academic_session_id === selectedSession;

      const matchesSearch =
        semester.semester_name
          .toLowerCase()
          .includes(search.trim().toLowerCase()) ||
        semester.academic_sessions?.session_name
          ?.toLowerCase()
          .includes(search.trim().toLowerCase());

      const matchesVisibility =
        visibilityFilter === "all" ||
        (visibilityFilter === "visible" && semester.is_visible) ||
        (visibilityFilter === "hidden" && !semester.is_visible);

      return (
        matchesTerm && matchesSession && matchesSearch && matchesVisibility
      );
    });
  }, [semesters, activeTerm, selectedSession, search, visibilityFilter]);

  const autumnCount = semesters.filter(
    (item) => item.semester_term === "autumn",
  ).length;

  const springCount = semesters.filter(
    (item) => item.semester_term === "spring",
  ).length;

  const visibleCount = semesters.filter((item) => item.is_visible).length;

  // Open create modal.
  const openCreateModal = () => {
    if (sessions.length === 0) {
      toast.error("Create an academic session first.");
      return;
    }

    const firstActive = sessions.find((item) => item.is_active);

    const defaultNumber = activeTerm === "autumn" ? 1 : 2;

    setEditingId(null);

    setForm({
      academic_session_id:
        selectedSession !== "all"
          ? selectedSession
          : firstActive?.id || sessions[0].id,

      semester_number: String(defaultNumber),
      semester_name: `Semester ${defaultNumber}`,
      display_order: defaultNumber,
    });

    setModalOpen(true);
  };

  // Open edit modal.
  const openEditModal = (semester) => {
    setEditingId(semester.id);

    setForm({
      academic_session_id: semester.academic_session_id,
      semester_number: String(semester.semester_number),
      semester_name: semester.semester_name,
      display_order: semester.display_order,
    });

    setModalOpen(true);
  };

  // Automatically calculate term from semester number.
  const handleNumberChange = (value) => {
    const number = Number(value);

    if (!number) return;

    setForm((previous) => ({
      ...previous,
      semester_number: value,
      semester_name: `Semester ${number}`,
      display_order: number,
    }));
  };

  // Save semester.
  const handleSubmit = async (event) => {
    event.preventDefault();

    const number = Number(form.semester_number);

    if (!form.academic_session_id) {
      toast.error("Select an academic session.");
      return;
    }

    if (!Number.isInteger(number) || number < 1 || number > 8) {
      toast.error("Semester number must be between 1 and 8.");
      return;
    }

    if (getTerm(number) !== activeTerm) {
      toast.error("Semester number does not match the selected term.");
      return;
    }

    if (!form.semester_name.trim()) {
      toast.error("Enter a semester name.");
      return;
    }

    const payload = {
      academic_session_id: form.academic_session_id,
      semester_number: number,
      semester_name: form.semester_name.trim(),
      display_order: Number(form.display_order) || number,
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateSemester(editingId, payload);
        toast.success("Semester updated successfully.");
      } else {
        await createSemester({
          ...payload,
          is_visible: false,
        });

        toast.success("Semester created with Theory and Practical sessions.");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadData();
    } catch (error) {
      if (error.code === "23505") {
        toast.error("This semester already exists in this academic session.");
      } else {
        toast.error(error.message || "Unable to save semester.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Change visibility.
  const handleVisibility = async (semester) => {
    try {
      setActionId(semester.id);

      await updateSemesterVisibility(semester.id, !semester.is_visible);

      toast.success(
        semester.is_visible
          ? "Semester hidden from faculty."
          : "Semester visible to faculty.",
      );

      await loadData();
    } catch (error) {
      toast.error(error.message || "Unable to update visibility.");
    } finally {
      setActionId(null);
    }
  };

  // Delete semester.
  const handleDelete = async (semester) => {
    const confirmed = window.confirm(
      `Delete ${semester.semester_name} from ${semester.academic_sessions?.session_name}?`,
    );

    if (!confirmed) return;

    try {
      setActionId(semester.id);

      await deleteSemester(semester.id);

      toast.success("Semester deleted successfully.");

      await loadData();
    } catch (error) {
      toast.error(
        "Deletion blocked. Existing subjects or faculty selections may depend on this semester.",
      );
    } finally {
      setActionId(null);
    }
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  return (
    <div className="semester-page">
      {/* PAGE HEADING */}

      <div className="page-heading">
        <div>
          <h2>Semester Management</h2>
          <p>Manage Autumn and Spring semesters independently.</p>
        </div>

        <button className="primary-action-button" onClick={openCreateModal}>
          <Plus size={18} />
          Add Semester
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="academic-summary-grid">
        <div className="academic-summary-card">
          <div className="academic-summary-icon blue">
            <Layers size={22} />
          </div>

          <div>
            <span>Total Semesters</span>
            <h3>{semesters.length}</h3>
          </div>
        </div>

        <div className="academic-summary-card">
          <div className="academic-summary-icon green">
            <Eye size={22} />
          </div>

          <div>
            <span>Visible Semesters</span>
            <h3>{visibleCount}</h3>
          </div>
        </div>

        <div className="academic-summary-card">
          <div className="academic-summary-icon orange">
            <EyeOff size={22} />
          </div>

          <div>
            <span>Hidden Semesters</span>
            <h3>{semesters.length - visibleCount}</h3>
          </div>
        </div>
      </div>

      {/* AUTUMN / SPRING TABS */}

      <div className="semester-term-tabs">
        <button
          className={`semester-term-tab autumn ${
            activeTerm === "autumn" ? "selected" : ""
          }`}
          onClick={() => {
            setActiveTerm("autumn");
            setSearch("");
            setVisibilityFilter("all");
          }}
        >
          <Leaf size={21} />

          <div>
            <strong>Autumn Semester</strong>
            <span>Odd semesters · {autumnCount} semesters</span>
          </div>
        </button>

        <button
          className={`semester-term-tab spring ${
            activeTerm === "spring" ? "selected" : ""
          }`}
          onClick={() => {
            setActiveTerm("spring");
            setSearch("");
            setVisibilityFilter("all");
          }}
        >
          <Flower2 size={21} />

          <div>
            <strong>Spring Semester</strong>
            <span>Even semesters · {springCount} semesters</span>
          </div>
        </button>
      </div>

      {/* SEMESTER TABLE */}

      <div className="academic-table-panel">
        <div className="academic-toolbar">
          <div>
            <h4>
              {activeTerm === "autumn"
                ? "Autumn Semester List"
                : "Spring Semester List"}
            </h4>

            <p>
              {activeTerm === "autumn"
                ? "Odd semester management."
                : "Even semester management."}
            </p>
          </div>

          <button
            className="table-refresh-button"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "spin" : ""} />
            Refresh
          </button>
        </div>

        {/* FILTERS */}

        <div className="academic-filters">
          <div className="academic-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search semester or session..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={selectedSession}
            onChange={(event) => setSelectedSession(event.target.value)}
          >
            <option value="all">All Academic Sessions</option>

            {sessions.map((session) => (
              <option key={session.id} value={session.id}>
                {session.session_name}
              </option>
            ))}
          </select>

          <select
            value={visibilityFilter}
            onChange={(event) => setVisibilityFilter(event.target.value)}
          >
            <option value="all">All Visibility</option>
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>

        {/* TABLE */}

        <div className="table-responsive">
          <table className="academic-table">
            <thead>
              <tr>
                <th>SL NO.</th>
                <th>SEMESTER</th>
                <th>ACADEMIC SESSION</th>
                <th>THEORY</th>
                <th>PRACTICAL</th>
                <th>VISIBILITY</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="table-message">
                    Loading semesters...
                  </td>
                </tr>
              ) : filteredSemesters.length === 0 ? (
                <tr>
                  <td colSpan="7" className="table-message">
                    No {activeTerm} semesters found.
                  </td>
                </tr>
              ) : (
                filteredSemesters.map((semester, index) => {
                  const theory = semester.semester_sessions?.find(
                    (item) => item.session_type === "theory",
                  );

                  const practical = semester.semester_sessions?.find(
                    (item) => item.session_type === "practical",
                  );

                  return (
                    <tr key={semester.id}>
                      <td>{index + 1}</td>

                      <td>
                        <strong className="session-name">
                          {semester.semester_name}
                        </strong>

                        <span className={`term-label ${activeTerm}`}>
                          {activeTerm.toUpperCase()}
                        </span>
                      </td>

                      <td>{semester.academic_sessions?.session_name || "-"}</td>

                      <td>
                        <span className="semester-type theory">
                          <BookOpen size={13} />
                          {theory ? "Created" : "Missing"}
                        </span>
                      </td>

                      <td>
                        <span className="semester-type practical">
                          <FlaskConical size={13} />
                          {practical ? "Created" : "Missing"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`session-status ${
                            semester.is_visible ? "active" : "inactive"
                          }`}
                        >
                          {semester.is_visible ? "Visible" : "Hidden"}
                        </span>
                      </td>

                      <td>
                        <div className="table-action-buttons">
                          <button
                            className="edit-action"
                            title="Edit semester"
                            onClick={() => openEditModal(semester)}
                            disabled={actionId === semester.id}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            className="status-action"
                            title="Change visibility"
                            onClick={() => handleVisibility(semester)}
                            disabled={actionId === semester.id}
                          >
                            {semester.is_visible ? (
                              <EyeOff size={15} />
                            ) : (
                              <Eye size={15} />
                            )}
                          </button>

                          <button
                            className="delete-action"
                            title="Delete semester"
                            onClick={() => handleDelete(semester)}
                            disabled={actionId === semester.id}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="academic-table-footer">
          Showing {filteredSemesters.length} of {semesters.length} semesters
        </div>
      </div>

      {/* CREATE / EDIT MODAL */}

      {modalOpen && (
        <div
          className="academic-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="academic-modal">
            <div className="academic-modal-header">
              <div>
                <h4>{editingId ? "Edit Semester" : "Create Semester"}</h4>

                <p>Configure semester details and academic term.</p>
              </div>

              <button
                className="modal-close-button"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="academic-form-group">
                <label>Academic Session *</label>

                <select
                  className="form-select"
                  value={form.academic_session_id}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      academic_session_id: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select Academic Session</option>

                  {sessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.session_name}
                      {session.is_active ? " (Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="academic-form-group">
                <label>Academic Term</label>

                <div className={`semester-term-preview ${activeTerm}`}>
                  {activeTerm === "autumn" ? (
                    <Leaf size={19} />
                  ) : (
                    <Flower2 size={19} />
                  )}

                  <strong>
                    {activeTerm === "autumn"
                      ? "Autumn Semester"
                      : "Spring Semester"}
                  </strong>

                  <span>
                    {activeTerm === "autumn"
                      ? "Odd semesters"
                      : "Even semesters"}
                  </span>
                </div>
              </div>

              <div className="academic-form-group">
                <label>Semester Number *</label>

                <select
                  className="form-select"
                  value={form.semester_number}
                  onChange={(event) => handleNumberChange(event.target.value)}
                  required
                >
                  {(activeTerm === "autumn" ? [1, 3, 5, 7] : [2, 4, 6, 8]).map(
                    (number) => (
                      <option key={number} value={number}>
                        Semester {number}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div className="academic-form-group">
                <label>Semester Display Name *</label>

                <input
                  type="text"
                  value={form.semester_name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      semester_name: event.target.value,
                    })
                  }
                  placeholder="Example: Semester 1"
                  required
                />
              </div>

              <div className="academic-form-group">
                <label>Display Order</label>

                <input
                  type="number"
                  min="1"
                  value={form.display_order}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      display_order: event.target.value,
                    })
                  }
                />
              </div>

              {!editingId && (
                <div className="semester-session-preview">
                  <div>
                    <BookOpen size={19} />
                    <span>Theory Session</span>
                    <strong>Automatically created</strong>
                  </div>

                  <div>
                    <FlaskConical size={19} />
                    <span>Practical Session</span>
                    <strong>Automatically created</strong>
                  </div>
                </div>
              )}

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
                      ? "Update Semester"
                      : "Create Semester"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SemesterManagement;
