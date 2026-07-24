"use client"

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
    CalendarDays,
    ClipboardList,
    Download,
    FlaskConical,
    PackageCheck,
    ReceiptText,
    Stethoscope,
    TrendingUp,
    Users,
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
  const allowedModuleCount = useMemo(
    () => allowedModuleSections.reduce((total, section) => total + section.items.length, 0),
    [allowedModuleSections],
  )
  const allowedModuleHrefSet = useMemo(
    () => new Set(allowedModuleSections.flatMap((section) => section.items.map((item) => item.href))),
    [allowedModuleSections],
  )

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
    const todayRevenue = todayPayments.reduce((total, payment) => total + Number(payment.amount || 0), 0)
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

  const visibleOperationalStages = operationalStages.filter((stage) => allowedModuleHrefSet.has(stage.href))
  const statCards = [
    {
      title: "Pasien Hari Ini",
      value: stats.todayAppointments.toLocaleString("id-ID"),
      detail: `${stats.totalPatients.toLocaleString("id-ID")} total pasien`,
      icon: Users,
      tone: "bg-primary/10 text-primary",
    },
    {
      title: "Pendapatan Hari Ini",
      value: `Rp ${stats.todayRevenue.toLocaleString("id-ID")}`,
      detail: `${stats.todayPayments} transaksi`,
      icon: ReceiptText,
      tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Antrian Aktif",
      value: stats.waitingQueue.toLocaleString("id-ID"),
      detail: `${stats.inProgress} sedang diperiksa`,
      icon: CalendarDays,
      tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      title: "Rawat Inap",
      value: stats.activeAdmissions.toLocaleString("id-ID"),
      detail: `${stats.availableBeds} tempat tidur tersedia`,
      icon: BedDouble,
      tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    },
    {
      title: "Laboratorium",
      value: stats.todayLabResults.toLocaleString("id-ID"),
      detail: `${stats.pendingLabResults} perlu hasil`,
      icon: FlaskConical,
      tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    },
    {
      title: "Farmasi",
      value: stats.activePharmacyRequests.toLocaleString("id-ID"),
      detail: `${stats.completedPharmacyRequests} resep selesai`,
      icon: PackageCheck,
      tone: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    },
  ]

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 pb-6">
      <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card px-5 py-5 shadow-sm sm:px-6">
        <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-gradient-to-l from-primary/10 to-transparent lg:block" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={`Foto profil ${currentUser.name}`}
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-2xl border border-border/60 object-cover shadow-sm"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground shadow-sm">
                {currentUser.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                Dashboard Operasional
              </p>
              <h1 className="truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Selamat Datang, {currentUser.name}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Pantau aktivitas klinik dan akses seluruh modul dari satu halaman.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Badge variant="secondary" className="rounded-full px-3 py-1 capitalize">
              {currentUser.role}
            </Badge>
            <Badge variant="outline" className="rounded-full px-3 py-1">
              {allowedModuleCount} modul tersedia
            </Badge>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title} className="min-w-0 gap-2 rounded-2xl px-3.5 py-3.5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {stat.title}
                </p>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div>
                <p className="truncate text-lg font-bold tracking-tight text-foreground">{stat.value}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">{stat.detail}</p>
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="gap-3 rounded-2xl px-5 py-4 shadow-sm sm:px-6">
        <CardHeader className="flex-row items-center justify-between gap-4 pb-3">
          <div>
            <CardTitle className="text-base">Alur Operasional Klinik</CardTitle>
            <CardDescription className="mt-1">Status pelayanan pasien hari ini.</CardDescription>
          </div>
          <Badge variant="outline" className="hidden shrink-0 rounded-full sm:inline-flex">
            {visibleOperationalStages.length} tahapan
          </Badge>
        </CardHeader>
        <CardContent className="px-0">
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
            {visibleOperationalStages.map((stage) => {
              const Icon = stage.icon
              return (
                <Link
                  key={stage.title}
                  href={stage.href}
                  className="group min-w-0 rounded-xl border border-border/60 bg-background/40 p-3 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/70">
                      <Icon className={`h-4 w-4 ${stage.toneClassName}`} />
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <p className="mt-2 truncate text-xs font-semibold text-foreground">{stage.title}</p>
                  <div className="mt-2 border-t border-border/60 pt-2">
                    <span className="block text-lg font-bold text-foreground">{stage.value}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{stage.detail}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="module-heading" className="space-y-3">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="module-heading" className="text-lg font-bold tracking-tight text-foreground">
              Pusat Modul Klinik
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Pilih fitur berdasarkan kelompok kerja.</p>
          </div>
          <Badge variant="secondary" className="w-fit rounded-full px-3 py-1">
            {allowedModuleSections.length} kelompok · {allowedModuleCount} modul
          </Badge>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {allowedModuleSections.map((section) => (
            <Card key={section.id} className="h-full gap-2 rounded-2xl px-3.5 py-3.5 shadow-sm">
              <CardHeader className="pb-2.5">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-sm">{section.label}</CardTitle>
                  <Badge variant="outline" className="rounded-full text-[11px]">
                    {section.items.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-1 px-0">
                {section.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-2 transition hover:border-border/70 hover:bg-muted/50"
                    >
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.toneClassName}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                        {item.shortTitle ?? item.title}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  )
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Kunjungan Minggu Ini
            </CardTitle>
            <CardDescription>Perbandingan jumlah kunjungan pasien dalam tujuh hari.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                  }}
                />
                <Bar dataKey="kunjungan" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Status Antrian Hari Ini</CardTitle>
            <CardDescription>Distribusi pasien pada setiap status layanan.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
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
                        borderRadius: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                Belum ada kunjungan hari ini
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-4">
              {queueData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-xs text-muted-foreground">
                    {item.name}: {item.value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-3 rounded-2xl py-4 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Ringkasan Hari Ini</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
            {[
              ["Dokter Aktif", stats.activeDoctors],
              ["Tempat Tidur Terpakai", stats.occupiedBeds],
              ["Pasien Baru Bulan Ini", stats.newPatientsThisMonth],
              ["Notifikasi Tertunda", stats.pendingNotifications],
              ["Antrian Menunggu", stats.waitingQueue],
              ["Sedang Diperiksa", stats.inProgress],
              ["Selesai Hari Ini", stats.completed],
              ["Total Pasien Terdaftar", stats.totalPatients],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-xl border border-border/60 bg-background/40 px-3 py-2.5">
                <span className="block truncate text-[11px] text-muted-foreground">{label}</span>
                <span className="mt-1 block text-base font-bold text-foreground">{value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="flex-row items-center justify-between gap-4 rounded-2xl px-5 py-4 shadow-sm">
          <CardHeader className="flex-1 border-0 pb-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Download className="h-4 w-4 text-primary" />
              Laporan Klinik
            </CardTitle>
            <CardDescription>Unduh ringkasan operasional dalam Excel atau CSV.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" className="gap-2" onClick={() => handleDownload("xlsx")}>
                <Download className="h-4 w-4" />
                Unduh Excel
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => handleDownload("csv")}>
                <ClipboardList className="h-4 w-4" />
                Unduh CSV
              </Button>
            </div>
          </CardContent>
      </Card>
    </div>
  )
}
