export const modules = [
  "overview",
  "sales",
  "enquiries",
  "tickets",
  "outlets",
  "themes",
  "invoices",
  "settings",
] as const;
type Module = (typeof modules)[number];
type Profile = { role: string; active: boolean; admin_permissions?: unknown; adminPermissions?: unknown };
export function canManage(p: Profile | null | undefined, module: Module) {
  if (!p?.active) return false;
  const permissions = p.admin_permissions ?? p.adminPermissions;
  return (
    p.role === "super_admin" ||
    (p.role === "sub_admin" && Array.isArray(permissions) && permissions.includes(module))
  );
}
export function adminPage(p: Profile | null, path: string) {
  const section = path.replace(/\/$/, "").split("/")[2];
  if (p?.active && p.role === "super_admin") return true;
  if (!section || section === "reports") return canManage(p, "overview");
  return modules.some((m) => m === section && canManage(p, m));
}
export function adminHome(p: Profile) {
  const section = modules.find((m) => canManage(p, m));
  return section
    ? "/super-admin" + (section === "overview" ? "" : "/" + section)
    : "/login?error=no_permissions";
}
