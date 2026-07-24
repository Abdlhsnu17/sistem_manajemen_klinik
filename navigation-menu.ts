import type { User } from '@sistem-klinik/types';
import {
    Activity,
    BedDouble,
    Bell,
    Bone,
    BookUser,
    ClipboardList,
    CreditCard,
    FilePlus2,
    FileText,
    FlaskConical,
    HeartPulse,
    History,
    Landmark,
    LayoutDashboard,
    LineChart,
    MedicalSquare,
    MessageSquare,
    Pill,
    Settings,
    Shield,
    Stethoscope,
    Truck,
    Upload,
    UserCog,
    Users,
    Warehouse,
} from 'lucide-react'; // Asumsi: ikon menggunakan library lucide-react

type Role = User['role'];

export interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
  items?: NavItem[]; // Untuk sub-menu jika diperlukan
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

const ALL_STAFF_ROLES: Role[] = [
  'super-admin', 'admin', 'admin-ruangan', 'dokter', 'bidan', 'perawat', 'apoteker', 'analis-lab', 'resepsionis', 'kasir', 'manajemen'
];

export const navigationMenu: NavGroup[] = [
  {
    title: 'Pendaftaran & Kunjungan',
    items: [
      {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
        roles: ALL_STAFF_ROLES,
      },
      {
        title: 'Antrian Pasien',
        href: '/antrian',
        icon: ClipboardList,
        roles: ['super-admin', 'admin', 'resepsionis', 'perawat', 'dokter', 'bidan'],
      },
    ],
  },
  {
    title: 'Pelayanan Medis',
    items: [
      {
        title: 'Pemeriksaan (Rekam Medis)',
        href: '/pemeriksaan',
        icon: Stethoscope,
        roles: ['super-admin', 'admin', 'dokter', 'bidan', 'perawat'],
      },
      {
        title: 'Rawat Inap',
        href: '/rawat-inap',
        icon: BedDouble,
        roles: ['super-admin', 'admin', 'admin-ruangan', 'perawat', 'dokter', 'bidan'],
      },
      {
        title: 'Laboratorium',
        href: '/laboratorium',
        icon: FlaskConical,
        roles: ['super-admin', 'admin', 'analis-lab', 'dokter', 'bidan', 'perawat'],
      },
      {
        title: 'Radiologi',
        href: '/radiologi',
        icon: Bone,
        roles: ['super-admin', 'admin', 'analis-lab', 'dokter', 'bidan', 'perawat'],
      },
      {
        title: 'Rujukan',
        href: '/rujukan',
        icon: Truck,
        roles: ['super-admin', 'admin', 'resepsionis', 'dokter', 'bidan'],
      },
      {
        title: 'Persetujuan Tindakan',
        href: '/persetujuan-tindakan',
        icon: FileText,
        roles: ['super-admin', 'admin', 'dokter', 'bidan', 'perawat', 'resepsionis'],
      },
    ],
  },
  {
    title: 'Farmasi',
    items: [
      {
        title: 'Permintaan Resep',
        href: '/farmasi',
        icon: Pill,
        roles: ['super-admin', 'admin', 'apoteker', 'dokter', 'bidan', 'perawat'],
      },
      {
        title: 'Depo Farmasi',
        href: '/depo-farmasi',
        icon: Warehouse,
        roles: ['super-admin', 'admin', 'apoteker'],
      },
      {
        title: 'Kartu Stok',
        href: '/kartu-stok',
        icon: History,
        roles: ['super-admin', 'admin', 'apoteker'],
      },
      {
        title: 'Pengadaan',
        href: '/pengadaan',
        icon: Truck,
        roles: ['super-admin', 'admin', 'apoteker'],
      },
    ],
  },
  {
    title: 'Administrasi & Keuangan',
    items: [
      {
        title: 'Pembayaran',
        href: '/pembayaran',
        icon: CreditCard,
        roles: ['super-admin', 'admin', 'kasir', 'resepsionis'],
      },
      {
        title: 'Kas & Tutup Kasir',
        href: '/kas',
        icon: Landmark,
        roles: ['super-admin', 'admin', 'kasir'],
      },
      {
        title: 'Asuransi & Klaim',
        href: '/asuransi',
        icon: Shield,
        roles: ['super-admin', 'admin', 'kasir', 'resepsionis'],
      },
      {
        title: 'Laporan',
        href: '/laporan',
        icon: LineChart,
        roles: ['super-admin', 'admin', 'manajemen'],
      },
    ],
  },
  {
    title: 'Manajemen & Sistem',
    items: [
      {
        title: 'Pengguna',
        href: '/pengguna',
        icon: UserCog,
        roles: ['super-admin', 'admin'],
      },
      {
        title: 'Alat Medis',
        href: '/alat-medis',
        icon: HeartPulse,
        roles: ['super-admin', 'admin', 'perawat'],
      },
      {
        title: 'Peringatan',
        href: '/peringatan',
        icon: Bell,
        roles: ALL_STAFF_ROLES,
      },
      {
        title: 'Komunikasi',
        href: '/komunikasi',
        icon: MessageSquare,
        roles: ['super-admin', 'admin', 'resepsionis'],
      },
      {
        title: 'Unggahan Dokumen',
        href: '/unggahan',
        icon: Upload,
        roles: ['super-admin', 'admin'],
      },
      {
        title: 'Riwayat Aktivitas',
        href: '/audit-log',
        icon: Activity,
        roles: ['super-admin', 'admin'],
      },
      {
        title: 'Pengaturan',
        href: '/pengaturan',
        icon: Settings,
        roles: ['super-admin', 'admin'],
      },
    ],
  },
  {
    title: 'Master Data',
    items: [
      {
        title: 'Data Pasien',
        href: '/pasien',
        icon: Users,
        roles: ['super-admin', 'admin', 'resepsionis', 'perawat', 'dokter', 'bidan'],
      },
      {
        title: 'Data Dokter',
        href: '/dokter',
        icon: BookUser,
        roles: ['super-admin', 'admin'],
      },
      {
        title: 'Layanan Klinis',
        href: '/layanan-klinis',
        icon: MedicalSquare,
        roles: ['super-admin', 'admin'],
      },
      {
        title: 'Kode Diagnosa (ICD)',
        href: '/kode-diagnosa',
        icon: FilePlus2,
        roles: ['super-admin', 'admin', 'dokter', 'bidan'],
      },
    ],
  },
];