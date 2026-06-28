import type { User } from "@/lib/auth-types";
import type { LucideIcon } from "lucide-react";
import {
    BarChart,
    BedDouble,
    ClipboardList,
    CreditCard,
    FileText,
    FlaskConical,
    LayoutDashboard,
    MessageSquare,
    Package,
    Pill,
    Settings,
    Shield,
    Stethoscope,
    Timer,
    UploadCloud,
    User as UserIcon,
    Users,
    Wrench,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  roles: User["role"][];
};

export type NavItemGroup = {
  title: string;
  items: NavItem[];
};

const allStaffRoles: User["role"][] = [
  "admin",
  "super-admin",
  "admin-ruangan",
  "dokter",
  "bidan",
  "perawat",
  "apoteker",
  "analis-lab",
  "resepsionis",
];

const adminRoles: User["role"][] = ["admin", "super-admin"];
const receptionRoles: User["role"][] = ["resepsionis", ...adminRoles, "admin-ruangan"];
const clinicalRoles: User["role"][] = ["dokter", "perawat", "bidan", ...adminRoles];
const patientVisibleRoles: User["role"][] = ["admin", "admin-ruangan", "pasien"];

export const SIDEBAR_NAV_ITEMS: NavItemGroup[] = [
  {
    title: "Operasional Klinik",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: [...allStaffRoles, "pasien"],
      },
      {
        title: "Pasien",
        href: "/pasien",
        icon: UserIcon,
        roles: [...receptionRoles, ...clinicalRoles],
      },
      {
        title: "Pendaftaran & Antrian",
        href: "/antrian",
        icon: Timer,
        roles: receptionRoles,
      },
      {
        title: "Ruang Pemeriksaan",
        href: "/rekam-medis",
        icon: FileText,
        roles: clinicalRoles,
      },
      {
        title: "Rawat Inap",
        href: "/rawat-inap",
        icon: BedDouble,
        roles: ["perawat", "dokter", "admin", "admin-ruangan", "super-admin"],
      },
    ],
  },
  {
    title: "Layanan Klinis",
    items: [
      {
        title: "Dokter",
        href: "/dokter",
        icon: Stethoscope,
        roles: patientVisibleRoles,
      },
      {
        title: "Layanan",
        href: "/layanan",
        icon: ClipboardList,
        roles: patientVisibleRoles,
      },
      {
        title: "Laboratorium",
        href: "/laboratorium",
        icon: FlaskConical,
        roles: ["analis-lab", ...clinicalRoles],
      },
    ],
  },
  {
    title: "Farmasi & Inventori",
    items: [
      {
        title: "Farmasi",
        href: "/farmasi",
        icon: Package,
        roles: ["apoteker", ...adminRoles],
      },
      {
        title: "Obat-obatan",
        href: "/obat",
        icon: Pill,
        roles: ["apoteker", ...adminRoles],
      },
      {
        title: "Alat Medis",
        href: "/alat-medis",
        icon: Wrench,
        roles: ["admin", "admin-ruangan", "super-admin"],
      },
    ],
  },
  {
    title: "Administrasi Keuangan",
    items: [
      {
        title: "Pembayaran",
        href: "/pembayaran",
        icon: CreditCard,
        roles: receptionRoles,
      },
      {
        title: "Penjamin / Asuransi",
        href: "/asuransi",
        icon: Shield,
        roles: receptionRoles,
      },
    ],
  },
  {
    title: "Dokumen & Laporan",
    items: [
      {
        title: "Unggahan Dokumen",
        href: "/unggahan",
        icon: UploadCloud,
        roles: ["admin", "admin-ruangan", "super-admin"],
      },
      {
        title: "Komunikasi Pasien",
        href: "/komunikasi",
        icon: MessageSquare,
        roles: receptionRoles,
      },
      {
        title: "Laporan Klinis",
        href: "/laporan",
        icon: BarChart,
        roles: adminRoles,
      },
    ],
  },
  {
    title: "Sistem",
    items: [
      { title: "Pengguna", href: "/pengguna", icon: Users, roles: adminRoles },
      {
        title: "Pengaturan",
        href: "/pengaturan",
        icon: Settings,
        roles: allStaffRoles,
      },
    ],
  },
];
