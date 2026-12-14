"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import type { LogbookDailyDetail, LogbookStatus } from "@/lib/auth-types"
import { apiClient } from "@/lib/api-client"
import { getCurrentUser } from "@/lib/auth-utils"
import { CheckCircle2, ClipboardPenLine, Plus, RefreshCw, ShieldCheck } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

const today = () => new Date().toISOString().slice(0, 10)
const statusLabel: Record<LogbookStatus, string> = { menunggu: "Menunggu validasi", disetujui: "Disetujui", "perlu-revisi": "Perlu revisi" }

export default function LogbookPage() {
  const { toast } = useToast()
  const user = getCurrentUser()
  const [date, setDate] = useState(today)
  const [detail, setDetail] = useState<LogbookDailyDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ activity: "", quantity: "", criteria: "", file: null as File | null, progress: "0", notes: "" })

  const load = useCallback(async () => {
    setLoading(true)
    try { setDetail(await apiClient.getLogbookDaily(date)) }
    catch (error) { toast({ title: "Logbook tidak dapat dimuat", description: error instanceof Error ? error.message : undefined, variant: "destructive" }) }
    finally { setLoading(false) }
  }, [date, toast])
  useEffect(() => { void load() }, [load])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      await apiClient.createLogbookEntry({ entryDate: date, activity: form.activity, quantity: form.quantity || undefined, criteria: form.criteria || undefined, progress: Number(form.progress), notes: form.notes || undefined }, form.file ?? undefined)
      setForm({ activity: "", quantity: "", criteria: "", file: null, progress: "0", notes: "" })
      setDialogOpen(false)
      toast({ title: "Logbook tersimpan", description: "Entri dikirim untuk validasi." })
      await load()
    } catch (error) { toast({ title: "Gagal menyimpan", description: error instanceof Error ? error.message : undefined, variant: "destructive" }) }
    finally { setSaving(false) }
  }

  const validate = async (id: string, status: Extract<LogbookStatus, "disetujui" | "perlu-revisi">) => {
    try { await apiClient.validateLogbookEntry(id, status); toast({ title: status === "disetujui" ? "Entri disetujui" : "Entri dikembalikan untuk revisi" }); await load() }
    catch (error) { toast({ title: "Validasi gagal", description: error instanceof Error ? error.message : undefined, variant: "destructive" }) }
  }

  const percentage = detail?.percentage ?? 0
  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
      <div><h1 className="flex items-center gap-2 text-2xl font-bold"><ClipboardPenLine className="h-6 w-6 text-primary" />Logbook Harian</h1><p className="text-sm text-muted-foreground">Catat pekerjaan sesuai peran. Aktivitas perubahan data dari sistem ikut ditampilkan sebagai bukti pendukung.</p></div>
      <div className="flex gap-2"><Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Muat ulang</Button><Button onClick={() => setDialogOpen(true)}><Plus className="mr-2 h-4 w-4" />Tambah kegiatan</Button></div>
    </div>

    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
      <Card><CardHeader className="pb-3"><CardTitle className="text-base">Tanggal logbook</CardTitle></CardHeader><CardContent><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></CardContent></Card>
      <Card><CardHeader className="pb-2"><CardDescription>Progres hari ini</CardDescription><CardTitle className="text-3xl">{percentage}%</CardTitle></CardHeader><CardContent><Progress value={percentage} /><p className="mt-2 text-xs text-muted-foreground">{detail?.hasEntry ? `${detail.entryCount} entri diisi` : "Belum ada isian — persentase tidak dihitung."}</p></CardContent></Card>
    </div>

    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle className="border-b-2 border-primary pb-3 text-center text-xl text-primary">▣ Catatan Kegiatan Harian</DialogTitle></DialogHeader><form onSubmit={submit} className="grid gap-3"><div><Label>Waktu Pelaksanaan</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div><div><Label>Kuantitas</Label><Select value={form.quantity} onValueChange={(quantity) => setForm({ ...form, quantity })}><SelectTrigger><SelectValue placeholder="-- Pilih Kuantitas --" /></SelectTrigger><SelectContent>{["1 kegiatan", "2–5 kegiatan", "6–10 kegiatan", "> 10 kegiatan"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div><div><Label>Rincian Kegiatan</Label><Textarea required value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} placeholder="Tuliskan rincian kegiatan. Tautan (https://...) akan otomatis terdeteksi." className="min-h-28" /></div><div><Label>Dokumen Pendukung <span className="font-normal text-muted-foreground">Maksimal 2 MB. Format: PDF, DOC, DOCX, JPG, PNG, JPEG, XLSX, XLS, PPT, PPTX, ZIP, RAR.</span></Label><Input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xls,.xlsx,.ppt,.pptx,.zip,.rar" onChange={(e) => { const file = e.target.files?.[0]; if (file && file.size > 2 * 1024 * 1024) { toast({ title: "Ukuran dokumen maksimal 2 MB", variant: "destructive" }); e.target.value = ""; return }; setForm({ ...form, file: file ?? null }) }} /></div><div><Label>Kriteria</Label><Select value={form.criteria} onValueChange={(criteria) => setForm({ ...form, criteria })}><SelectTrigger><SelectValue placeholder="-- Pilih --" /></SelectTrigger><SelectContent>{["Sangat Baik", "Baik", "Cukup", "Perlu Perbaikan"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div><div><Label>Progres</Label><Select value={form.progress} onValueChange={(progress) => setForm({ ...form, progress })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{[0,25,50,75,100].map((value) => <SelectItem key={value} value={String(value)}>{value}%</SelectItem>)}</SelectContent></Select></div><div><Label>Catatan</Label><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Opsional" /></div><Button className="mt-2 w-full" disabled={saving}>{saving ? "Menyimpan..." : "▣ Simpan"}</Button></form></DialogContent></Dialog>

    <Card><CardHeader><CardTitle>Entri pada {date}</CardTitle><CardDescription>{detail?.approvedCount ?? 0} disetujui · {detail?.pendingCount ?? 0} menunggu validasi</CardDescription></CardHeader><CardContent>{!detail?.entries.length && !loading ? <p className="text-sm text-muted-foreground">Belum ada logbook pada tanggal ini.</p> : <div className="overflow-x-auto rounded-md border"><Table><TableHeader><TableRow><TableHead className="whitespace-nowrap">Waktu</TableHead><TableHead className="whitespace-nowrap">Kuantitas</TableHead><TableHead className="min-w-72">Rincian kegiatan</TableHead><TableHead className="whitespace-nowrap">Dokumen</TableHead><TableHead className="whitespace-nowrap">Kriteria</TableHead><TableHead className="min-w-32">Progres</TableHead><TableHead className="whitespace-nowrap">Validasi</TableHead><TableHead className="whitespace-nowrap">Aksi</TableHead></TableRow></TableHeader><TableBody>{detail?.entries.map((entry) => <TableRow key={entry.id}><TableCell className="whitespace-nowrap">{new Date(`${entry.entryDate}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</TableCell><TableCell>{entry.quantity || "-"}</TableCell><TableCell><p className="font-medium">{entry.activity}</p>{entry.notes && <p className="mt-1 text-xs text-muted-foreground">{entry.notes}</p>}</TableCell><TableCell className="max-w-36 truncate" title={entry.supportingDocumentName}>{entry.supportingDocumentName || "-"}</TableCell><TableCell>{entry.criteria || "-"}</TableCell><TableCell><div className="flex min-w-28 items-center gap-2"><Progress value={entry.progress} /><span className="text-xs font-medium">{entry.progress}%</span></div></TableCell><TableCell><Badge variant={entry.status === "disetujui" ? "default" : "secondary"}>{statusLabel[entry.status]}</Badge>{entry.validatedBy && <p className="mt-1 text-xs text-muted-foreground">{entry.validatedBy}</p>}</TableCell><TableCell>{user?.role === "admin" && entry.status === "menunggu" ? <div className="flex gap-1"><Button size="sm" onClick={() => void validate(entry.id, "disetujui")}><CheckCircle2 className="h-4 w-4" /><span className="sr-only">Setujui</span></Button><Button size="sm" variant="outline" onClick={() => void validate(entry.id, "perlu-revisi")}>Revisi</Button></div> : "-"}</TableCell></TableRow>)}</TableBody></Table></div>}</CardContent></Card>

    <Card><CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Aktivitas sistem</CardTitle><CardDescription>Perubahan data yang dilakukan melalui akses role Anda pada tanggal tersebut.</CardDescription></CardHeader><CardContent>{detail?.systemActivities.length ? <div className="space-y-2">{detail.systemActivities.map((activity) => <div key={activity.id} className="rounded border px-3 py-2 text-sm"><span className="font-medium capitalize">{activity.action}</span> · {activity.collection} <span className="text-muted-foreground">({new Date(activity.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })})</span></div>)}</div> : <p className="text-sm text-muted-foreground">Tidak ada aktivitas sistem pada tanggal ini.</p>}</CardContent></Card>
  </div>
}
