
import { supabase } from "./supabase";

// Get all academic sessions
export const getAcademicSessions = async () => {
  const { data, error } = await supabase
    .from("academic_sessions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
};

// Create academic session
export const createAcademicSession = async (sessionData) => {
  const { data, error } = await supabase
    .from("academic_sessions")
    .insert([sessionData])
    .select()
    .single();

  if (error) throw error;

  return data;
};

// Update academic session
export const updateAcademicSession = async (id, sessionData) => {
  const { data, error } = await supabase
    .from("academic_sessions")
    .update(sessionData)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// Activate or deactivate an academic session
export const updateAcademicSessionStatus = async (id, isActive) => {
  const { data, error } = await supabase
    .from("academic_sessions")
    .update({ is_active: isActive })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// Delete academic session
// Database RESTRICT prevents deleting sessions that contain semesters.
export const deleteAcademicSession = async (id) => {
  const { error } = await supabase
    .from("academic_sessions")
    .delete()
    .eq("id", id);

  if (error) throw error;

  return true;
};
