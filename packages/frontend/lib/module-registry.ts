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
    Pill,
    Settings,
    ShieldCheck,
    Stethoscope,
    UploadCloud,
    UserCog,
    Users,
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
    id: "operasional-klinik",
    label: "Operasional Klinik",
    hint: "Ringkasan, pendaftaran, antrian, pemeriksaan, dan rawat inap",
    items: [
      {
        title: "Dashboard",
        description: "Ringkasan aktivitas dan indikator utama klinik.",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis", "apoteker", "pasien"],
        toneClassName: "bg-primary/10 text-primary",
      },
      {
        title: "Pasien",
        description: "Kelola data identitas dan kontak pasien.",
        href: "/pasien",
        icon: Users,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis"],
        toneClassName: "bg-chart-1/10 text-chart-1",
      },
      {
        title: "Pendaftaran & Antrian",
        shortTitle: "Antrian",
        description: "Daftarkan kunjungan, pilih layanan, dan pantau status antrian.",
        href: "/antrian",
        icon: CalendarDays,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis"],
        toneClassName: "bg-chart-4/15 text-chart-4",
      },
      {
        title: "Ruang Pemeriksaan",
        shortTitle: "Pemeriksaan",
        description: "Catat hasil pemeriksaan, keputusan dokter, resep, rujukan, atau rawat inap.",
        href: "/rekam-medis",
        icon: FileText,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan"],
        toneClassName: "bg-chart-5/10 text-chart-5",
      },
      {
        title: "Rawat Inap",
        description: "Kelola pasien rawat inap dari keputusan pemeriksaan sampai keluar.",
        href: "/rawat-inap",
        icon: BedDouble,
        roles: ["admin", "admin-ruangan", "perawat"],
        toneClassName: "bg-chart-2/10 text-chart-2",
      },
    ],
  },
  {
    id: "layanan-klinis",
    label: "Layanan Klinis",
    hint: "Tenaga medis, katalog layanan, dan pemeriksaan penunjang",
    items: [
      {
        title: "Dokter",
        description: "Atur profil, spesialisasi, dan jadwal dokter.",
        href: "/dokter",
        icon: Stethoscope,
        roles: ["admin", "admin-ruangan", "pasien"],
        toneClassName: "bg-accent/15 text-accent",
      },
      {
        title: "Katalog Layanan",
        shortTitle: "Layanan",
        description: "Master jenis layanan, durasi, tarif, dan kategori untuk pendaftaran.",
        href: "/layanan",
        icon: ClipboardList,
        roles: ["admin", "admin-ruangan", "pasien"],
        toneClassName: "bg-primary/10 text-primary",
      },
      {
        title: "Laboratorium",
        description: "Input dan telusuri hasil pemeriksaan penunjang.",
        href: "/laboratorium",
        icon: FlaskConical,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis", "analis-lab"],
        toneClassName: "bg-chart-3/10 text-chart-3",
      },
    ],
  },
  {
    id: "farmasi-inventori",
    label: "Farmasi & Inventori",
    hint: "E-Resep, obat, stok, dan alat medis",
    items: [
      {
        title: "Farmasi",
        description: "Proses resep yang dibuat dari Ruang Pemeriksaan.",
        href: "/farmasi",
        icon: Package,
        roles: ["admin", "admin-ruangan", "apoteker"],
        toneClassName: "bg-chart-2/10 text-chart-2",
      },
      {
        title: "Obat-obatan",
        shortTitle: "Obat",
        description: "Pantau stok, kategori, dan ketersediaan obat.",
        href: "/obat",
        icon: Pill,
        roles: ["admin", "admin-ruangan", "apoteker"],
        toneClassName: "bg-chart-5/10 text-chart-5",
      },
      {
        title: "Alat Medis",
        description: "Kelola inventori, kondisi, dan jadwal pemeliharaan.",
        href: "/alat-medis",
        icon: Wrench,
        roles: ["admin", "admin-ruangan"],
        toneClassName: "bg-chart-4/15 text-chart-4",
      },
    ],
  },
  {
    id: "administrasi-keuangan",
    label: "Administrasi Keuangan",
    hint: "Pembayaran pasien dan penjamin layanan",
    items: [
      {
        title: "Pembayaran",
        description: "Catat pembayaran dari layanan, tindakan, obat, dan rawat inap.",
        href: "/pembayaran",
        icon: CreditCard,
        roles: ["admin", "admin-ruangan", "resepsionis", "apoteker"],
        toneClassName: "bg-primary/10 text-primary",
      },
      {
        title: "Penjamin / Asuransi",
        shortTitle: "Asuransi",
        description: "Kelola profil penjamin dan verifikasi peserta.",
        href: "/asuransi",
        icon: ShieldCheck,
        roles: ["admin", "admin-ruangan", "resepsionis"],
        toneClassName: "bg-chart-1/10 text-chart-1",
      },
    ],
  },
  {
    id: "dokumen-komunikasi",
    label: "Dokumen & Komunikasi",
    hint: "Unggahan, pesan pasien, dan laporan klinis",
    items: [
      {
        title: "Unggahan Dokumen",
        shortTitle: "Unggahan",
        description: "Simpan dan unduh dokumen operasional klinik.",
        href: "/unggahan",
        icon: UploadCloud,
        roles: ["admin", "admin-ruangan", "super-admin"],
        toneClassName: "bg-chart-3/10 text-chart-3",
      },
      {
        title: "Komunikasi Pasien",
        shortTitle: "Komunikasi",
        description: "Kirim pengingat dan kelola survei kepuasan.",
        href: "/komunikasi",
        icon: MessageCircle,
        roles: ["admin", "resepsionis"],
        toneClassName: "bg-chart-2/10 text-chart-2",
      },
      {
        title: "Laporan Klinis",
        shortTitle: "Laporan",
        description: "Analisis kunjungan, pendapatan, dan performa layanan.",
        href: "/laporan",
        icon: ChartBar,
        roles: ["admin", "admin-ruangan"],
        toneClassName: "bg-chart-5/10 text-chart-5",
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
        roles: ["admin"],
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
        ? section.items.filter((item) => allowedHrefs.has(item.href))
        : role === "super-admin"
        ? section.items
        : section.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((section) => section.items.length > 0)
}
