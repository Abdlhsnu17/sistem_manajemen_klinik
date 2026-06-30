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
  "kasir",
  "manajemen",
  "pasien",
];

const allModuleHrefs = moduleSections.flatMap((section) => section.items.map((item) => item.href));
const validModuleHrefs = new Set(allModuleHrefs);
const moduleByHref = new Map(
  moduleSections.flatMap((section) => section.items.map((item) => [item.href, item]))
);
const PUBLIC_PATHS = new Set(["/", "/login", "/daftar", "/lupa-password"]);

const READABLE_COLLECTION_ROLES: Record<string, UserRole[]> = {
  patients: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "analis-lab", "resepsionis", "kasir", "manajemen"],
  users: ["admin", "super-admin"],
  doctors: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "apoteker", "analis-lab", "resepsionis", "kasir", "manajemen", "pasien"],
  services: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "apoteker", "analis-lab", "resepsionis", "kasir", "manajemen", "pasien"],
  appointments: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "resepsionis", "kasir", "manajemen"],
  "appointments/today": ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "resepsionis", "kasir", "manajemen"],
  "medical-records": ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "analis-lab", "apoteker", "kasir", "manajemen"],
  medicines: ["admin", "admin-ruangan", "apoteker", "dokter", "bidan", "perawat", "kasir", "manajemen"],
  "medical-equipments": ["admin", "admin-ruangan", "perawat", "dokter", "bidan", "manajemen"],
  "lab-orders": ["admin", "admin-ruangan", "analis-lab", "dokter", "bidan", "perawat", "manajemen"],
  "lab-results": ["admin", "admin-ruangan", "analis-lab", "dokter", "bidan", "perawat", "manajemen"],
  payments: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "apoteker", "analis-lab", "resepsionis", "kasir", "manajemen"],
  "billing-records": ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "apoteker", "analis-lab", "resepsionis", "kasir", "manajemen"],
  "payment-summaries": ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "apoteker", "analis-lab", "resepsionis", "kasir", "manajemen"],
  documents: ["admin", "admin-ruangan", "resepsionis", "manajemen"],
  "pharmacy-requests": ["admin", "admin-ruangan", "apoteker", "dokter", "bidan", "perawat", "kasir", "manajemen"],
  "insurance-profiles": ["admin", "admin-ruangan", "resepsionis", "dokter", "bidan", "kasir"],
  "insurance-bridge-members": ["admin", "admin-ruangan", "resepsionis", "kasir"],
  beds: ["admin", "admin-ruangan", "perawat", "dokter", "bidan", "manajemen"],
  "inpatient-admissions": ["admin", "admin-ruangan", "perawat", "dokter", "bidan", "manajemen"],
  "doctor-visit-notes": ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "manajemen"],
  "patient-notifications": ["admin", "admin-ruangan", "resepsionis"],
  "satisfaction-surveys": ["admin", "admin-ruangan", "resepsionis", "pasien", "manajemen"],
  "audit-logs": ["admin", "super-admin", "manajemen"],
};

function canRoleUseModule(role: UserRole, href: string) {
  const module = moduleByHref.get(href);
  if (!module) return false;
  if (role === "super-admin") return true;
  if (href === "/pengguna") return role === "admin";
  return module.roles.includes(role);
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

export function canRoleAccessPath(
  role: Pick<User, "role">["role"] | null | undefined,
  pathname: string,
  settings: RoleAccessSettings = getDefaultRoleAccessSettings()
) {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (!role) return false;

  const matchedModule = allModuleHrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  if (!matchedModule) return true;
  return getAllowedModuleHrefs(role, settings).has(matchedModule);
}

export function getRoleLandingPath(
  role: Pick<User, "role">["role"] | null | undefined,
  settings: RoleAccessSettings = getDefaultRoleAccessSettings()
) {
  if (!role) return "/login";

  const allowedHrefs = getAllowedModuleHrefs(role, settings);
  if (allowedHrefs.has("/dashboard")) return "/dashboard";

  return allModuleHrefs.find((href) => allowedHrefs.has(href)) ?? "/pengaturan";
}

export function canRoleReadCollection(
  role: Pick<User, "role">["role"] | null | undefined,
  collection: string
) {
  if (!role) return false;
  if (role === "super-admin" || role === "admin") return true;

  const baseCollection = collection.startsWith("documents?category=") ? "documents" : collection;
  return READABLE_COLLECTION_ROLES[baseCollection]?.includes(role) ?? false;
}
