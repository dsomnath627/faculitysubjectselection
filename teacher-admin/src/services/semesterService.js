
import { supabase } from "./supabase";

// Fetch academic sessions.
export const getAcademicSessionsForSemester = async () => {
  const { data, error } = await supabase
    .from("academic_sessions")
    .select("id, session_name, is_active")
    .order("session_name", { ascending: false });

  if (error) throw error;

  return data || [];
};

// Fetch semesters with Theory and Practical sessions.
export const getSemesters = async () => {
  const { data, error } = await supabase
    .from("semesters")
    .select(`
      id,
      academic_session_id,
      semester_number,
      semester_name,
      semester_term,
      is_visible,
      display_order,
      academic_sessions (
        session_name
      ),
      semester_sessions (
        id,
        session_type,
        is_visible,
        selection_open
      )
    `)
    .order("display_order", { ascending: true });

  if (error) throw error;

  return data || [];
};

// Create semester.
// Database trigger automatically creates Theory and Practical.
export const createSemester = async (semesterData) => {
  const { data, error } = await supabase
    .from("semesters")
    .insert([semesterData])
    .select()
    .single();

  if (error) throw error;

  return data;
};

// Update semester.
export const updateSemester = async (id, semesterData) => {
  const { data, error } = await supabase
    .from("semesters")
    .update(semesterData)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// Change semester visibility.
export const updateSemesterVisibility = async (id, isVisible) => {
  const { data, error } = await supabase
    .from("semesters")
    .update({ is_visible: isVisible })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// Delete semester.
export const deleteSemester = async (id) => {
  const { error } = await supabase
    .from("semesters")
    .delete()
    .eq("id", id);

  if (error) throw error;

  return true;
};
