"use client"

import { AlertsSummaryBanner } from "@/components/alerts-summary-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import type {
    Appointment,
    Bed,
    Doctor,
    InpatientAdmission,
    LabResult,
    Patient,
    PatientNotification,
    PaymentRecord,
    PharmacyRequest,
    User,
} from "@/lib/auth-types";
import { resolveMediaUrl } from "@/lib/api-base";
import { getCurrentUser } from "@/lib/auth-utils";
import { getAllowedModuleSections } from "@/lib/module-registry";
import { canRoleReadCollection, getAllowedModuleHrefs, loadRoleAccessSettings, ROLE_ACCESS_CHANGED_EVENT } from "@/lib/role-access";

import {
    Activity,
    ArrowRight,
    BedDouble,
    Bell,
    CalendarDays,
    ClipboardList,
    CreditCard,
    Download,
    FlaskConical,
    PackageCheck,
    QrCode,
    ReceiptText,
    Shield,
    ShieldCheck,
    Stethoscope,
    TrendingUp,
    Users,
    Wallet
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

type ReportRow = {
  section: string
  description: string
  value: string
  detail?: string
}

type DashboardStats = {
  totalPatients: number
  newPatientsThisMonth: number
  totalDoctors: number
  activeDoctors: number
  todayAppointments: number
  waitingQueue: number
  inProgress: number
  completed: number
  todayRevenue: number
  todayPayments: number
  activeAdmissions: number
  waitingAdmissions: number
  occupiedBeds: number
  availableBeds: number
  todayLabResults: number
  pendingLabResults: number
  activePharmacyRequests: number
  completedPharmacyRequests: number
  pendingNotifications: number
}

type WeeklyVisitDatum = {
  name: string
  kunjungan: number
}

type QueueDatum = {
  name: string
  value: number
  color: string
}

type OperationalStage = {
  title: string
  description: string
  href: string
  value: number | string
  detail: string
  icon: typeof Activity
  toneClassName: string
}

function buildReportRows(args: {
  stats: DashboardStats,
  weeklyData: WeeklyVisitDatum[],
  queueData: QueueDatum[],
  doctors: Doctor[]
  patients: Patient[]
  appointments: Appointment[]
}): ReportRow[] {
  const { stats, weeklyData, queueData, doctors, patients, appointments } = args
  const activeDoctors = doctors.filter((doctor) => doctor.status === "Aktif").length
  const inactiveDoctors = doctors.length - activeDoctors

  const rows: ReportRow[] = [
    {
      section: "Statistik Pasien",
      description: "Total Pasien",
      value: stats.totalPatients.toLocaleString("id-ID"),
      detail: `Baru bulan ini: ${stats.newPatientsThisMonth.toLocaleString("id-ID")}`,
    },
    {
      section: "Statistik Dokter",
      description: "Dokter Aktif",
      value: activeDoctors.toString(),
      detail: `Total dokter: ${doctors.length}, Tidak aktif: ${inactiveDoctors}`,
    },
    {
      section: "Antrian",
      description: "Total Janji",
      value: appointments.length.toLocaleString("id-ID"),
      detail: `Hari ini: ${stats.todayAppointments} (Menunggu: ${stats.waitingQueue})`,
    },
    {
      section: "Keuangan",
      description: "Pendapatan Hari Ini",
      value: `Rp ${stats.todayRevenue.toLocaleString("id-ID")}`,
      detail: `${stats.todayPayments} transaksi`,
    },
    {
      section: "Rawat Inap",
      description: "Pasien Aktif",
      value: stats.activeAdmissions.toLocaleString("id-ID"),
      detail: `${stats.waitingAdmissions} waiting admission, ${stats.availableBeds} bed tersedia`,
    },
    {
      section: "Laboratorium",
      description: "Hasil Hari Ini",
      value: stats.todayLabResults.toLocaleString("id-ID"),
      detail: `${stats.pendingLabResults} perlu hasil`,
    },
    {
      section: "Farmasi",
      description: "Resep Aktif",
      value: stats.activePharmacyRequests.toLocaleString("id-ID"),
      detail: `${stats.completedPharmacyRequests} selesai`,
    },
  ]

  queueData.forEach((entry) => {
    rows.push({
      section: "Status Antrian",
      description: entry.name,
      value: entry.value.toString(),
    })
  })

  weeklyData.forEach((entry) => {
    rows.push({
      section: "Kunjungan Mingguan",
      description: entry.name,
      value: entry.kunjungan.toString(),
    })
  })

  if (patients.length > 0) {
    rows.push({
      section: "Pasien",
      description: "Contoh pasien terbaru",
      value: patients.slice(0, 3).map((patient) => patient.name).join(", "),
    })
  } else {
    rows.push({
      section: "Pasien",
      description: "Contoh pasien terbaru",
      value: "Belum ada data pasien",
    })
  }

  return rows
}

function sanitizeForCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`
}

function generateCSV(rows: ReportRow[]) {
  const header = ["Bagian", "Keterangan", "Nilai", "Detail"]
  const body = rows.map((row) =>
    [
      row.section,
      row.description,
      row.value,
      row.detail ?? "",
    ]
      .map(sanitizeForCsv)
      .join(",")
  )
  return [header.map(sanitizeForCsv).join(","), ...body].join("\n")
}

function getModuleIconColorClass(toneClassName: string) {
  return toneClassName
    .split(" ")
    .filter((className) => className.startsWith("text-"))
    .join(" ")
}

function escapeHtml(value: string) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}

function generateExcelHtml(rows: ReportRow[]) {
  const rowsMarkup = rows
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.section)}</td>
          <td>${escapeHtml(row.description)}</td>
          <td>${escapeHtml(row.value)}</td>
          <td>${escapeHtml(row.detail ?? "")}</td>
        </tr>
      `
    )
    .join("")

  return `<!DOCTYPE html>
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head>
        <meta charset="UTF-8" />
        <title>Laporan Klinik</title>
      </head>
      <body>
        <table border="1" cellpadding="4" cellspacing="0">
          <thead>
            <tr>
              <th>Bagian</th>
              <th>Keterangan</th>
              <th>Nilai</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            ${rowsMarkup}
          </tbody>
        </table>
      </body>
    </html>`
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  if (typeof window === "undefined") return
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function isSameLocalDate(dateValue?: string) {
  if (!dateValue) return false
  const date = new Date(dateValue)
  const today = new Date()
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  )
}

const paymentOptions = [
  {
    title: "Tunai",
    description: "Pembayaran langsung di loket klinik.",
    href: "https://id.wikipedia.org/wiki/Tunai",
    icon: Wallet,
  },
  {
    title: "Debit Bank",
    description: "Gunakan kartu debit Bank Mandiri atau BCA.",
    href: "https://www.bankmandiri.co.id",
    icon: CreditCard,
  },
  {
    title: "QRIS",
    description: "Scan QRIS (BI) untuk transaksi cepat.",
    href: "https://www.bi.go.id/en/ruang-media/siaran-pers/Pages/BI-Quick-Response-Code-Indonesia-Standard--QRIS-.aspx",
    icon: QrCode,
  },
  {
    title: "Asuransi Kesehatan",
    description: "Terima polis dari mitra asuransi jiwa/kesehatan.",
    href: "https://www.ojk.go.id/id/kanal/perasuransian/Pages/Asuransi-Kesehatan.aspx",
    icon: ShieldCheck,
  },
  {
    title: "BPJS Kesehatan",
    description: "Tranfser klaim melalui portal resmi BPJS.",
    href: "https://www.bpjs-kesehatan.go.id",
    icon: Shield,
  },
]

const dashboardQuickAccessByRole: Partial<Record<User["role"], string[]>> = {
  admin: [
    "/antrian",
    "/pasien",
    "/pemeriksaan",
    "/pembayaran",
    "/pengguna",
    "/laporan",
  ],
  dokter: ["/antrian", "/pemeriksaan", "/laboratorium", "/pasien"],
  perawat: ["/antrian", "/rawat-inap", "/pemeriksaan", "/laboratorium", "/pasien"],
  bidan: ["/antrian", "/pemeriksaan", "/laboratorium", "/pasien"],
  teknis: ["/farmasi", "/depo-farmasi", "/laboratorium", "/pembayaran"],
  umum: ["/antrian", "/pembayaran", "/asuransi", "/komunikasi", "/laporan", "/pasien"],
}

export default function DashboardPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<Omit<User, "password"> | null>(null)
  const [roleAccessSettings, setRoleAccessSettings] = useState(loadRoleAccessSettings)
  const userRole = currentUser?.role
  const avatarUrl = resolveMediaUrl(currentUser?.avatarUrl, process.env.NEXT_PUBLIC_API_URL)
  const canRead = (collection: string) => canRoleReadCollection(userRole, collection)
  
  const { data: patientsList = [], loading: patientsLoading, error: patientsError, refetch: refetchPatients } = useClinicData<Patient>("patients", undefined, { enabled: canRead("patients") })
  const { data: doctorsList = [], loading: doctorsLoading, error: doctorsError, refetch: refetchDoctors } = useClinicData<Doctor>("doctors", undefined, { enabled: canRead("doctors") })
  const { data: appointmentsList = [], loading: appointmentsLoading, error: appointmentsError, refetch: refetchAppointments } = useClinicData<Appointment>("appointments", undefined, { enabled: canRead("appointments") })
  const { data: todayAppointmentsList = [], loading: todayAppointmentsLoading, error: todayAppointmentsError, refetch: refetchTodayAppointments } = useClinicData<Appointment>("appointments/today", undefined, { enabled: canRead("appointments/today") })
  const { data: admissionsList = [], loading: admissionsLoading, error: admissionsError, refetch: refetchAdmissions } = useClinicData<InpatientAdmission>("inpatient-admissions", undefined, { enabled: canRead("inpatient-admissions") })
  const { data: bedsList = [], loading: bedsLoading, error: bedsError, refetch: refetchBeds } = useClinicData<Bed>("beds", undefined, { enabled: canRead("beds") })
  const { data: labResultsList = [], loading: labResultsLoading, error: labResultsError, refetch: refetchLabResults } = useClinicData<LabResult>("lab-results", undefined, { enabled: canRead("lab-results") })
  const { data: pharmacyRequestsList = [], loading: pharmacyRequestsLoading, error: pharmacyRequestsError, refetch: refetchPharmacyRequests } = useClinicData<PharmacyRequest>("pharmacy-requests", undefined, { enabled: canRead("pharmacy-requests") })
  const { data: paymentsList = [], loading: paymentsLoading, error: paymentsError, refetch: refetchPayments } = useClinicData<PaymentRecord>("payments", undefined, { enabled: canRead("payments") })
  const { data: notificationsList = [], loading: notificationsLoading, error: notificationsError, refetch: refetchNotifications } = useClinicData<PatientNotification>("patient-notifications", undefined, { enabled: canRead("patient-notifications") })

  const allowedModuleSections = useMemo(
    () => getAllowedModuleSections(userRole, getAllowedModuleHrefs(userRole, roleAccessSettings)),
    [roleAccessSettings, userRole],
  )
  const quickAccessModules = useMemo(() => {
    const allowedModules = allowedModuleSections
      .flatMap((section) => section.items)
      .filter((item) => item.href !== "/dashboard")

    const allowedByHref = new Map(allowedModules.map((item) => [item.href, item]))
    const preferredHrefs = currentUser?.role
      ? dashboardQuickAccessByRole[currentUser.role] ?? []
      : []
    const selectedModules = preferredHrefs
      .map((href) => allowedByHref.get(href))
      .filter((item): item is (typeof allowedModules)[number] => Boolean(item))

    if (selectedModules.length > 0) {
      return selectedModules
    }

    return allowedModules.slice(0, 6)
  }, [allowedModuleSections, currentUser?.role])

  const { stats, weeklyData, queueData, operationalStages } = useMemo(() => {
    const thisMonth = new Date()
    thisMonth.setDate(1)
    const newPatientsThisMonth = patientsList.filter(
      (p) => new Date(p.createdAt) >= thisMonth
    ).length

    const waiting = todayAppointmentsList.filter((a) => a.status === "Menunggu").length
    const inProgress = todayAppointmentsList.filter(
      (a) => a.status === "Dipanggil" || a.status === "Diperiksa"
    ).length
    const completed = todayAppointmentsList.filter((a) => a.status === "Selesai").length
    const todayPayments = paymentsList.filter((payment) => isSameLocalDate(payment.paidAt || payment.createdAt))
    const todayRevenue = todayPayments.reduce((total, payment) => total + payment.amount, 0)
    const activeAdmissions = admissionsList.filter((admission) => admission.status === "ongoing").length
    const waitingAdmissions = admissionsList.filter((admission) => admission.status === "pending").length
    const occupiedBeds = bedsList.filter((bed) => bed.status === "occupied").length
    const availableBeds = bedsList.filter((bed) => bed.status === "available").length
    const todayLabResults = labResultsList.filter((result) => isSameLocalDate(result.performedAt || result.createdAt)).length
    const pendingLabResults = labResultsList.filter((result) => !result.resultValue?.trim()).length
    const activePharmacyRequests = pharmacyRequestsList.filter((request) =>
      ["requested", "pending", "verified", "processing"].includes(request.status)
    ).length
    const completedPharmacyRequests = pharmacyRequestsList.filter((request) =>
      ["fulfilled", "dispensed"].includes(request.status)
    ).length
    const pendingNotifications = notificationsList.filter((notification) => notification.status === "pending").length

    const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]
    const weekData = days.map((day, index) => {
      const date = new Date()
      const currentDayIndex = date.getDay()
      const diff = index - currentDayIndex
      date.setDate(date.getDate() + diff)
      const dateStr = date.toISOString().split("T")[0]
      const count = appointmentsList.filter((a) => a.date === dateStr).length
      return { name: day, kunjungan: count }
    })

    const nextStats = {
        totalPatients: patientsList.length,
        newPatientsThisMonth,
        totalDoctors: doctorsList.length,
        activeDoctors: doctorsList.filter((d) => d.status === "Aktif").length,
        todayAppointments: todayAppointmentsList.length,
        waitingQueue: waiting,
        inProgress,
        completed,
        todayRevenue,
        todayPayments: todayPayments.length,
        activeAdmissions,
        waitingAdmissions,
        occupiedBeds,
        availableBeds,
        todayLabResults,
        pendingLabResults,
        activePharmacyRequests,
        completedPharmacyRequests,
        pendingNotifications,
      }

    const stages: OperationalStage[] = [
      {
        title: "Pendaftaran",
        description: "Registrasi baru/lama dan check in pasien.",
        href: "/antrian",
        value: nextStats.todayAppointments,
        detail: `${nextStats.waitingQueue} menunggu`,
        icon: CalendarDays,
        toneClassName: "text-chart-4",
      },
      {
        title: "Pemeriksaan",
        description: "Pasien dipanggil, diperiksa, lalu diputuskan pulang/kontrol/rujuk/lab/resep/rawat inap.",
        href: "/pemeriksaan",
        value: nextStats.inProgress,
        detail: `${nextStats.completed} selesai hari ini`,
        icon: Stethoscope,
        toneClassName: "text-chart-5",
      },
      {
        title: "Laboratorium",
        description: "Permintaan, input hasil, validasi, dan riwayat hasil lab.",
        href: "/laboratorium",
        value: nextStats.todayLabResults,
        detail: `${nextStats.pendingLabResults} perlu hasil`,
        icon: FlaskConical,
        toneClassName: "text-chart-3",
      },
      {
        title: "Farmasi",
        description: "Resep masuk, verifikasi, racikan, penyerahan, retur, dan riwayat.",
        href: "/farmasi",
        value: nextStats.activePharmacyRequests,
        detail: `${nextStats.completedPharmacyRequests} selesai`,
        icon: PackageCheck,
        toneClassName: "text-chart-2",
      },
      {
        title: "Rawat Inap",
        description: "Waiting admission, pilih kamar/bed, admisi, monitoring, dan pulang.",
        href: "/rawat-inap",
        value: nextStats.activeAdmissions,
        detail: `${nextStats.availableBeds} bed tersedia`,
        icon: BedDouble,
        toneClassName: "text-chart-2",
      },
      {
        title: "Pembayaran",
        description: "Kasir, tagihan, pembayaran, piutang, refund, dan riwayat.",
        href: "/pembayaran",
        value: nextStats.todayPayments,
        detail: `Rp ${nextStats.todayRevenue.toLocaleString("id-ID")}`,
        icon: ReceiptText,
        toneClassName: "text-primary",
      },
    ]

    return {
      stats: nextStats,
      weeklyData: weekData,
      queueData: [
        { name: "Menunggu", value: waiting, color: "hsl(var(--chart-4))" },
        { name: "Diperiksa", value: inProgress, color: "hsl(var(--chart-1))" },
        { name: "Selesai", value: completed, color: "hsl(var(--chart-2))" },
      ],
      operationalStages: stages,
    }
  }, [
    patientsList,
    doctorsList,
    appointmentsList,
    todayAppointmentsList,
    paymentsList,
    admissionsList,
    bedsList,
    labResultsList,
    pharmacyRequestsList,
    notificationsList,
  ])

  const reportRows = useMemo(
    () =>
      buildReportRows({
        stats,
        weeklyData,
        queueData,
        doctors: doctorsList,
        patients: patientsList,
        appointments: appointmentsList,
      }),
    [stats, weeklyData, queueData, doctorsList, patientsList, appointmentsList],
  )

  const handleDownload = (format: "csv" | "xlsx") => {
    const timestamp = new Date().toISOString().split("T")[0]
    if (format === "csv") {
      const csv = generateCSV(reportRows)
      triggerDownload(csv, `laporan-klinik-${timestamp}.csv`, "text/csv;charset=utf-8;")
    } else {
      const html = generateExcelHtml(reportRows)
      triggerDownload(html, `laporan-klinik-${timestamp}.xlsx`, "application/vnd.ms-excel")
    }
  }

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.push("/login")
    } else {
      setCurrentUser(user)
    }
  }, [router])

  useEffect(() => {
    const syncRoleAccessSettings = () => setRoleAccessSettings(loadRoleAccessSettings())
    window.addEventListener(ROLE_ACCESS_CHANGED_EVENT, syncRoleAccessSettings)
    window.addEventListener("storage", syncRoleAccessSettings)
    return () => {
      window.removeEventListener(ROLE_ACCESS_CHANGED_EVENT, syncRoleAccessSettings)
      window.removeEventListener("storage", syncRoleAccessSettings)
    }
  }, [])

  useEffect(() => {
    const refetchAll = () => {
      void refetchPatients()
      void refetchDoctors()
      void refetchAppointments()
      void refetchTodayAppointments()
      void refetchAdmissions()
      void refetchBeds()
      void refetchLabResults()
      void refetchPharmacyRequests()
      void refetchPayments()
      void refetchNotifications()
    }
    const interval = setInterval(() => {
      refetchAll()
    }, 30000)
    return () => clearInterval(interval)
  }, [
    refetchPatients,
    refetchDoctors,
    refetchAppointments,
    refetchTodayAppointments,
    refetchAdmissions,
    refetchBeds,
    refetchLabResults,
    refetchPharmacyRequests,
    refetchPayments,
    refetchNotifications,
  ])

  const isLoading =
    patientsLoading ||
    doctorsLoading ||
    appointmentsLoading ||
    todayAppointmentsLoading ||
    admissionsLoading ||
    bedsLoading ||
    labResultsLoading ||
    pharmacyRequestsLoading ||
    paymentsLoading ||
    notificationsLoading
  const combinedError =
    patientsError ||
    doctorsError ||
    appointmentsError ||
    todayAppointmentsError ||
    admissionsError ||
    bedsError ||
    labResultsError ||
    pharmacyRequestsError ||
    paymentsError ||
    notificationsError
  const handleRetry = () => {
    if (patientsError) refetchPatients()
    if (doctorsError) refetchDoctors()
    if (appointmentsError) refetchAppointments()
    if (todayAppointmentsError) refetchTodayAppointments()
    if (admissionsError) refetchAdmissions()
    if (bedsError) refetchBeds()
    if (labResultsError) refetchLabResults()
    if (pharmacyRequestsError) refetchPharmacyRequests()
    if (paymentsError) refetchPayments()
    if (notificationsError) refetchNotifications()
  }

  if (!currentUser) return null
  if (isLoading) return <DataLoading />
  if (combinedError) return <DataError error={combinedError} onRetry={handleRetry} />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={`Foto profil ${currentUser.name}`}
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 rounded-full border object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
            {currentUser.name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Selamat Datang, {currentUser.name}
          </h1>
          <p className="text-sm text-muted-foreground">Ini adalah ringkasan aktivitas klinik Anda hari ini.</p>
        </div>
      </div>

      <AlertsSummaryBanner />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pasien Hari Ini
            </CardTitle>
            <Users className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.todayAppointments}</div>
            <p className="text-xs text-muted-foreground">
              Total terdaftar: {stats.totalPatients}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pendapatan
            </CardTitle>
            <ReceiptText className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              Rp {stats.todayRevenue.toLocaleString("id-ID")}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.todayPayments} transaksi hari ini
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Antrian Aktif
            </CardTitle>
            <CalendarDays className="w-4 h-4 text-chart-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.todayAppointments}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.waitingQueue} dalam antrian
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Rawat Inap
            </CardTitle>
            <BedDouble className="w-4 h-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.activeAdmissions}</div>
            <p className="text-xs text-muted-foreground">
              {stats.waitingAdmissions} waiting admission, {stats.availableBeds} bed tersedia
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Laboratorium
            </CardTitle>
            <FlaskConical className="w-4 h-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.todayLabResults}</div>
            <p className="text-xs text-muted-foreground">
              {stats.pendingLabResults} permintaan perlu hasil
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Farmasi
            </CardTitle>
            <PackageCheck className="w-4 h-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.activePharmacyRequests}</div>
            <p className="text-xs text-muted-foreground">
              {stats.completedPharmacyRequests} resep selesai
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Alur Operasional Klinik</CardTitle>
          <CardDescription>
            Pasien bergerak dari registrasi, antrian, pemeriksaan, penunjang/resep/rawat inap, pembayaran, hingga pulang.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {operationalStages.map((stage) => {
              const Icon = stage.icon
              return (
                <Link
                  key={stage.title}
                  href={stage.href}
                  className="group rounded-lg border border-border/60 p-4 transition hover:border-primary/40 hover:bg-muted/30"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center">
                        <Icon className={`h-5 w-5 ${stage.toneClassName}`} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-foreground">{stage.title}</span>
                        <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                          {stage.description}
                        </span>
                      </span>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                    <span className="text-2xl font-bold text-foreground">{stage.value}</span>
                    <Badge variant="secondary" className="text-xs">{stage.detail}</Badge>
                  </div>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Module Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Akses Cepat Modul</CardTitle>
          <CardDescription>
            Pilihan modul utama sesuai peran. Menu lain tetap tersedia melalui sidebar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {quickAccessModules.map((item) => {
              const Icon = item.icon
              const iconColorClassName = getModuleIconColorClass(item.toneClassName)
              return (
                <Button
                  key={item.href}
                  asChild
                  variant="outline"
                  className="group h-full min-h-24 justify-between gap-3 whitespace-normal bg-transparent p-4 text-left"
                >
                  <Link href={item.href}>
                    <span className="flex min-w-0 items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center">
                        <Icon className={`h-5 w-5 ${iconColorClassName}`} />
                      </span>
                      <span className="min-w-0 space-y-1">
                        <span className="block text-sm font-semibold text-foreground">
                          {item.shortTitle ?? item.title}
                        </span>
                        <span className="block text-xs leading-5 text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Link>
                </Button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Metode Pembayaran Diterima</CardTitle>
          <CardDescription>
            Informasi metode pembayaran yang didukung oleh klinik.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Klinik mendukung berbagai metode pembayaran untuk kemudahan Anda, mulai dari tunai, debit, QRIS, hingga asuransi.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentOptions.map((option) => {
              const Icon = option.icon
              return (
                <div
                  key={option.title}
                  className="group block rounded-xl border border-border p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-transparent text-muted-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{option.title}</p>
                      <p className="text-xs text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Download className="w-4 h-4" />
            Laporan Klinik
          </CardTitle>
          <CardDescription>
            Unduh overview sistem lengkap dalam format Excel atau CSV.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Termasuk statistik pasien, dokter, antrian, kunjungan mingguan, dan contoh pasien terbaru.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="gap-2"
              onClick={() => handleDownload("xlsx")}
            >
              <Download className="h-4 w-4" />
              Unduh Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => handleDownload("csv")}
            >
              <ClipboardList className="h-4 w-4" />
              Unduh CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Kunjungan Minggu Ini
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="kunjungan" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status Antrian Hari Ini</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.todayAppointments > 0 ? (
              <div className="flex items-center justify-center">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={queueData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {queueData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-50 text-muted-foreground">
                Belum ada kunjungan hari ini
              </div>
            )}
            <div className="flex justify-center gap-4 mt-4">
              {queueData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs text-muted-foreground">
                    {item.name}: {item.value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ringkasan Hari Ini</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Dokter Aktif</span>
              <Badge variant="secondary">{stats.activeDoctors}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Bed Terpakai</span>
              <Badge>{stats.occupiedBeds}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Pasien Baru Bulan Ini</span>
              <Badge>{stats.newPatientsThisMonth}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="flex items-center gap-2 text-sm text-foreground">
                <Bell className="h-4 w-4 text-muted-foreground" />
                Notifikasi Pending
              </span>
              <Badge variant="secondary">{stats.pendingNotifications}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Antrian Menunggu</span>
              <Badge className="bg-chart-4 text-foreground">{stats.waitingQueue}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Sedang Diperiksa</span>
              <Badge className="bg-chart-1 text-foreground">{stats.inProgress}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Selesai Hari Ini</span>
              <Badge className="bg-chart-2 text-foreground">{stats.completed}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Total Pasien Terdaftar</span>
              <Badge>{stats.totalPatients}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
