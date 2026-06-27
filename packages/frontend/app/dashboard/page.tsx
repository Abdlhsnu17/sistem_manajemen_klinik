"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Appointment, Doctor, Patient, User } from "@/lib/auth-types";
import { getCurrentUser } from "@/lib/auth-utils";
import {
    getAppointments,
    getDoctors,
    getPatients,
    getTodayAppointments,
} from "@/lib/clinic-utils";
import { getAllowedModuleSections } from "@/lib/module-registry";
import {
    Activity,
    ArrowRight,
    CalendarDays,
    ClipboardList,
    CreditCard,
    Download,
    QrCode,
    Shield,
    ShieldCheck,
    Stethoscope,
    TrendingUp,
    Users,
    Wallet
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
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

type DashboardState = {
  loading: boolean
  error: string | null
  stats: {
    totalPatients: number
    newPatientsThisMonth: number
    totalDoctors: number
    activeDoctors: number
    todayAppointments: number
    waitingQueue: number
    inProgress: number
    completed: number
  }
  weeklyData: { name: string; kunjungan: number }[]
  queueData: { name: string; value: number; color: string }[]
  patientsList: Patient[]
  doctorsList: Doctor[]
  appointmentsList: Appointment[]
}

type DashboardAction =
  | { type: "FETCH_START" }
  | { type: "FETCH_SUCCESS"; payload: Omit<DashboardState, "loading" | "error"> }
  | { type: "FETCH_ERROR"; payload: { error: string } }

const initialState: DashboardState = {
  loading: true,
  stats: {
    totalPatients: 0,
    newPatientsThisMonth: 0,
    totalDoctors: 0,
    activeDoctors: 0,
    todayAppointments: 0,
    waitingQueue: 0,
    inProgress: 0,
    completed: 0,
  },
  error: null,
  weeklyData: [],
  queueData: [],
  patientsList: [],
  doctorsList: [],
  appointmentsList: [],
}

type ReportRow = {
  section: string
  description: string
  value: string
  detail?: string
}

function buildReportRows(args: {
  state: Omit<DashboardState, "loading">
  doctors: Doctor[]
  patients: Patient[]
  appointments: Appointment[]
}): ReportRow[] {
  const { state, doctors, patients, appointments } = args
  const { stats, weeklyData, queueData } = state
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
  return `"${String(value).replace(/\"/g, '""')}"`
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
  return [header.map(sanitizeForCsv).join(","), ...body].join("\r\n")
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
  "super-admin": [
    "/pasien",
    "/pengguna",
    "/layanan",
    "/dokter",
    "/pengaturan",
    "/laporan",
  ],
  admin: [
    "/pasien",
    "/antrian",
    "/rekam-medis",
    "/farmasi",
    "/pembayaran",
    "/laporan",
  ],
  "admin-ruangan": [
    "/pasien",
    "/antrian",
    "/rawat-inap",
    "/rekam-medis",
    "/laboratorium",
    "/pembayaran",
  ],
  dokter: ["/antrian", "/rekam-medis", "/laboratorium", "/pasien"],
  perawat: ["/antrian", "/rawat-inap", "/rekam-medis", "/laboratorium", "/pasien"],
  bidan: ["/antrian", "/rekam-medis", "/laboratorium", "/pasien"],
  resepsionis: ["/pasien", "/antrian", "/pembayaran", "/asuransi", "/komunikasi"],
  apoteker: ["/farmasi", "/obat", "/pembayaran"],
  "analis-lab": ["/laboratorium"],
}

function dashboardReducer(state: DashboardState, action: DashboardAction): DashboardState {
  switch (action.type) {
    case "FETCH_START":
      return { ...state, loading: true, error: null }
    case "FETCH_SUCCESS":
      return { ...state, loading: false, error: null, ...action.payload }
    case "FETCH_ERROR":
      return { ...state, loading: false, error: action.payload.error }
    default:
      return state
  }
}

export default function DashboardPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<Omit<User, "password"> | null>(null)
  const [state, dispatch] = useReducer(dashboardReducer, initialState)
  const { loading, error, stats, weeklyData, queueData, patientsList, doctorsList, appointmentsList } = state

  const allowedModuleSections = useMemo(
    () => getAllowedModuleSections(currentUser?.role),
    [currentUser?.role],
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

  const reportRows = useMemo(
    () =>
      buildReportRows({
        state,
        doctors: doctorsList,
        patients: patientsList,
        appointments: appointmentsList,
      }),
    [state, doctorsList, patientsList, appointmentsList],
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

  const loadStats = useCallback(async () => {
    try {
      dispatch({ type: "FETCH_START" })
      const [
        patientsResponse,
        doctorsResponse,
        todayApptsResponse,
        allApptsResponse,
      ] = await Promise.allSettled([
        getPatients(),
        getDoctors(),
        getTodayAppointments(),
        getAppointments(),
      ])

      const patients =
        patientsResponse.status === "fulfilled" ? patientsResponse.value : []
      const doctors =
        doctorsResponse.status === "fulfilled" ? doctorsResponse.value : []
      const todayAppts =
        todayApptsResponse.status === "fulfilled" ? todayApptsResponse.value : []
      const allAppts =
        allApptsResponse.status === "fulfilled" ? allApptsResponse.value : []

      const thisMonth = new Date()
      thisMonth.setDate(1)
      const newPatientsThisMonth = patients.filter(
        (p) => new Date(p.createdAt) >= thisMonth
      ).length

      const waiting = todayAppts.filter((a) => a.status === "Menunggu").length
      const inProgress = todayAppts.filter(
        (a) => a.status === "Dipanggil" || a.status === "Diperiksa"
      ).length
      const completed = todayAppts.filter((a) => a.status === "Selesai").length

      const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]
      const weekData = days.map((day, index) => {
        const date = new Date()
        const currentDayIndex = date.getDay()
        const diff = index - currentDayIndex
        date.setDate(date.getDate() + diff)
        const dateStr = date.toISOString().split("T")[0]
        const count = allAppts.filter((a) => a.date === dateStr).length
        return { name: day, kunjungan: count }
      })

      dispatch({
        type: "FETCH_SUCCESS",
        payload: {
          patientsList: patients,
          doctorsList: doctors,
          appointmentsList: allAppts,
          stats: {
            totalPatients: patients.length,
            newPatientsThisMonth,
            totalDoctors: doctors.length,
            activeDoctors: doctors.filter((d) => d.status === "Aktif").length,
            todayAppointments: todayAppts.length,
            waitingQueue: waiting,
            inProgress,
            completed,
          },
          weeklyData: weekData,
          queueData: [
            { name: "Menunggu", value: waiting, color: "hsl(var(--chart-4))" },
            { name: "Diperiksa", value: inProgress, color: "hsl(var(--chart-1))" },
            { name: "Selesai", value: completed, color: "hsl(var(--chart-2))" },
          ],
        },
      })
    } catch (error) {
      console.error("Failed to load dashboard stats", error)
      dispatch({
        type: "FETCH_ERROR",
        payload: { error: error instanceof Error ? error.message : "Gagal memuat data." },
      })
    }
  }, [])

  useEffect(() => {
    void loadStats()
    const interval = setInterval(() => {
      void loadStats()
    }, 30000)
    return () => clearInterval(interval)
  }, [loadStats])

  if (!currentUser) return null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">
          Selamat Datang, {currentUser.name}
        </h1>
        </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Pasien
            </CardTitle>
            <Users className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.totalPatients}</div>
            <p className="text-xs text-muted-foreground">
              +{stats.newPatientsThisMonth} bulan ini
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Dokter Aktif
            </CardTitle>
            <Stethoscope className="w-4 h-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.activeDoctors}</div>
            <p className="text-xs text-muted-foreground">
              dari {stats.totalDoctors} dokter
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Kunjungan Hari Ini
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
              Sedang Dilayani
            </CardTitle>
            <Activity className="w-4 h-4 text-chart-5" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.inProgress}</div>
            <p className="text-xs text-muted-foreground">{stats.completed} selesai</p>
          </CardContent>
        </Card>
      </div>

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
              return (
                <Button
                  key={item.href}
                  asChild
                  variant="outline"
                  className="group h-full min-h-24 justify-between gap-3 whitespace-normal bg-transparent p-4 text-left"
                >
                  <Link href={item.href}>
                    <span className="flex min-w-0 items-start gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${item.toneClassName}`}
                      >
                        <Icon className="h-5 w-5" />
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
          <CardTitle className="text-base">Fasilitas Pembayaran</CardTitle>
          <CardDescription>
            Pilih metode yang sesuai lalu ikuti tautan resmi untuk menyelesaikan pembayaran.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Klinik mendukung tunai, debit bank, QRIS, asuransi swasta, dan BPJS. Setiap opsi mengarah ke laman resmi terkait.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentOptions.map((option) => {
              const Icon = option.icon
              return (
                <a
                  key={option.title}
                  href={option.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group block rounded-xl border border-border p-4 transition hover:border-primary/80 hover:bg-primary/5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-transparent text-muted-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{option.title}</p>
                      <p className="text-xs text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                </a>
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
          <CardTitle className="text-base">Ringkasan Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Total Pasien Terdaftar</span>
              <Badge>{stats.totalPatients}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Dokter Tersedia</span>
              <Badge variant="secondary">{stats.activeDoctors}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Antrian Menunggu</span>
              <Badge className="bg-chart-4 text-foreground">{stats.waitingQueue}</Badge>
            </div>
            <div className="flex justify-between items-center rounded-lg border border-border/60 bg-transparent p-3">
              <span className="text-sm text-foreground">Selesai Hari Ini</span>
              <Badge className="bg-chart-2 text-foreground">{stats.completed}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
