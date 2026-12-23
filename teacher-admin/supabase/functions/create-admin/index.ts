
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      { success: false, error: "Method not allowed." },
      405
    );
  }

  try {
    // -----------------------------------------
    // 1. SUPABASE ENVIRONMENT VARIABLES
    // -----------------------------------------

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error("Missing Supabase environment variables.");

      return jsonResponse(
        {
          success: false,
          error: "Supabase server configuration is incomplete.",
        },
        500
      );
    }

    // -----------------------------------------
    // 2. VERIFY ADMIN SESSION
    // -----------------------------------------

    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return jsonResponse(
        { success: false, error: "Unauthorized." },
        401
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: sessionError,
    } = await userClient.auth.getUser();

    if (sessionError || !user) {
      console.error("Session verification failed:", sessionError?.message);

      return jsonResponse(
        {
          success: false,
          error: "Invalid login session. Please log in again.",
        },
        401
      );
    }

    // -----------------------------------------
    // 3. VERIFY SUPER ADMIN PERMISSION
    // -----------------------------------------

    const { data: caller, error: callerError } = await userClient
      .from("profiles")
      .select("id, role, account_status")
      .eq("id", user.id)
      .single();

    if (
      callerError ||
      !caller ||
      caller.role !== "super_admin" ||
      caller.account_status !== "active"
    ) {
      console.error("Super Admin verification failed:", callerError?.message);

      return jsonResponse(
        {
          success: false,
          error: "Only an active Super Admin can create Sub Admins.",
        },
        403
      );
    }

    // -----------------------------------------
    // 4. VALIDATE INPUT
    // -----------------------------------------

    let body: Record<string, unknown>;

    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        { success: false, error: "Invalid JSON request." },
        400
      );
    }

    const full_name = String(body.full_name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const employee_id = String(body.employee_id ?? "").trim();
    const department = String(body.department ?? "").trim();
    const designation = String(body.designation ?? "").trim();

    if (
      !full_name ||
      !email ||
      !employee_id ||
      !department ||
      !designation
    ) {
      return jsonResponse(
        {
          success: false,
          error: "All fields are required.",
        },
        400
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid email address.",
        },
        400
      );
    }

    // -----------------------------------------
    // 5. INITIALIZE SERVICE ROLE CLIENT
    // -----------------------------------------

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // -----------------------------------------
    // 6. SEND SUB ADMIN INVITATION
    // -----------------------------------------

    console.log("Starting Sub Admin invitation:", email);

    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(email, {
        data: {
          full_name,
          employee_id,
          department,
          designation,
          role: "sub_admin",
        },
      });

    if (inviteError) {
      // Log detailed error in Supabase Edge Function logs.
      console.error("SUPABASE INVITATION FAILED:", {
        message: inviteError.message,
        status: inviteError.status,
        code: inviteError.code,
        name: inviteError.name,
      });

      // Return useful diagnostic information.
      return jsonResponse(
        {
          success: false,
          error: inviteError.message,
          code: inviteError.code ?? null,
          status: inviteError.status ?? null,
          stage: "email_invitation",
        },
        400
      );
    }

    if (!inviteData?.user) {
      console.error("Invitation returned no user.");

      return jsonResponse(
        {
          success: false,
          error: "Invitation was not completed. No user was returned.",
        },
        400
      );
    }

    const newUser = inviteData.user;

    console.log("Invitation successful. User ID:", newUser.id);

    // -----------------------------------------
    // 7. CREATE SUB ADMIN PROFILE
    // -----------------------------------------

    const { error: profileError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: newUser.id,
          full_name,
          email,
          employee_id,
          department,
          designation,
          role: "sub_admin",
          account_status: "active",
        },
        { onConflict: "id" }
      );

    if (profileError) {
      console.error("PROFILE CREATION FAILED:", {
        message: profileError.message,
        code: profileError.code,
        details: profileError.details,
        hint: profileError.hint,
      });

      // Roll back the Auth account if profile creation fails.
      const { error: deleteError } =
        await adminClient.auth.admin.deleteUser(newUser.id);

      if (deleteError) {
        console.error("AUTH ROLLBACK FAILED:", deleteError.message);
      }

      return jsonResponse(
        {
          success: false,
          error: `Profile creation failed: ${profileError.message}`,
          stage: "profile_creation",
        },
        500
      );
    }

    // -----------------------------------------
    // 8. SUCCESS RESPONSE
    // -----------------------------------------

    console.log("Sub Admin created successfully:", email);

    return jsonResponse({
      success: true,
      message: "Sub Admin invitation sent successfully.",
      admin: {
        id: newUser.id,
        full_name,
        email,
        employee_id,
        department,
        designation,
        role: "sub_admin",
        account_status: "active",
      },
    });

  } catch (error) {
    console.error("CREATE ADMIN UNEXPECTED ERROR:", error);

    return jsonResponse(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Internal server error.",
        stage: "unexpected_error",
      },
      500
    );
  }
});
