
import { supabase } from "./supabase";

export const testSupabaseConnection = async () => {
  try {
    const { error } = await supabase
      .from("academic_sessions")
      .select("id")
      .limit(1);

    if (error) {
      throw error;
    }

    console.log("Supabase connection successful!");
    return true;

  } catch (error) {
    console.error("Supabase connection failed:", error.message);
    return false;
  }
};
