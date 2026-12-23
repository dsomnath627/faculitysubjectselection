
import { supabase } from "./supabase";

// Admin login
export const adminLogin = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  // Fetch authenticated user's profile
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single();

  if (profileError) {
    await supabase.auth.signOut();
    throw new Error("Administrator profile not found or access denied.");
  }

  // Only administrators can enter the Admin Portal
  if (
    !["super_admin", "sub_admin"].includes(profile.role) ||
    profile.account_status !== "active"
  ) {
    await supabase.auth.signOut();
    throw new Error("You are not authorized to access the Admin Portal.");
  }

  return {
    user: data.user,
    profile,
  };
};

// Logout
export const adminLogout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
};

// Get current session
export const getCurrentSession = async () => {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
};
