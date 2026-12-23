import { useEffect, useMemo, useState } from "react";

import {
  Plus,
  Search,
  Edit,
  Trash2,
  BookOpen,
  FlaskConical,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  RefreshCw,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getSemesterSessions,
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  updateSubjectVisibility,
  updateSubjectStatus,
} from "../../services/subjectService";

// ========================================
// SUBJECT CATEGORIES
// ========================================

const SUBJECT_CATEGORIES = [
  { value: "core", label: "Core" },
  { value: "elective", label: "Elective" },
  { value: "laboratory", label: "Laboratory" },
  { value: "project", label: "Project" },
  { value: "other", label: "Other" },
];

const initialForm = {
  semester_session_id: "",
  subject_code: "",
  subject_name: "",
  subject_type: "core",
  credits: "4",
  description: "",
  is_visible: false,
  is_active: true,
  display_order: 1,
};

function SubjectManagement() {
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedSession, setSelectedSession] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedType, setSelectedType] = useState("theory");

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);

  const [form, setForm] = useState(initialForm);

  // ========================================
  // LOAD DATA
  // ========================================

  const loadData = async () => {
    try {
      setLoading(true);

      const [sessionData, subjectData] = await Promise.all([
        getSemesterSessions(),
        getSubjects(),
      ]);

      setSessions(sessionData || []);
      setSubjects(subjectData || []);
    } catch (error) {
      console.error("Loading error:", error);
      toast.error(error.message || "Failed to load subjects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ========================================
  // ACADEMIC SESSION OPTIONS
  // ========================================

  const academicSessions = useMemo(() => {
    const map = new Map();

    sessions.forEach((item) => {
      const name = item.semesters?.academic_sessions?.session_name;

      if (name) {
        map.set(name, name);
      }
    });

    return [...map.values()].sort();
  }, [sessions]);

  // ========================================
  // SEMESTER OPTIONS
  // ========================================

  const semesterOptions = useMemo(() => {
    const map = new Map();

    sessions.forEach((item) => {
      const semester = item.semesters;

      if (!semester) return;

      const sessionName = semester.academic_sessions?.session_name;

      if (selectedSession && sessionName !== selectedSession) {
        return;
      }

      map.set(semester.id, {
        id: semester.id,
        name: semester.semester_name,
        number: semester.semester_number,
        term: semester.semester_term,
      });
    });

    return [...map.values()].sort((a, b) => a.number - b.number);
  }, [sessions, selectedSession]);

  // ========================================
  // CURRENT THEORY / PRACTICAL SESSION
  // ========================================

  const currentSession = sessions.find(
    (item) =>
      item.semester_id === selectedSemester &&
      item.session_type === selectedType,
  );

  // ========================================
  // FILTER SUBJECTS
  // ========================================

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      const semesterSession = subject.semester_sessions;
      const semester = semesterSession?.semesters;

      const matchesSession =
        !selectedSession ||
        semester?.academic_sessions?.session_name === selectedSession;

      const matchesSemester =
        !selectedSemester || semester?.id === selectedSemester;

      const matchesType = semesterSession?.session_type === selectedType;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        subject.subject_code?.toLowerCase().includes(searchText) ||
        subject.subject_name?.toLowerCase().includes(searchText);

      return matchesSession && matchesSemester && matchesType && matchesSearch;
    });
  }, [subjects, selectedSession, selectedSemester, selectedType, search]);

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
    if (!selectedSemester) {
      toast.error("Please select a semester first.");
      return;
    }

    if (!currentSession) {
      toast.error("Selected Theory/Practical session is missing.");
      return;
    }

    setEditingSubject(null);

    setForm({
      ...initialForm,
      semester_session_id: currentSession.id,
      subject_type: "core",
      display_order: filteredSubjects.length + 1,
    });

    setShowModal(true);
  };

  // ========================================
  // OPEN EDIT MODAL
  // ========================================

  const openEditModal = (subject) => {
    setEditingSubject(subject);

    setForm({
      semester_session_id: subject.semester_session_id,
      subject_code: subject.subject_code || "",
      subject_name: subject.subject_name || "",
      subject_type: subject.subject_type || "core",
      credits: String(subject.credits ?? 0),
      description: subject.description || "",
      is_visible: Boolean(subject.is_visible),
      is_active: Boolean(subject.is_active),
      display_order: subject.display_order || 1,
    });

    setShowModal(true);
  };

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingSubject(null);
    setForm(initialForm);
  };

  // ========================================
  // SAVE SUBJECT
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validCategories = SUBJECT_CATEGORIES.map(
      (category) => category.value,
    );

    if (!validCategories.includes(form.subject_type)) {
      toast.error("Please select a valid subject category.");
      return;
    }

    if (!form.subject_code.trim()) {
      toast.error("Subject code is required.");
      return;
    }

    if (!form.subject_name.trim()) {
      toast.error("Subject name is required.");
      return;
    }

    if (
      form.credits === "" ||
      !Number.isFinite(Number(form.credits)) ||
      Number(form.credits) < 0
    ) {
      toast.error("Please enter valid credits.");
      return;
    }

    if (!editingSubject && !currentSession) {
      toast.error("Please select a valid semester session.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        semester_session_id: editingSubject
          ? form.semester_session_id
          : currentSession.id,

        subject_code: form.subject_code.trim().toUpperCase(),
        subject_name: form.subject_name.trim(),

        // Database allows only these five categories.
        subject_type: form.subject_type,

        credits: Number(form.credits),
        description: form.description.trim() || null,
        is_visible: Boolean(form.is_visible),
        is_active: Boolean(form.is_active),
        display_order: Number(form.display_order || 1),
      };

      if (editingSubject) {
        await updateSubject(editingSubject.id, payload);
        toast.success("Subject updated successfully.");
      } else {
        await createSubject(payload);
        toast.success("Subject created successfully.");
      }

      setShowModal(false);
      setEditingSubject(null);
      setForm(initialForm);

      await loadData();
    } catch (error) {
      console.error("Subject save error:", error);
      toast.error(error.message || "Unable to save subject.");
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // DELETE SUBJECT
  // ========================================

  const handleDelete = async (subject) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${subject.subject_name}"?`,
    );

    if (!confirmed) return;

    try {
      await deleteSubject(subject.id);

      toast.success("Subject deleted successfully.");

      await loadData();
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Delete failed.");
    }
  };

  // ========================================
  // TOGGLE VISIBILITY
  // ========================================

  const toggleVisibility = async (subject) => {
    try {
      await updateSubjectVisibility(subject.id, !subject.is_visible);

      toast.success("Subject visibility updated.");

      await loadData();
    } catch (error) {
      toast.error(error.message || "Visibility update failed.");
    }
  };

  // ========================================
  // TOGGLE STATUS
  // ========================================

  const toggleStatus = async (subject) => {
    try {
      await updateSubjectStatus(subject.id, !subject.is_active);

      toast.success("Subject status updated.");

      await loadData();
    } catch (error) {
      toast.error(error.message || "Status update failed.");
    }
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="subject-page">
      {/* PAGE HEADER */}

      <div className="page-heading">
        <div>
          <h2>Subject Management</h2>
          <p>Manage theory and practical subjects by semester.</p>
        </div>

        <button type="button" className="primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          Add Subject
        </button>
      </div>

      {/* FILTER SECTION */}

      <div className="subject-filter-card">
        <div className="filter-item">
          <label>Academic Session</label>

          <select
            value={selectedSession}
            onChange={(e) => {
              setSelectedSession(e.target.value);
              setSelectedSemester("");
            }}
          >
            <option value="">All Sessions</option>

            {academicSessions.map((session) => (
              <option key={session} value={session}>
                {session}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label>Semester</label>

          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
          >
            <option value="">All Semesters</option>

            {semesterOptions.map((semester) => (
              <option key={semester.id} value={semester.id}>
                {semester.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item subject-search">
          <label>Search Subject</label>

          <div className="search-input">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search code or subject name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="refresh-btn"
          onClick={loadData}
          title="Refresh"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* THEORY / PRACTICAL TABS */}

      <div className="subject-tabs">
        <button
          type="button"
          className={selectedType === "theory" ? "active" : ""}
          onClick={() => setSelectedType("theory")}
        >
          <BookOpen size={17} />
          Theory
        </button>

        <button
          type="button"
          className={selectedType === "practical" ? "active" : ""}
          onClick={() => setSelectedType("practical")}
        >
          <FlaskConical size={17} />
          Practical
        </button>
      </div>

      {/* SUBJECT TABLE */}

      <div className="subject-table-card">
        {loading ? (
          <div className="loading-state">Loading subjects...</div>
        ) : (
          <div className="table-responsive">
            <table className="subject-table">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                  <th>Category</th>
                  <th>Credits</th>
                  <th>Status</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredSubjects.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="empty-state">
                      No subjects found. Add your first subject.
                    </td>
                  </tr>
                ) : (
                  filteredSubjects.map((subject, index) => {
                    const categoryLabel =
                      SUBJECT_CATEGORIES.find(
                        (category) => category.value === subject.subject_type,
                      )?.label || subject.subject_type;

                    return (
                      <tr key={subject.id}>
                        <td>{index + 1}</td>

                        <td>
                          <strong>{subject.subject_code}</strong>
                        </td>

                        <td>
                          <div className="subject-name-cell">
                            <strong>{subject.subject_name}</strong>

                            {subject.description && (
                              <small>{subject.description}</small>
                            )}
                          </div>
                        </td>

                        <td>
                          <span className="credit-badge">{categoryLabel}</span>
                        </td>

                        <td>
                          <span className="credit-badge">
                            {subject.credits} Credits
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className={`status-toggle ${
                              subject.is_active ? "active" : "inactive"
                            }`}
                            onClick={() => toggleStatus(subject)}
                          >
                            {subject.is_active ? (
                              <CheckCircle size={14} />
                            ) : (
                              <XCircle size={14} />
                            )}

                            {subject.is_active ? "Active" : "Inactive"}
                          </button>
                        </td>

                        <td>
                          <button
                            type="button"
                            className={`visibility-toggle ${
                              subject.is_visible ? "visible" : "hidden"
                            }`}
                            onClick={() => toggleVisibility(subject)}
                          >
                            {subject.is_visible ? (
                              <Eye size={14} />
                            ) : (
                              <EyeOff size={14} />
                            )}

                            {subject.is_visible ? "Visible" : "Hidden"}
                          </button>
                        </td>

                        <td>
                          <div className="action-buttons">
                            <button
                              type="button"
                              className="edit-action"
                              onClick={() => openEditModal(subject)}
                              title="Edit"
                            >
                              <Edit size={16} />
                            </button>

                            <button
                              type="button"
                              className="delete-action"
                              onClick={() => handleDelete(subject)}
                              title="Delete"
                            >
                              <Trash2 size={16} />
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
        )}
      </div>

      {/* ADD / EDIT MODAL */}

      {showModal && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="subject-modal">
            <div className="modal-header">
              <div>
                <h3>{editingSubject ? "Edit Subject" : "Add New Subject"}</h3>

                <p>Enter subject information below.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={closeModal}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                {/* SUBJECT CODE */}

                <div className="form-group">
                  <label>Subject Code *</label>

                  <input
                    type="text"
                    placeholder="Example: CS301"
                    value={form.subject_code}
                    onChange={(e) =>
                      updateField("subject_code", e.target.value)
                    }
                    required
                  />
                </div>

                {/* CREDITS */}

                <div className="form-group">
                  <label>Credits *</label>

                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="Enter credits"
                    value={form.credits}
                    onChange={(e) => updateField("credits", e.target.value)}
                    required
                  />
                </div>

                {/* SUBJECT NAME */}

                <div className="form-group full-width">
                  <label>Subject Name *</label>

                  <input
                    type="text"
                    placeholder="Enter subject name"
                    value={form.subject_name}
                    onChange={(e) =>
                      updateField("subject_name", e.target.value)
                    }
                    required
                  />
                </div>

                {/* SUBJECT CATEGORY */}

                <div className="form-group">
                  <label>Subject Category *</label>

                  <select
                    name="subject_type"
                    value={form.subject_type}
                    onChange={(e) =>
                      updateField("subject_type", e.target.value)
                    }
                    required
                  >
                    {SUBJECT_CATEGORIES.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* DISPLAY ORDER */}

                <div className="form-group">
                  <label>Display Order</label>

                  <input
                    type="number"
                    min="1"
                    value={form.display_order}
                    onChange={(e) =>
                      updateField("display_order", e.target.value)
                    }
                  />
                </div>

                {/* DESCRIPTION */}

                <div className="form-group full-width">
                  <label>Description</label>

                  <textarea
                    rows="3"
                    placeholder="Enter subject description..."
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                  />
                </div>

                {/* SUBJECT STATUS */}

                <div className="form-group">
                  <label>Subject Status</label>

                  <select
                    value={form.is_active ? "true" : "false"}
                    onChange={(e) =>
                      updateField("is_active", e.target.value === "true")
                    }
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>

                {/* VISIBILITY */}

                <div className="form-group">
                  <label>Visibility</label>

                  <select
                    value={form.is_visible ? "true" : "false"}
                    onChange={(e) =>
                      updateField("is_visible", e.target.value === "true")
                    }
                  >
                    <option value="false">Hidden</option>
                    <option value="true">Visible</option>
                  </select>
                </div>
              </div>

              {/* FOOTER */}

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
                    : editingSubject
                      ? "Update Subject"
                      : "Save Subject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SubjectManagement;
