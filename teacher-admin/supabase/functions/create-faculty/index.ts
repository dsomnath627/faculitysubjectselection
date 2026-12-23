
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authorization = req.headers.get("Authorization");

    if (!authorization) {
      return jsonResponse({ error: "Authentication required." }, 401);
    }

    // Validate the requesting user's access token.
    const token = authorization.replace(/^Bearer\s+/i, "");

    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await adminClient.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: "Invalid admin session." }, 401);
    }

    // Verify admin profile.
    const { data: adminProfile, error: profileError } =
      await adminClient
        .from("profiles")
        .select("id, role, account_status")
        .eq("id", user.id)
        .single();

    // if (profileError || !adminProfile) {
    //   return jsonResponse({ error: "Admin profile not found." }, 403);
    // }

    if (profileError || !adminProfile) {
  console.error("Admin profile lookup failed:", {
    authUserId: user.id,
    authEmail: user.email,
    profileError: profileError?.message,
    profileData: adminProfile,
  });

  return jsonResponse(
    {
      error: "Admin profile not found.",
      debug: {
        authenticatedUserId: user.id,
        authenticatedEmail: user.email,
        databaseError: profileError?.message || null,
      },
    },
    403
  );
}

    if (
      adminProfile.account_status !== "active" ||
      !["super_admin", "sub_admin"].includes(adminProfile.role)
    ) {
      return jsonResponse({ error: "Admin access denied." }, 403);
    }

    // Super Admin has full access.
    // Sub Admin needs the manage_faculty permission.
    if (adminProfile.role !== "super_admin") {
      const { data: permission, error: permissionError } =
        await adminClient
          .from("admin_permissions")
          .select("granted")
          .eq("admin_id", user.id)
          .eq("permission_key", "manage_faculty")
          .maybeSingle();

      if (
        permissionError ||
        !permission ||
        permission.granted !== true
      ) {
        return jsonResponse(
          { error: "You do not have permission to create faculty accounts." },
          403
        );
      }
    }

    const body = await req.json();

    const {
      full_name,
      email,
      employee_id,
      department,
      designation,
      password,
    } = body;

    if (
      !full_name?.trim() ||
      !email?.trim() ||
      !employee_id?.trim() ||
      !department?.trim() ||
      !designation?.trim() ||
      !password
    ) {
      return jsonResponse(
        { error: "All faculty fields are required." },
        400
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (password.length < 8) {
      return jsonResponse(
        { error: "Password must contain at least 8 characters." },
        400
      );
    }

    // Check duplicate employee ID.
    const { data: existingEmployee } = await adminClient
      .from("profiles")
      .select("id")
      .eq("employee_id", employee_id.trim())
      .maybeSingle();

    if (existingEmployee) {
      return jsonResponse(
        { error: "Employee ID already exists." },
        409
      );
    }

    // Create authentication account.
    const {
      data: authData,
      error: createUserError,
    } = await adminClient.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: false,
      user_metadata: {
        full_name: full_name.trim(),
      },
    });

    if (createUserError || !authData.user) {
      return jsonResponse(
        {
          error: createUserError?.message ||
            "Unable to create faculty authentication account.",
        },
        400
      );
    }

    // Create faculty profile.
    const { error: insertError } = await adminClient
      .from("profiles")
      .insert({
        id: authData.user.id,
        full_name: full_name.trim(),
        email: normalizedEmail,
        employee_id: employee_id.trim(),
        department: department.trim(),
        designation: designation.trim(),
        role: "faculty",
        account_status: "active",
      });

    if (insertError) {
      // Roll back Auth account if profile creation fails.
      await adminClient.auth.admin.deleteUser(authData.user.id);

      return jsonResponse(
        { error: insertError.message },
        400
      );
    }

    return jsonResponse({
      success: true,
      message: "Faculty account created successfully.",
      faculty: {
        id: authData.user.id,
        full_name: full_name.trim(),
        email: normalizedEmail,
        employee_id: employee_id.trim(),
        department: department.trim(),
        designation: designation.trim(),
      },
    });

  } catch (error) {
    console.error("Create faculty error:", error);

    return jsonResponse(
      { error: "Internal server error." },
      500
    );
  }
});
