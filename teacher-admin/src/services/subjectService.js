import { supabase } from "./supabase";

// Allowed subject categories from Supabase CHECK constraint
export const SUBJECT_TYPES = [
  "core",
  "elective",
  "laboratory",
  "project",
  "other",
];

// ========================================
// GET THEORY AND PRACTICAL SEMESTER SESSIONS
// ========================================

export const getSemesterSessions = async () => {
  const { data, error } = await supabase
    .from("semester_sessions")
    .select(
      `
      id,
      semester_id,
      session_type,
      is_visible,
      selection_open,
      semesters (
        id,
        semester_number,
        semester_name,
        semester_term,
        academic_sessions (
          session_name
        )
      )
    `,
    )
    .order("display_order", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ========================================
// GET SUBJECTS
// ========================================

export const getSubjects = async (sessionId = null) => {
  let query = supabase
    .from("subjects")
    .select(
      `
      id,
      semester_session_id,
      subject_code,
      subject_name,
      subject_type,
      credits,
      description,
      is_visible,
      is_active,
      display_order,
      semester_sessions (
        id,
        session_type,
        semesters (
          id,
          semester_number,
          semester_name,
          semester_term,
          academic_sessions (
            session_name
          )
        )
      )
    `,
    )
    .order("display_order", { ascending: true });

  if (sessionId) {
    query = query.eq("semester_session_id", sessionId);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data || [];
};

// ========================================
// VALIDATE SUBJECT DATA
// ========================================

const validateSubjectData = (subjectData) => {
  if (!subjectData.semester_session_id) {
    throw new Error("Please select a semester session.");
  }

  if (!subjectData.subject_code?.trim()) {
    throw new Error("Subject code is required.");
  }

  if (!subjectData.subject_name?.trim()) {
    throw new Error("Subject name is required.");
  }

  if (!SUBJECT_TYPES.includes(subjectData.subject_type)) {
    throw new Error("Please select a valid subject category.");
  }

  if (
    subjectData.credits === "" ||
    subjectData.credits === null ||
    subjectData.credits === undefined ||
    !Number.isFinite(Number(subjectData.credits)) ||
    Number(subjectData.credits) < 0
  ) {
    throw new Error("Please enter valid credits.");
  }

  return {
    ...subjectData,
    subject_code: subjectData.subject_code.trim().toUpperCase(),
    subject_name: subjectData.subject_name.trim(),
    subject_type: subjectData.subject_type,
    credits: Number(subjectData.credits),
    description: subjectData.description?.trim() || null,
    display_order: Number(subjectData.display_order || 1),
    is_visible: Boolean(subjectData.is_visible),
    is_active: Boolean(subjectData.is_active),
  };
};

// ========================================
// CREATE SUBJECT
// ========================================

export const createSubject = async (subjectData) => {
  const validatedData = validateSubjectData(subjectData);

  const { data, error } = await supabase
    .from("subjects")
    .insert([validatedData])
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// UPDATE SUBJECT
// ========================================

export const updateSubject = async (subjectId, subjectData) => {
  if (!subjectId) {
    throw new Error("Subject ID is required.");
  }

  const validatedData = validateSubjectData(subjectData);

  const { data, error } = await supabase
    .from("subjects")
    .update(validatedData)
    .eq("id", subjectId)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// DELETE SUBJECT
// ========================================

export const deleteSubject = async (subjectId) => {
  if (!subjectId) {
    throw new Error("Subject ID is required.");
  }

  const { error } = await supabase
    .from("subjects")
    .delete()
    .eq("id", subjectId);

  if (error) throw error;

  return true;
};

// ========================================
// UPDATE SUBJECT VISIBILITY
// ========================================

export const updateSubjectVisibility = async (subjectId, isVisible) => {
  const { data, error } = await supabase
    .from("subjects")
    .update({ is_visible: Boolean(isVisible) })
    .eq("id", subjectId)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// UPDATE SUBJECT STATUS
// ========================================

export const updateSubjectStatus = async (subjectId, isActive) => {
  const { data, error } = await supabase
    .from("subjects")
    .update({ is_active: Boolean(isActive) })
    .eq("id", subjectId)
    .select()
    .single();

  if (error) throw error;

  return data;
};
