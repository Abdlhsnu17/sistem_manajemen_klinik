"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import type { LabResult, Patient } from "@/lib/auth-types"
import { createLabResult, deleteLabResult, formatDate, getLabResults, getPatients } from "@/lib/clinic-utils"
import { FlaskConical, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

const defaultTests = [
  "Hemoglobin",
  "Kolesterol Total",
  "Gula Darah Puasa / HbA1c",
  "Fungsi Hati (SGOT / SGPT)",
  "Kreatinin",
]

export default function LaboratoriumPage() {
  const [activeTests, setActiveTests] = useState<string[]>(["Hemoglobin", "Gula Darah Puasa / HbA1c"])
  const [customTest, setCustomTest] = useState("")
  const [patients, setPatients] = useState<Patient[]>([])
  const [labResults, setLabResults] = useState<LabResult[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState("")
  const [testValues, setTestValues] = useState<Record<string, string>>({})
  const [labNotes, setLabNotes] = useState("")
  const [feedback, setFeedback] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (typeof window === "undefined") return
    let isCancelled = false

    const loadData = async () => {
      try {
        const [fetchedPatients, fetchedLabResults] = await Promise.all([
          getPatients(),
          getLabResults(),
        ])
        if (isCancelled) return
        setPatients(fetchedPatients)
        setLabResults(fetchedLabResults)
      } catch (error) {
        console.error("Gagal memuat data laboratorium:", error)
      }
    }

    loadData()

    return () => {
      isCancelled = true
    }
  }, [])

  const toggleTest = (test: string) => {
    setActiveTests((prev) =>
      prev.includes(test) ? prev.filter((item) => item !== test) : [...prev, test]
    )
  }

  const addCustomTest = () => {
    const trimmed = customTest.trim()
    if (!trimmed) return
    setActiveTests((prev) => [...prev, trimmed])
    setCustomTest("")
  }

  const resetToDefault = () => {
    setActiveTests(["Hemoglobin", "Gula Darah Puasa / HbA1c"])
  }

  const selectedPatientLabResults = selectedPatientId
    ? labResults
        .filter((result) => result.patientId === selectedPatientId)
        .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime())
    : []

  const handleResultChange = (test: string, value: string) => {
    setTestValues((prev) => ({ ...prev, [test]: value }))
  }

  const handleSaveResults = async () => {
    if (!selectedPatientId) {
      setFeedback("Pilih pasien terlebih dahulu agar hasil tersimpan ke EMR.")
      return
    }

    if (activeTests.length === 0) {
      setFeedback("Aktifkan minimal satu tes laboratorium.")
      return
    }

    const entries = activeTests
      .map((test) => ({
        test,
        value: (testValues[test] ?? "").trim(),
      }))
      .filter((item) => item.value)

    if (entries.length === 0) {
      setFeedback("Isi nilai minimal satu tes sebelum menyimpan.")
      return
    }

    const timestamp = new Date().toISOString()
    const newResults: LabResult[] = entries.map((entry, index) => ({
      id: `${timestamp}-${entry.test}-${index}`,
      patientId: selectedPatientId,
      testName: entry.test,
      resultValue: entry.value,
      notes: labNotes.trim() || undefined,
      performedAt: timestamp,
      createdAt: timestamp,
    }))

    try {
      const createdResults = await Promise.all(
        newResults.map((result) =>
          createLabResult({
            patientId: result.patientId,
            testName: result.testName,
            resultValue: result.resultValue,
            notes: result.notes,
            performedAt: result.performedAt,
          })
        )
      )

      setLabResults((prev) => [...prev, ...createdResults])
      setFeedback("Hasil laboratorium tersimpan otomatis di EMR pasien.")
      setLabNotes("")
      setTestValues({})
    } catch (error) {
      console.error("Gagal menyimpan hasil laboratorium:", error)
      setFeedback("Gagal menyimpan hasil laboratorium. Silakan coba lagi.")
    }
  }

  const handleResetInputs = () => {
    setLabNotes("")
    setTestValues({})
    setFeedback(null)
  }

  const handleDeleteResult = async (resultId: string) => {
    if (!confirm("Hapus hasil pemeriksaan ini dari catatan pasien?")) return
    try {
      await deleteLabResult(resultId)
      setLabResults((prev) => prev.filter((result) => result.id !== resultId))
      setFeedback("Hasil pemeriksaan berhasil dihapus.")
    } catch (error) {
      console.error("Gagal menghapus hasil pemeriksaan:", error)
      setFeedback("Gagal menghapus hasil pemeriksaan. Silakan coba lagi.")
    }
  }

  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId)

  const hasResultValues = activeTests.some(
    (test) => (testValues[test] ?? "").trim().length > 0
  )

  const resultsForDisplay = selectedPatient
    ? selectedPatientLabResults
    : [...labResults].sort(
        (a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
      )
  const previewResults = resultsForDisplay.slice(0, 6)
  const resolvePatientName = (id: string) =>
    patients.find((patient) => patient.id === id)?.name ?? "Pasien tidak ditemukan"

  return (
    <div className="space-y-6">
      <Card className="max-w-4xl">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <FlaskConical className="h-6 w-6 text-primary" />
            <CardTitle className="text-2xl font-semibold text-foreground">
              Pengecekan Laboratorium
            </CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            Kelola daftar tes laboratorium standar yang bisa langsung dicatat ke rekam medis pasien.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="patient-select">Pasien</Label>
              <Select
                value={selectedPatientId}
                onValueChange={setSelectedPatientId}
              >
                <SelectTrigger id="patient-select">
                  <SelectValue placeholder="Pilih pasien" />
                </SelectTrigger>
                <SelectContent>
                  {patients.length === 0 ? (
                    <SelectItem value="none" disabled>
                      Belum ada pasien tersimpan
                    </SelectItem>
                  ) : (
                    patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.name} ({patient.noRM})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-2xl border border-border bg-transparent p-4 space-y-2">
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Catatan EMR</p>
              <p className="text-sm text-foreground">
                {selectedPatient
                  ? `Pasien ${selectedPatient.name} memiliki ${selectedPatientLabResults.length} hasil laboratorium terakhir.`
                  : "Pilih pasien untuk melihat riwayat laboratorium yang sudah tersimpan ke EMR."}
              </p>
              <Badge variant="secondary" className="text-xs uppercase tracking-[0.3em]">
                {labResults.length} catatan tersimpan
              </Badge>
            </div>
          </div>
          {feedback && (
            <Alert>
              <AlertDescription>{feedback}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
              Tes terdaftar
            </span>
            <Badge>{activeTests.length} aktif</Badge>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[...defaultTests, ...activeTests.filter((test) => !defaultTests.includes(test))].map(
              (test) => (
                <button
                  key={test}
                  type="button"
                  onClick={() => toggleTest(test)}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                    activeTests.includes(test)
                      ? "border-primary/70 bg-primary/10 text-foreground"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  <span>{test}</span>
                  <span className="text-xs font-semibold">
                    {activeTests.includes(test) ? "Aktif" : "Tambah"}
                  </span>
                </button>
              )
            )}
          </div>
          {activeTests.length > 0 && (
            <div className="space-y-2">
              <Label>Input hasil tes laboratorium</Label>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {activeTests.map((test) => (
                  <div key={test} className="rounded-2xl border border-border bg-transparent p-3 space-y-2">
                    <p className="text-sm font-medium text-foreground">{test}</p>
                    <Input
                      placeholder="Masukkan hasil (misal: 5.6 mmol/L)"
                      value={testValues[test] ?? ""}
                      onChange={(event) => handleResultChange(test, event.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="lab-notes">Catatan laboratorium (opsional)</Label>
            <Textarea
              id="lab-notes"
              placeholder="Catatan tambahan untuk teknisi atau dokter"
              value={labNotes}
              onChange={(event) => setLabNotes(event.target.value)}
              className="min-h-17.5"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={handleSaveResults}>
              Simpan hasil ke Rekam Medis
            </Button>
            <Button variant="outline" onClick={handleResetInputs}>
              Reset input
            </Button>
            <Button variant="ghost" onClick={resetToDefault}>
              Reset daftar standar
            </Button>
          </div>
          <div className="rounded-2xl border border-border bg-transparent p-4 space-y-2">
            <p className="text-sm font-medium text-foreground">Ringkasan penyimpanan</p>
            <p className="text-xs text-muted-foreground">
              Data hasil laboratorium akan otomatis muncul di halaman Rekam Medis. Simpan dan buka halaman Rekam Medis untuk meninjau riwayat pasien.
            </p>
            {selectedPatient && (
              <p className="text-xs text-muted-foreground">
                Pasien {selectedPatient.name} terakhir kali melakukan {selectedPatientLabResults.length} tes.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
      <Card className="mt-6 max-w-4xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-xl font-semibold text-foreground">Hasil pemeriksaan</CardTitle>
          </div>
          <CardDescription>
            {selectedPatient
              ? `Riwayat laboratorium pasien ${selectedPatient.name}.`
              : "Data hasil tes terbaru untuk semua pasien yang tersimpan di EMR."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {previewResults.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {selectedPatient
                ? "Belum ada hasil laboratorium yang tersimpan untuk pasien ini."
                : "Belum ada hasil laboratorium yang tersimpan."}
            </p>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table className="text-[13px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Tes</TableHead>
                  <TableHead>Hasil</TableHead>
                  <TableHead>Catatan</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewResults.map((result) => (
                  <TableRow key={result.id}>
                    <TableCell>{formatDate(result.performedAt)}</TableCell>
                    <TableCell>{resolvePatientName(result.patientId)}</TableCell>
                    <TableCell>{result.testName}</TableCell>
                    <TableCell>{result.resultValue}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {result.notes ?? "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteResult(result.id)}
                        aria-label="Hapus hasil lab"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      <Card className="mt-6 max-w-4xl">
        <CardHeader className="space-y-1">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Integrasi EMR</p>
          <CardTitle className="text-xl font-semibold text-foreground">
            Hasil laboratorium langsung ke rekam medis pasien
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Setelah disimpan, dokter atau staf medis dapat meninjau hasil ini di halaman Rekam Medis. Gunakan tombol di bawah untuk menuju pasien atau rekam medis terkait.
          </p>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => router.push("/pasien")}>
            Buka daftar pasien
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="gap-2"
            onClick={() => router.push("/rekam-medis")}
          >
            Lihat rekam medis
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
