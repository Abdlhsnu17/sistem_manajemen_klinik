import type { User } from "@/lib/auth-types";
import { moduleSections, type UserRole } from "@/lib/module-registry";

export const ROLE_ACCESS_STORAGE_KEY = "clinic_role_access_settings";
export const ROLE_ACCESS_CHANGED_EVENT = "clinic-role-access-changed";

export type RoleAccessSettings = Partial<Record<UserRole, string[]>>;

export const MANAGED_ROLE_ORDER: UserRole[] = [
  "admin",
  "admin-ruangan",
  "dokter",
  "perawat",
  "bidan",
  "resepsionis",
  "apoteker",
  "analis-lab",
  "pasien",
];

const allModuleHrefs = moduleSections.flatMap((section) => section.items.map((item) => item.href));
const validModuleHrefs = new Set(allModuleHrefs);

function canRoleUseModule(role: UserRole, href: string) {
  if (href !== "/pengguna") return true;
  return role === "super-admin" || role === "admin";
}

export function getAllAccessModules() {
  return moduleSections.flatMap((section) =>
    section.items.map((item) => ({
      sectionId: section.id,
      sectionLabel: section.label,
      title: item.title,
      shortTitle: item.shortTitle,
      href: item.href,
      icon: item.icon,
    }))
  );
}

export function getDefaultRoleAccessSettings(): Record<UserRole, string[]> {
  const defaults = {} as Record<UserRole, string[]>;
  const allRoles: UserRole[] = ["super-admin", ...MANAGED_ROLE_ORDER];

  allRoles.forEach((role) => {
    defaults[role] =
      role === "super-admin"
        ? allModuleHrefs
        : moduleSections.flatMap((section) =>
            section.items
              .filter((item) => item.roles.includes(role) && canRoleUseModule(role, item.href))
              .map((item) => item.href)
          );
  });

  return defaults;
}

function normalizeRoleAccessSettings(settings: RoleAccessSettings): Record<UserRole, string[]> {
  const defaults = getDefaultRoleAccessSettings();

  return Object.fromEntries(
    (Object.keys(defaults) as UserRole[]).map((role) => {
      const configuredHrefs = settings[role];
      if (!configuredHrefs) return [role, defaults[role]];

      return [
        role,
        Array.from(new Set(configuredHrefs)).filter(
          (href) => validModuleHrefs.has(href) && canRoleUseModule(role, href)
        ),
      ];
    })
  ) as Record<UserRole, string[]>;
}

export function loadRoleAccessSettings(): Record<UserRole, string[]> {
  if (typeof window === "undefined") return getDefaultRoleAccessSettings();

  const rawSettings = window.localStorage.getItem(ROLE_ACCESS_STORAGE_KEY);
  if (!rawSettings) return getDefaultRoleAccessSettings();

  try {
    return normalizeRoleAccessSettings(JSON.parse(rawSettings) as RoleAccessSettings);
  } catch {
    return getDefaultRoleAccessSettings();
  }
}

export function saveRoleAccessSettings(settings: RoleAccessSettings): Record<UserRole, string[]> {
  const normalizedSettings = normalizeRoleAccessSettings(settings);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(ROLE_ACCESS_STORAGE_KEY, JSON.stringify(normalizedSettings));
    window.dispatchEvent(new Event(ROLE_ACCESS_CHANGED_EVENT));
  }

  return normalizedSettings;
}

export function getAllowedModuleHrefs(
  role?: Pick<User, "role">["role"] | null,
  settings: RoleAccessSettings = getDefaultRoleAccessSettings()
) {
  if (!role) return new Set<string>();
  if (role === "super-admin") return new Set(allModuleHrefs);

  return new Set(normalizeRoleAccessSettings(settings)[role] ?? []);
}
