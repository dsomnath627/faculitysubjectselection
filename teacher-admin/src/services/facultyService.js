import { supabase } from "./supabase";

// ========================================
// GET ALL FACULTY
// ========================================

export const getFacultyMembers = async () => {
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
    .eq("role", "faculty")
    .order("full_name", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ========================================
// GET SINGLE FACULTY
// ========================================

export const getFacultyById = async (facultyId) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", facultyId)
    .eq("role", "faculty")
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// UPDATE FACULTY INFORMATION
// ========================================

export const updateFaculty = async (facultyId, payload) => {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: payload.full_name.trim(),
      employee_id: payload.employee_id.trim(),
      department: payload.department.trim(),
      designation: payload.designation.trim(),
    })
    .eq("id", facultyId)
    .eq("role", "faculty")
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// UPDATE FACULTY ACCOUNT STATUS
// ========================================

export const updateFacultyStatus = async (facultyId, status) => {
  if (!["active", "inactive"].includes(status)) {
    throw new Error("Invalid faculty account status.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      account_status: status,
    })
    .eq("id", facultyId)
    .eq("role", "faculty")
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ========================================
// SEARCH FACULTY
// ========================================

export const searchFaculty = async (searchText) => {
  const search = searchText.trim();

  if (!search) {
    return getFacultyMembers();
  }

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
      account_status
    `,
    )
    .eq("role", "faculty")
    .or(
      `full_name.ilike.%${search}%,email.ilike.%${search}%,employee_id.ilike.%${search}%`,
    )
    .order("full_name", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ========================================
// CREATE FACULTY ACCOUNT
// ========================================

// export const createFaculty = async (payload) => {
//   const { data, error } = await supabase.functions.invoke(
//     "create-faculty",
//     {
//       body: {
//         full_name: payload.full_name,
//         email: payload.email,
//         employee_id: payload.employee_id,
//         department: payload.department,
//         designation: payload.designation,
//         password: payload.password,
//       },
//     }
//   );

//   if (error) {
//     throw new Error(
//       error.message || "Faculty account creation failed."
//     );
//   }

//   if (data?.error) {
//     throw new Error(data.error);
//   }

//   return data;
// };

export const createFaculty = async (payload) => {
  const { data, error } = await supabase.functions.invoke("create-faculty", {
    body: {
      full_name: payload.full_name,
      email: payload.email,
      employee_id: payload.employee_id,
      department: payload.department,
      designation: payload.designation,
      password: payload.password,
    },
  });

  if (error) {
    let errorMessage = error.message;

    // Read the actual response from the Edge Function.
    if (error.context) {
      try {
        const response = error.context;

        if (typeof response.json === "function") {
          const errorData = await response.json();

          errorMessage = errorData.error || errorData.message || errorMessage;
        }
      } catch (parseError) {
        console.error("Could not parse Edge Function error:", parseError);
      }
    }

    console.error("Faculty Edge Function error:", error);
    throw new Error(errorMessage);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
};
