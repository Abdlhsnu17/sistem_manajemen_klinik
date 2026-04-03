"use client"

import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  getMedicines,
  getPharmacyRequests,
  updatePharmacyRequest,
  deletePharmacyRequest,
} from "@/lib/clinic-utils"
import type { Medicine, PharmacyRequest } from "@/lib/auth-types"
import { Loader2, Check, Package } from "lucide-react"

const pharmacyStatusOptions: { value: PharmacyRequest["status"]; label: string }[] = [
  { value: "pending", label: "Menunggu verifikasi" },
  { value: "verified", label: "Terverifikasi" },
  { value: "dispensed", label: "Telah diberikan" },
]

const createEmptyEditForm = (): Partial<
  Pick<PharmacyRequest, "doctorName" | "status" | "verificationNotes" | "dispensingNotes">
> => ({
  doctorName: "",
  status: "pending",
  verificationNotes: "",
  dispensingNotes: "",
})

export default function FarmasiPage() {
  const [requests, setRequests] = useState<PharmacyRequest[]>([])
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [editingRequestId, setEditingRequestId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState(createEmptyEditForm)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const [requestsData, medicinesData] = await Promise.all([
          getPharmacyRequests(),
          getMedicines(),
        ])
        setRequests(requestsData)
        setMedicines(medicinesData)
      } finally {
        setLoading(false)
      }
    }
    void fetchData()
  }, [])

  const summary = useMemo(() => {
    const pending = requests.filter((request) => request.status === "pending").length
    const verified = requests.filter((request) => request.status === "verified").length
    const dispensed = requests.filter((request) => request.status === "dispensed").length
    return { pending, verified, dispensed }
  }, [requests])

  const nearExpiry = useMemo(() => {
    const threshold = Date.now() + 90 * 24 * 60 * 60 * 1000
    return medicines.filter((medicine) => new Date(medicine.expiryDate).getTime() <= threshold)
  }, [medicines])

  const handleUpdateStatus = async (request: PharmacyRequest, status: PharmacyRequest["status"]) => {
    setActionLoading(request.id)
    const notes =
      status === "verified"
        ? "Verifikasi aturan pakai dan etiket"
        : "Obat diserahkan ke pasien"
    try {
      const updated = await updatePharmacyRequest(request.id, {
        status,
        verificationNotes: status === "verified" ? notes : undefined,
        dispensingNotes: status === "dispensed" ? notes : undefined,
      })
      setRequests((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry))
      )
    } finally {
      setActionLoading(null)
    }
  }

  const resetEditForm = () => {
    setEditingRequestId(null)
    setEditForm(createEmptyEditForm())
  }

  const handleEditRequest = (request: PharmacyRequest) => {
    setEditingRequestId(request.id)
    setEditForm({
      doctorName: request.doctorName,
      status: request.status,
      verificationNotes: request.verificationNotes ?? "",
      dispensingNotes: request.dispensingNotes ?? "",
    })
  }

  const handleSaveEdit = async () => {
    if (!editingRequestId) return
    setActionLoading(editingRequestId)
    try {
      const updated = await updatePharmacyRequest(editingRequestId, editForm as Partial<PharmacyRequest>)
      setRequests((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)))
      resetEditForm()
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeleteRequest = async (requestId: string) => {
    if (!window.confirm("Hapus permintaan farmasi ini?")) return
    setActionLoading(requestId)
    try {
      await deletePharmacyRequest(requestId)
      setRequests((prev) => prev.filter((entry) => entry.id !== requestId))
      if (editingRequestId === requestId) {
        resetEditForm()
      }
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">E-Resep Menunggu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.pending}</div>
            <p className="text-sm text-muted-foreground">Menunggu verifikasi</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Terverifikasi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.verified}</div>
            <p className="text-sm text-muted-foreground">Siap diserahkan</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Telah Diberikan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.dispensed}</div>
            <p className="text-sm text-muted-foreground">Catatan sudah lengkap</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar E-Resep</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Dokter</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Resep</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Belum ada permintaan farmasi
                    </TableCell>
                  </TableRow>
                ) : (
                  requests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>{request.patientName}</TableCell>
                      <TableCell>{request.doctorName || "Belum ditentukan"}</TableCell>
                      <TableCell>
                        <Badge
                          className={
                            request.status === "pending"
                              ? "bg-yellow-500/10 text-yellow-700"
                              : request.status === "verified"
                                ? "bg-sky-500/10 text-sky-700"
                                : "bg-emerald-500/10 text-emerald-700"
                          }
                        >
                          {request.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {request.prescription.map((rx) => rx.medicineName).join(", ")}
                      </TableCell>
                      <TableCell className="text-right space-y-2">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={request.status !== "pending" || actionLoading === request.id}
                            onClick={() => void handleUpdateStatus(request, "verified")}
                          >
                            <Check className="mr-1 h-4 w-4" />
                            Verifikasi
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={request.status !== "verified" || actionLoading === request.id}
                            onClick={() => void handleUpdateStatus(request, "dispensed")}
                          >
                            <Package className="mr-1 h-4 w-4" />
                            Serahkan
                          </Button>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={actionLoading === request.id}
                            onClick={() => handleEditRequest(request)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={actionLoading === request.id}
                            onClick={() => void handleDeleteRequest(request.id)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {editingRequestId && (
        <Card>
          <CardHeader>
            <CardTitle>Edit Permintaan Farmasi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Dokter Penanggung Jawab</Label>
                <Input
                  value={editForm.doctorName ?? ""}
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, doctorName: event.target.value }))
                  }
                  placeholder="Nama dokter"
                />
              </div>
              <div className="space-y-1">
                <Label>Status Permintaan</Label>
                <Select
                  value={editForm.status ?? "pending"}
                  onValueChange={(value) =>
                    setEditForm((prev) => ({ ...prev, status: value as PharmacyRequest["status"] }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    {pharmacyStatusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Catatan Verifikasi</Label>
                <Textarea
                  value={editForm.verificationNotes ?? ""}
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, verificationNotes: event.target.value }))
                  }
                  placeholder="Catatan untuk verifikasi"
                  rows={3}
                />
              </div>
              <div className="space-y-1">
                <Label>Catatan Penyerahan</Label>
                <Textarea
                  value={editForm.dispensingNotes ?? ""}
                  onChange={(event) =>
                    setEditForm((prev) => ({ ...prev, dispensingNotes: event.target.value }))
                  }
                  placeholder="Catatan untuk penyerahan"
                  rows={3}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={handleSaveEdit}
                disabled={actionLoading === editingRequestId}
              >
                Perbarui Permintaan
              </Button>
              <Button variant="outline" onClick={resetEditForm}>
                Batal
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Stok & Kadaluarsa</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Obat yang akan kadaluarsa 90 hari ke depan
              </p>
              {nearExpiry.length === 0 ? (
                <p className="text-sm">Semua stok aman</p>
              ) : (
                <ul className="space-y-2">
                  {nearExpiry.map((medicine) => (
                    <li key={medicine.id} className="flex items-center justify-between gap-2">
                      <span className="font-medium">{medicine.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {medicine.expiryDate}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Stok menipis</p>
              <ul className="space-y-2">
                {medicines
                  .filter((medicine) => medicine.stock <= medicine.minStock)
                  .map((medicine) => (
                    <li key={medicine.id} className="flex items-center justify-between gap-2">
                      <span>{medicine.name}</span>
                      <Badge className="bg-yellow-500/10 text-yellow-700 border-0">
                        {medicine.stock} tersisa
                      </Badge>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
