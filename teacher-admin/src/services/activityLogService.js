import { supabase } from "./supabase";

export const logActivity = async ({
  action,
  entity_type,
  entity_id = null,
  details = {},
}) => {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      throw new Error("Administrator is not authenticated.");
    }

    const { error } = await supabase
      .from("activity_logs")
      .insert({
        actor_id: user.id,
        action,
        entity_type,
        entity_id,
        details,
      });

    if (error) throw error;

    return true;
  } catch (error) {
    console.error("Activity Logging Error:", error);
    return false;
  }
};