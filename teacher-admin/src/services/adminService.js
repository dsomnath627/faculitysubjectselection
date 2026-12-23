import { supabase } from "./supabase";

// ========================================
// GET ALL ADMIN ACCOUNTS
// ========================================

export const getAdminMembers = async () => {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      `
      id,
      full_name,
      email,
      employee_id,
      department,
      designation,
      role,
      account_status,
      created_at
    `,
    )
    .in("role", ["super_admin", "sub_admin"])
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
};

// ========================================
// GET ADMIN PERMISSIONS
// ========================================

export const getAdminPermissions = async (adminId) => {
  const { data, error } = await supabase
    .from("admin_permissions")
    .select("permission_key, granted")
    .eq("admin_id", adminId);

  if (error) throw error;

  return data || [];
};

// ========================================
// UPDATE ADMIN PROFILE
// ========================================

export const updateAdmin = async (adminId, payload) => {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: payload.full_name,
      employee_id: payload.employee_id,
      department: payload.department,
      designation: payload.designation,
    })
    .eq("id", adminId)
    .eq("role", "sub_admin")
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// UPDATE ADMIN STATUS
// ========================================

export const updateAdminStatus = async (adminId, status) => {
  if (!["active", "inactive"].includes(status)) {
    throw new Error("Invalid account status.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ account_status: status })
    .eq("id", adminId)
    .eq("role", "sub_admin")
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// SAVE ADMIN PERMISSIONS
// ========================================

export const saveAdminPermissions = async (adminId, permissions) => {
  const rows = Object.entries(permissions).map(([permission_key, granted]) => ({
    admin_id: adminId,
    permission_key,
    granted: Boolean(granted),
  }));

  const { error } = await supabase.from("admin_permissions").upsert(rows, {
    onConflict: "admin_id,permission_key",
  });

  if (error) throw error;

  return true;
};

// export const createAdmin = async (payload) => {
//   const { data, error } = await supabase.functions.invoke("create-admin", {
//     body: {
//       full_name: payload.full_name.trim(),
//       email: payload.email.trim().toLowerCase(),
//       employee_id: payload.employee_id.trim(),
//       department: payload.department.trim(),
//       designation: payload.designation.trim(),
//     },
//   });

//   if (error) {
//     throw new Error(
//       data?.error || error.message || "Unable to create Sub Admin.",
//     );
//   }

//   if (!data?.success) {
//     throw new Error(data?.error || "Sub Admin creation failed.");
//   }

//   return data;
// };

export const createAdmin = async (payload) => {
  const { data, error } = await supabase.functions.invoke("create-admin", {
    body: {
      full_name: payload.full_name.trim(),
      email: payload.email.trim().toLowerCase(),
      employee_id: payload.employee_id.trim(),
      department: payload.department.trim(),
      designation: payload.designation.trim(),
    },
  });

  if (error) {
    let errorMessage = error.message || "Unable to create Sub Admin.";

    // Read the actual response returned by the Edge Function.
    if (error.context instanceof Response) {
      try {
        const responseData = await error.context.clone().json();
        errorMessage = responseData.error || errorMessage;
      } catch {
        // Keep the original error message.
      }
    }

    console.error("Create Admin Function Error:", error);
    throw new Error(errorMessage);
  }

  if (!data?.success) {
    throw new Error(data?.error || "Sub Admin creation failed.");
  }

  return data;
};

export const getAdminPermissions = async (adminId) => {
  const { data, error } = await supabase
    .from("admin_permissions")
    .select("permission_key, granted")
    .eq("admin_id", adminId);

  if (error) {
    console.error("Get Admin Permissions Error:", error);
    throw error;
  }

  return data || [];
};

export const saveAdminPermissions = async (adminId, permissions) => {
  const rows = Object.entries(permissions).map(
    ([permission_key, granted]) => ({
      admin_id: adminId,
      permission_key,
      granted: Boolean(granted),
    })
  );

  const { error } = await supabase
    .from("admin_permissions")
    .upsert(rows, {
      onConflict: "admin_id,permission_key",
    });

  if (error) {
    console.error("Save Admin Permissions Error:", error);
    throw error;
  }

  return true;
};
