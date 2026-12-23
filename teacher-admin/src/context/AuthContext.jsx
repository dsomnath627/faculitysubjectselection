
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { supabase } from "../services/supabase";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (authUser) => {
    if (!authUser) {
      setUser(null);
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    if (error || !data) {
      setUser(null);
      setProfile(null);
      await supabase.auth.signOut();
      return;
    }

    const isAdmin = ["super_admin", "sub_admin"].includes(data.role);

    if (!isAdmin || data.account_status !== "active") {
      setUser(null);
      setProfile(null);
      await supabase.auth.signOut();
      return;
    }

    setUser(authUser);
    setProfile(data);
  };

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (mounted) {
        await loadProfile(session?.user ?? null);
      }

      if (mounted) {
        setLoading(false);
      }
    };

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!mounted) return;

        await loadProfile(session?.user ?? null);

        if (mounted) {
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        logout,
        isAuthenticated: !!user && !!profile,
        isSuperAdmin: profile?.role === "super_admin",
        isSubAdmin: profile?.role === "sub_admin",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
  
};



import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { supabase } from "../supabaseClient";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);

  const loadUserData = useCallback(async (authUser) => {
    if (!authUser) {
      setUser(null);
      setProfile(null);
      setPermissions({});
      return;
    }

    setUser(authUser);

    try {
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .single();

      if (profileError) throw profileError;

      if (profileData.account_status !== "active") {
        await supabase.auth.signOut();
        setUser(null);
        setProfile(null);
        setPermissions({});
        throw new Error("Your account is inactive.");
      }

      let userPermissions = {};

      if (profileData.role === "super_admin") {
        userPermissions = {
          "dashboard.view": true,
          "faculty.manage": true,
          "academic.manage": true,
          "subjects.manage": true,
          "reports.view": true,
          "admins.manage": true,
        };
      } else if (profileData.role === "sub_admin") {
        const { data, error } = await supabase
          .from("admin_permissions")
          .select("permission_key, granted")
          .eq("admin_id", authUser.id);

        if (error) throw error;

        (data || []).forEach((item) => {
          userPermissions[item.permission_key] =
            item.granted === true;
        });
      }

      setProfile(profileData);
      setPermissions(userPermissions);
    } catch (error) {
      console.error("Load User Data Error:", error);
      setProfile(null);
      setPermissions({});
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (mounted) {
        await loadUserData(session?.user || null);
        setLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;

        if (event === "SIGNED_OUT") {
          setUser(null);
          setProfile(null);
          setPermissions({});
          setLoading(false);
          return;
        }

        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
          setLoading(true);
          await loadUserData(session?.user || null);
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserData]);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    await loadUserData(data.user);

    return data;
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    setUser(null);
    setProfile(null);
    setPermissions({});
  };

  const hasPermission = (permissionKey) => {
    if (profile?.role === "super_admin") return true;

    return permissions[permissionKey] === true;
  };

  const value = {
    user,
    profile,
    permissions,
    loading,
    login,
    logout,
    hasPermission,
    isSuperAdmin: profile?.role === "super_admin",
    isSubAdmin: profile?.role === "sub_admin",
    isFaculty: profile?.role === "faculty",
    isAuthenticated: Boolean(user && profile),
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
