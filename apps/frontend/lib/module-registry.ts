import type { User } from "@/lib/auth-types";
import type { LucideIcon } from "lucide-react";
import {
    BedDouble,
    CalendarDays,
    ChartBar,
    ClipboardList,
    CreditCard,
    FileText,
    FlaskConical,
    LayoutDashboard,
    MessageCircle,
    Package,
    Settings,
    ShieldCheck,
    Stethoscope,
    UploadCloud,
    UserCog,
    Users,
    Warehouse,
    Wrench,
} from "lucide-react";

export type UserRole = User["role"]

export type ModuleItem = {
  title: string
  shortTitle?: string
  description: string
  href: string
  icon: LucideIcon
  roles: UserRole[]
  toneClassName: string
}

export type ModuleSection = {
  id: string
  label: string
  hint: string
  items: ModuleItem[]
}

export const moduleSections: ModuleSection[] = [
  {
    id: "menu-utama",
    label: "Menu Utama",
    hint: "Ringkasan dan alur pendaftaran kunjungan",
    items: [
      {
        title: "Dashboard",
        description: "Ringkasan aktivitas dan indikator utama klinik.",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis", "apoteker", "kasir", "manajemen", "pasien"],
        toneClassName: "bg-primary/10 text-primary",
      },
      {
        title: "Pendaftaran",
        description: "Satu pintu untuk input pasien baru, pendaftaran kunjungan, dan antrian.",
        href: "/antrian",
        icon: CalendarDays,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis"],
        toneClassName: "bg-chart-4/15 text-chart-4",
      },
      {
        title: "Master Pasien",
        description: "Kelola data identitas dan kontak pasien untuk kebutuhan administrasi lanjutan.",
        href: "/pasien",
        icon: Users,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan"],
        toneClassName: "bg-chart-1/10 text-chart-1",
      },
    ],
  },
  {
    id: "layanan-medis",
    label: "Layanan Medis",
    hint: "Pemeriksaan, rawat inap, lab, dan data dokter",
    items: [
      {
        title: "Pemeriksaan",
        description: "Catat diagnosis, tindakan, resep, dan riwayat pasien.",
        href: "/pemeriksaan",
        icon: FileText,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan"],
        toneClassName: "bg-chart-5/10 text-chart-5",
      },
      {
        title: "Rawat Inap",
        description: "Kelola kamar, bed, admisi, dan visit dokter.",
        href: "/rawat-inap",
        icon: BedDouble,
        roles: ["admin", "admin-ruangan", "perawat", "dokter"],
        toneClassName: "bg-chart-2/10 text-chart-2",
      },
      {
        title: "Laboratorium",
        description: "Input dan telusuri hasil pemeriksaan penunjang.",
        href: "/laboratorium",
        icon: FlaskConical,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "analis-lab"],
        toneClassName: "bg-chart-3/10 text-chart-3",
      },
      {
        title: "Dokter",
        description: "Atur profil, spesialisasi, dan jadwal dokter.",
        href: "/dokter",
        icon: Stethoscope,
        roles: ["admin", "admin-ruangan", "pasien"],
        toneClassName: "bg-accent/15 text-accent",
      },
    ],
  },
  {
    id: "farmasi",
    label: "Farmasi",
    hint: "E-Resep dan manajemen stok obat",
    items: [
      {
        title: "Farmasi",
        description: "Verifikasi e-resep dan proses penyerahan obat.",
        href: "/farmasi",
        icon: Package,
        roles: ["admin", "admin-ruangan", "apoteker"],
        toneClassName: "bg-chart-2/10 text-chart-2",
      },
      {
        title: "Depo Farmasi",
        description: "Pantau stok, kategori, dan ketersediaan obat.",
        href: "/depo-farmasi",
        icon: Warehouse,
        roles: ["admin", "admin-ruangan", "apoteker"],
        toneClassName: "bg-chart-5/10 text-chart-5",
      },
    ],
  },
  {
    id: "administrasi",
    label: "Administrasi",
    hint: "Pembayaran, asuransi, dan rekap laporan",
    items: [
      {
        title: "Pembayaran",
        description: "Catat pembayaran dan metode transaksi pasien.",
        href: "/pembayaran",
        icon: CreditCard,
        roles: ["admin", "admin-ruangan", "resepsionis", "apoteker", "kasir"],
        toneClassName: "bg-primary/10 text-primary",
      },
      {
        title: "Asuransi",
        description: "Kelola profil penjamin dan verifikasi peserta.",
        href: "/asuransi",
        icon: ShieldCheck,
        roles: ["admin", "admin-ruangan", "resepsionis"],
        toneClassName: "bg-chart-1/10 text-chart-1",
      },
      {
        title: "Laporan",
        description: "Analisis kunjungan, pendapatan, dan performa layanan.",
        href: "/laporan",
        icon: ChartBar,
        roles: ["admin", "admin-ruangan", "manajemen"],
        toneClassName: "bg-chart-5/10 text-chart-5",
      },
    ],
  },
  {
    id: "manajemen-klinik",
    label: "Manajemen Klinik",
    hint: "Layanan, aset, komunikasi, dan dokumen",
    items: [
      {
        title: "Layanan Klinis",
        shortTitle: "Layanan",
        description: "Kelola katalog layanan, durasi, dan tarif.",
        href: "/layanan-klinis",
        icon: ClipboardList,
        roles: ["admin", "admin-ruangan", "pasien"],
        toneClassName: "bg-primary/10 text-primary",
      },
      {
        title: "Alat Medis",
        description: "Kelola inventori, kondisi, dan jadwal pemeliharaan.",
        href: "/alat-medis",
        icon: Wrench,
        roles: ["admin", "admin-ruangan"],
        toneClassName: "bg-chart-4/15 text-chart-4",
      },
      {
        title: "Komunikasi",
        description: "Kirim pengingat dan kelola survei kepuasan.",
        href: "/komunikasi",
        icon: MessageCircle,
        roles: ["admin", "resepsionis"],
        toneClassName: "bg-chart-2/10 text-chart-2",
      },
      {
        title: "Unggahan",
        description: "Simpan dan unduh dokumen operasional klinik.",
        href: "/unggahan",
        icon: UploadCloud,
        roles: ["admin", "admin-ruangan", "super-admin"],
        toneClassName: "bg-chart-3/10 text-chart-3",
      },
    ],
  },
  {
    id: "sistem",
    label: "Sistem",
    hint: "Pengguna dan konfigurasi aplikasi",
    items: [
      {
        title: "Pengguna",
        description: "Kelola akun, peran, dan akses pengguna.",
        href: "/pengguna",
        icon: UserCog,
        roles: ["admin", "super-admin"],
        toneClassName: "bg-primary/10 text-primary",
      },
      {
        title: "Pengaturan",
        description: "Atur profil pengguna, tema, dan setelan sistem.",
        href: "/pengaturan",
        icon: Settings,
        roles: [
          "super-admin",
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
        ],
        toneClassName: "bg-transparent text-muted-foreground",
      },
    ],
  },
]

export function getAllowedModuleSections(role?: UserRole | null, allowedHrefs?: Set<string>) {
  if (!role) return []

  return moduleSections
    .map((section) => ({
      ...section,
      items: allowedHrefs
        ? section.items.filter(
            (item) =>
              allowedHrefs.has(item.href) &&
              (role === "super-admin" || item.roles.includes(role))
          )
        : role === "super-admin"
        ? section.items
        : section.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((section) => section.items.length > 0)
}
