import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { supabase } from "../services/supabase";

const AuthContext = createContext(null);

// All available admin permissions
export const ALL_PERMISSIONS = [
  "dashboard.view",
  "faculty.manage",
  "academic.manage",
  "subjects.manage",
  "admins.manage",
  "reports.view",
  "settings.manage",
  "logs.view",
];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);

  // ========================================
  // LOAD PROFILE AND PERMISSIONS
  // ========================================

  const loadProfile = useCallback(async (authUser) => {
    if (!authUser) {
      setUser(null);
      setProfile(null);
      setPermissions({});
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    if (error || !data) {
      console.error("Profile loading error:", error);

      setUser(null);
      setProfile(null);
      setPermissions({});

      await supabase.auth.signOut();
      return;
    }

    const isAdmin = ["super_admin", "sub_admin"].includes(data.role);

    if (!isAdmin || data.account_status !== "active") {
      setUser(null);
      setProfile(null);
      setPermissions({});

      await supabase.auth.signOut();
      return;
    }

    let userPermissions = {};

    // Super Admin gets all permissions.
    if (data.role === "super_admin") {
      ALL_PERMISSIONS.forEach((permission) => {
        userPermissions[permission] = true;
      });
    }

    // Sub Admin gets only assigned permissions.
    if (data.role === "sub_admin") {
      const { data: permissionData, error: permissionError } = await supabase
        .from("admin_permissions")
        .select("permission_key, granted")
        .eq("admin_id", authUser.id);

      if (permissionError) {
        console.error("Permission loading error:", permissionError);

        userPermissions = {};
      } else {
        (permissionData || []).forEach((item) => {
          userPermissions[item.permission_key] = item.granted === true;
        });
      }
    }

    setUser(authUser);
    setProfile(data);
    setPermissions(userPermissions);
  }, []);

  // ========================================
  // INITIALIZE AUTHENTICATION
  // ========================================

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) throw error;

        if (mounted) {
          await loadProfile(session?.user ?? null);
        }
      } catch (error) {
        console.error("Authentication initialization error:", error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer Supabase queries outside the auth callback.
      Promise.resolve().then(async () => {
        if (!mounted) return;

        setLoading(true);

        try {
          await loadProfile(session?.user ?? null);
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  // ========================================
  // LOGIN
  // ========================================

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) throw error;

    await loadProfile(data.user);

    if (!data.user) {
      throw new Error("Unable to authenticate user.");
    }

    return data;
  };

  // ========================================
  // LOGOUT
  // ========================================

  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    setUser(null);
    setProfile(null);
    setPermissions({});
  };

  // ========================================
  // CHECK PERMISSION
  // ========================================

  const hasPermission = (permissionKey) => {
    if (profile?.role === "super_admin") {
      return true;
    }

    if (profile?.role !== "sub_admin") {
      return false;
    }

    return permissions[permissionKey] === true;
  };

  // ========================================
  // REFRESH PERMISSIONS
  // ========================================

  const refreshPermissions = async () => {
    if (!user) return;

    await loadProfile(user);
  };

  // ========================================
  // CONTEXT VALUE
  // ========================================

  const value = {
    user,
    profile,
    permissions,
    loading,

    login,
    logout,
    hasPermission,
    refreshPermissions,

    isAuthenticated: Boolean(user && profile),
    isSuperAdmin: profile?.role === "super_admin",
    isSubAdmin: profile?.role === "sub_admin",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ========================================
// CUSTOM AUTH HOOK
// ========================================

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
