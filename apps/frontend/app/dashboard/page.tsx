"use client"

import { AlertsSummaryBanner } from "@/components/alerts-summary-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { useClinicData } from "@/hooks/use-clinic-data"
import { resolveMediaUrl } from "@/lib/api-base"
import type { Appointment, Bed, BillingRecord, LabOrder, Medicine, Patient, RadiologyOrder, User } from "@/lib/auth-types"
import { getCurrentUser } from "@/lib/auth-utils"
import { getAllowedModuleHrefs, loadRoleAccessSettings, ROLE_ACCESS_CHANGED_EVENT } from "@/lib/role-access"
import { Activity, AlertTriangle, ArrowRight, BedDouble, CircleDollarSign, ClipboardPlus, FlaskConical, PackageX, Radiation, ReceiptText, Users } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })
const shortDate = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" })
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
const plainDate = (value: string) => value.slice(0, 10)

export default function DashboardPage() {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<Omit<User, "password"> | null>(null)
  const [roleAccessSettings, setRoleAccessSettings] = useState(loadRoleAccessSettings)
  const { data: appointments } = useClinicData<Appointment>("appointments")
  const { data: patients } = useClinicData<Patient>("patients")
  const { data: medicines } = useClinicData<Medicine>("medicines")
  const { data: beds } = useClinicData<Bed>("beds")
  const { data: bills } = useClinicData<BillingRecord>("billing-records")
  const { data: labOrders } = useClinicData<LabOrder>("lab-orders")
  const { data: radiologyOrders } = useClinicData<RadiologyOrder>("radiology-orders")
  const userRole = currentUser?.role
  const allowedHrefs = useMemo(() => getAllowedModuleHrefs(userRole, roleAccessSettings), [roleAccessSettings, userRole])
  const avatarUrl = resolveMediaUrl(currentUser?.avatarUrl, process.env.NEXT_PUBLIC_API_URL)

  useEffect(() => { const user = getCurrentUser(); if (!user) router.push("/login"); else setCurrentUser(user) }, [router])
  useEffect(() => { const sync = () => setRoleAccessSettings(loadRoleAccessSettings()); window.addEventListener(ROLE_ACCESS_CHANGED_EVENT, sync); window.addEventListener("storage", sync); return () => { window.removeEventListener(ROLE_ACCESS_CHANGED_EVENT, sync); window.removeEventListener("storage", sync) } }, [])

  const data = useMemo(() => {
    const today = dateKey(new Date())
    const todayAppointments = appointments.filter((item) => plainDate(item.date) === today)
    const activeQueue = todayAppointments.filter((item) => ["Menunggu", "Dipanggil", "Diperiksa"].includes(item.status))
    const visits = Array.from({ length: 7 }, (_, index) => { const day = new Date(); day.setDate(day.getDate() - 6 + index); const key = dateKey(day); return { label: shortDate.format(day), kunjungan: appointments.filter((item) => plainDate(item.date) === key).length } })
    return {
      todayAppointments, activeQueue, visits,
      statuses: ["Menunggu", "Dipanggil", "Diperiksa", "Selesai"].map((status) => ({ status, jumlah: todayAppointments.filter((item) => item.status === status).length })),
      lowStock: medicines.filter((item) => item.stock <= item.minStock || item.status !== "Tersedia"),
      occupiedBeds: beds.filter((item) => item.status === "occupied").length,
      revenue: bills.filter((item) => plainDate(item.createdAt) === today).reduce((sum, item) => sum + item.paidAmount + item.insurancePaidAmount, 0),
      pendingLabs: labOrders.filter((item) => !["reviewed", "cancelled"].includes(item.status)).length,
      pendingRadiology: radiologyOrders.filter((item) => !["reviewed", "cancelled"].includes(item.status)).length,
      pendingBills: bills.filter((item) => !["paid", "cancelled"].includes(item.status)).length,
    }
  }, [appointments, beds, bills, labOrders, medicines, radiologyOrders])
  const quickActions = [{ href: "/antrian", label: "Daftarkan pasien", icon: Users }, { href: "/pemeriksaan", label: "Pemeriksaan", icon: ClipboardPlus }, { href: "/pembayaran", label: "Buat tagihan", icon: CircleDollarSign }, { href: "/farmasi", label: "Kelola resep", icon: PackageX }].filter((item) => allowedHrefs.has(item.href))
  if (!currentUser) return null
  const metrics = [
    { label: "Kunjungan hari ini", value: data.todayAppointments.length, hint: `${data.activeQueue.length} masih dalam antrian`, icon: Users, tone: "text-primary bg-primary/10" },
    { label: "Antrian aktif", value: data.activeQueue.length, hint: "Menunggu, dipanggil, diperiksa", icon: Activity, tone: "text-amber-600 bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300" },
    { label: "Bed terisi", value: `${data.occupiedBeds}/${beds.length}`, hint: beds.length ? `${beds.length - data.occupiedBeds} bed tersedia · ${patients.length} pasien` : `${patients.length} pasien terdaftar`, icon: BedDouble, tone: "text-indigo-600 bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300" },
    { label: "Penerimaan hari ini", value: rupiah.format(data.revenue), hint: "Pasien dan asuransi", icon: CircleDollarSign, tone: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300" },
  ]
  return <div className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
    <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card px-5 py-5 shadow-sm sm:px-6"><div className="absolute inset-y-0 right-0 hidden w-1/3 bg-linear-to-l from-primary/10 to-transparent lg:block" /><div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div className="flex min-w-0 items-center gap-4">{avatarUrl ? <Image src={avatarUrl} alt={`Foto profil ${currentUser.name}`} width={56} height={56} className="h-14 w-14 shrink-0 rounded-2xl border border-border/60 object-cover shadow-sm" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">{currentUser.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}</div>}<div className="min-w-0"><p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Dashboard Operasional</p><h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">Selamat datang, {currentUser.name}</h1><p className="mt-1 text-sm text-muted-foreground">Pantau aktivitas klinik hari ini secara cepat.</p></div></div><Badge variant="secondary" className="w-fit rounded-full px-3 py-1 capitalize">{currentUser.role}</Badge></div></section>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => { const Icon = metric.icon; return <Card key={metric.label} className="gap-0 rounded-2xl shadow-sm"><CardContent className="flex items-start justify-between p-4"><div><p className="text-sm text-muted-foreground">{metric.label}</p><p className="mt-1 text-2xl font-bold tracking-tight">{metric.value}</p><p className="mt-1 text-xs text-muted-foreground">{metric.hint}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.tone}`}><Icon className="h-5 w-5" /></span></CardContent></Card> })}</section>
    <AlertsSummaryBanner />
    <section><div className="mb-3 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-600" /><h2 className="text-lg font-bold tracking-tight">Perlu ditindaklanjuti</h2></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{ label: "Stok obat rendah", count: data.lowStock.length, href: "/farmasi", icon: PackageX, detail: "Periksa ketersediaan obat" }, { label: "Lab belum ditinjau", count: data.pendingLabs, href: "/laboratorium", icon: FlaskConical, detail: "Hasil menunggu verifikasi" }, { label: "Radiologi belum ditinjau", count: data.pendingRadiology, href: "/radiologi", icon: Radiation, detail: "Laporan menunggu verifikasi" }, { label: "Tagihan belum selesai", count: data.pendingBills, href: "/pembayaran", icon: ReceiptText, detail: "Butuh tindak lanjut kasir" }].filter((item) => allowedHrefs.has(item.href)).map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} className="group"><Card className="h-full gap-0 transition group-hover:border-primary/40 group-hover:shadow-sm"><CardContent className="flex items-center gap-3 p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600"><Icon className="h-5 w-5" /></span><div className="min-w-0 flex-1"><p className="text-2xl font-bold">{item.count}</p><p className="truncate text-sm font-medium">{item.label}</p><p className="truncate text-xs text-muted-foreground">{item.detail}</p></div><ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" /></CardContent></Card></Link> })}</div></section>
    <section className="grid gap-5 xl:grid-cols-5"><Card className="xl:col-span-3"><CardHeader><CardTitle className="text-base">Tren kunjungan</CardTitle><p className="text-sm text-muted-foreground">Jumlah kunjungan dalam 7 hari terakhir</p></CardHeader><CardContent><ChartContainer config={{ kunjungan: { label: "Kunjungan", color: "hsl(var(--primary))" } }} className="h-[240px] w-full"><LineChart data={data.visits} margin={{ left: -18, right: 10 }}><CartesianGrid vertical={false} /><XAxis dataKey="label" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><ChartTooltip content={<ChartTooltipContent />} /><Line type="monotone" dataKey="kunjungan" stroke="var(--color-kunjungan)" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ChartContainer></CardContent></Card><Card className="xl:col-span-2"><CardHeader><CardTitle className="text-base">Status antrian hari ini</CardTitle><p className="text-sm text-muted-foreground">Distribusi pelayanan pasien</p></CardHeader><CardContent><ChartContainer config={{ jumlah: { label: "Pasien", color: "hsl(var(--chart-2))" } }} className="h-[240px] w-full"><BarChart data={data.statuses} layout="vertical" margin={{ left: 12, right: 12 }}><CartesianGrid horizontal={false} /><XAxis type="number" allowDecimals={false} hide /><YAxis dataKey="status" type="category" width={72} tickLine={false} axisLine={false} /><ChartTooltip content={<ChartTooltipContent />} /><Bar dataKey="jumlah" fill="var(--color-jumlah)" radius={[0, 5, 5, 0]} /></BarChart></ChartContainer></CardContent></Card></section>
    <section className="grid gap-5 xl:grid-cols-3"><Card className="xl:col-span-2"><CardHeader className="flex-row items-center justify-between"><div><CardTitle className="text-base">Antrian pasien hari ini</CardTitle><p className="mt-1 text-sm text-muted-foreground">Prioritaskan pasien yang masih menunggu pelayanan.</p></div><Button asChild variant="ghost" size="sm"><Link href="/antrian">Lihat antrian <ArrowRight className="ml-1 h-4 w-4" /></Link></Button></CardHeader><CardContent className="space-y-2">{data.activeQueue.slice(0, 5).map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl border p-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-bold">{item.queueNumber}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.patientName}</p><p className="truncate text-xs text-muted-foreground">{item.doctorName} · {item.time}</p></div><Badge variant={item.status === "Menunggu" ? "secondary" : "default"}>{item.status}</Badge></div>)}{data.activeQueue.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada antrian aktif hari ini.</p>}</CardContent></Card><Card><CardHeader><CardTitle className="text-base">Aksi cepat</CardTitle><p className="text-sm text-muted-foreground">Mulai tugas yang paling sering dilakukan.</p></CardHeader><CardContent className="grid gap-2">{quickActions.map((action) => { const Icon = action.icon; return <Button key={action.href} asChild variant="outline" className="justify-start"><Link href={action.href}><Icon className="mr-2 h-4 w-4 text-primary" />{action.label}</Link></Button> })}<div className="mt-3 rounded-xl bg-amber-500/10 p-3 text-sm"><p className="font-medium">Stok perlu perhatian</p><p className="mt-1 text-muted-foreground">{data.lowStock.length} obat berada di bawah stok minimum atau tidak tersedia.</p><Link href="/farmasi" className="mt-2 inline-flex items-center font-medium text-primary">Kelola stok <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link></div></CardContent></Card></section>
  </div>
}
