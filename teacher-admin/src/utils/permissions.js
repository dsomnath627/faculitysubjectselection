export const PERMISSIONS = {
  DASHBOARD: "dashboard.view",
  FACULTY: "faculty.manage",
  ACADEMIC: "academic.manage",
  SUBJECTS: "subjects.manage",
  REPORTS: "reports.view",
  ADMINS: "admins.manage",
};

export const hasPermission = (user, permission) => {
  // Super Admin has complete access.
  if (user?.role === "super_admin") {
    return true;
  }

  // Faculty does not receive admin permissions.
  if (user?.role !== "sub_admin") {
    return false;
  }

  return user?.permissions?.[permission] === true;
};
