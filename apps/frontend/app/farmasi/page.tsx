"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { Medicine, PharmacyRequest } from "@/lib/auth-types";
import { createErrorDescription, logClientError } from "@/lib/client-error";
import {
    deletePharmacyRequest,
    fulfillPharmacyRequest,
    getMedicines,
    getPharmacyRequests,
    returnPharmacyRequest,
    updatePharmacyRequest
} from "@/lib/clinic-utils";
import { AlertTriangle, Loader2, Package, RotateCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const pharmacyStatusOptions: { value: PharmacyRequest['status']; label: string }[] = [
  { value: "requested", label: "Diminta" },
  { value: "verified", label: "Diverifikasi" },
  { value: "processing", label: "Diproses" },
  { value: "dispensed", label: "Diserahkan" },
  { value: "cancelled", label: "Dibatalkan" },
]

const isDispensedStatus = (status: PharmacyRequest["status"]) => status === "dispensed" || status === "fulfilled"

const createEmptyEditForm = (): Partial<
  Pick<PharmacyRequest, "doctorName" | "status" | "verificationNotes" | "dispensingNotes">
> => ({
  doctorName: "",
  status: "requested",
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
  const [dialogAction, setDialogAction] = useState<{ type: 'delete' | 'return'; data: any; title: string; message: string; } | null>(null);
  const { toast } = useToast();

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
      } catch (error) {
        logClientError(error, { module: "farmasi", action: "memuat permintaan dan stok obat" })
        toast({
          title: "Gagal Memuat Data Farmasi",
          description: createErrorDescription(error, {
            module: "farmasi",
            action: "memuat permintaan dan stok obat",
          }),
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    void fetchData()
  }, [])

  const summary = useMemo(() => {
    const requested = requests.filter((request) => request.status === "requested").length
    const processing = requests.filter((request) => request.status === "processing").length
    const fulfilled = requests.filter((request) => isDispensedStatus(request.status)).length
    return { requested, processing, fulfilled }
  }, [requests])

  const nearExpiry = useMemo(() => {
    const threshold = Date.now() + 90 * 24 * 60 * 60 * 1000
    return medicines.filter((medicine) => new Date(medicine.expiryDate).getTime() <= threshold)
  }, [medicines])

  const handleUpdateStatus = async (request: PharmacyRequest, status: PharmacyRequest["status"]) => {
    setActionLoading(request.id)
    try {
      let updated: PharmacyRequest;

      // Logika pengurangan stok harus ditangani secara atomik di backend
      // untuk menghindari race condition dan memastikan konsistensi data.
      // Frontend hanya perlu memanggil endpoint yang tepat.
      if (status === 'dispensed' && !isDispensedStatus(request.status)) {
        // Panggil endpoint khusus yang akan mengubah status permintaan DAN mengurangi stok obat
        // dalam satu transaksi di backend.
        updated = await fulfillPharmacyRequest(request.id);

        // Setelah berhasil, kita perlu refresh data obat untuk melihat stok terbaru.
        // Ini lebih baik daripada mengasumsikan hasil kalkulasi di frontend.
        const medicinesData = await getMedicines();
        setMedicines(medicinesData);
      } else {
        // Untuk status lain, cukup update status permintaan.
        updated = await updatePharmacyRequest(request.id, { status });
      }

      setRequests((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry))
      )
    } catch (error) {
      logClientError(error, {
        module: "farmasi",
        action: `mengubah status permintaan menjadi ${status}`,
        entityId: request.id,
      })
      toast({
        title: "Gagal Mengubah Status Permintaan",
        description: createErrorDescription(error, {
          module: "farmasi",
          action: `mengubah status permintaan menjadi ${status}`,
          entityId: request.id,
        }),
        variant: "destructive",
      })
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
    } catch (error) {
      logClientError(error, {
        module: "farmasi",
        action: "menyimpan edit permintaan",
        entityId: editingRequestId,
      })
      toast({
        title: "Gagal Menyimpan Permintaan",
        description: createErrorDescription(error, {
          module: "farmasi",
          action: "menyimpan edit permintaan",
          entityId: editingRequestId,
        }),
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeleteRequest = async (requestId: string) => {
    setDialogAction({
      type: 'delete',
      data: requestId,
      title: 'Hapus Permintaan Farmasi?',
      message: 'Tindakan ini akan menghapus data permintaan secara permanen dan tidak dapat dibatalkan.'
    });
  }

  const executeDeleteRequest = async (requestId: string) => {
    setActionLoading(requestId)
    try {
      await deletePharmacyRequest(requestId)
      toast({ title: "Permintaan Dihapus", description: "Permintaan farmasi telah berhasil dihapus." });
      setRequests((prev) => prev.filter((entry) => entry.id !== requestId))
      if (editingRequestId === requestId) {
        resetEditForm()
      }
    } catch (error) {
      logClientError(error, {
        module: "farmasi",
        action: "menghapus permintaan",
        entityId: requestId,
      })
      toast({
        title: "Gagal Menghapus Permintaan",
        description: createErrorDescription(error, {
          module: "farmasi",
          action: "menghapus permintaan",
          entityId: requestId,
        }),
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  const handleReturnRequest = async (request: PharmacyRequest) => {
    setDialogAction({
      type: 'return',
      data: request,
      title: 'Retur Permintaan Obat?',
      message: 'Tindakan ini akan mengembalikan status permintaan dan menyesuaikan kembali stok obat. Lanjutkan?'
    });
  };

  const executeReturnRequest = async (request: PharmacyRequest) => {
    setActionLoading(request.id);
    try {
      const updated = await returnPharmacyRequest(request.id);
      setRequests((prev) =>
        prev.map((entry) => (entry.id === updated.id ? updated : entry))
      );
      setMedicines(await getMedicines());
      toast({ title: "Retur Berhasil", description: `Permintaan untuk ${request.patientName} telah ditandai sebagai retur.` });
    } catch (error) {
      logClientError(error, {
        module: "farmasi",
        action: "retur permintaan obat",
        entityId: request.id,
      });
      toast({
        title: "Gagal Retur Obat",
        description: createErrorDescription(error, {
          module: "farmasi",
          action: "retur permintaan obat",
          entityId: request.id,
        }),
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  }

  const handleDialogConfirm = () => {
    if (!dialogAction) return;

    if (dialogAction.type === 'delete') {
      void executeDeleteRequest(dialogAction.data);
    } else if (dialogAction.type === 'return') {
      void executeReturnRequest(dialogAction.data);
    }
    setDialogAction(null);
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  return (
    <>
      <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Resep Diminta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.requested}</div>
            <p className="text-sm text-muted-foreground">Menunggu diproses</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Sedang Diproses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.processing}</div>
            <p className="text-sm text-muted-foreground">Siap diserahkan</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Selesai Diberikan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.fulfilled}</div>
            <p className="text-sm text-muted-foreground">Catatan sudah lengkap</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Permintaan Farmasi</CardTitle>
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
                          variant={"outline"}
                          className={
                            request.status === "requested"
                              ? "bg-yellow-500/10 text-yellow-700"
                              : request.status === "verified"
                                ? "bg-indigo-500/10 text-indigo-700"
                              : request.status === "processing"
                                ? "bg-sky-500/10 text-sky-700"
                                : isDispensedStatus(request.status)
                                  ? "bg-emerald-500/10 text-emerald-700"
                                  : "bg-red-500/10 text-red-700"
                          }
                        >
                          {pharmacyStatusOptions.find(opt => opt.value === request.status)?.label ?? request.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {(request.items ?? request.prescription ?? []).map((rx) => rx.medicineName).join(", ")}
                      </TableCell>
                      <TableCell className="text-right space-y-2">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={request.status !== "requested" || actionLoading === request.id}
                            onClick={() => void handleUpdateStatus(request, "verified")}
                          >
                            Verifikasi
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={request.status !== "verified" || actionLoading === request.id}
                            onClick={() => void handleUpdateStatus(request, "processing")}
                          >
                            <RotateCw className="mr-1 h-4 w-4" />
                            Proses
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={request.status !== "processing" || actionLoading === request.id}
                            onClick={() => void handleUpdateStatus(request, "dispensed")}
                          >
                            <Package className="mr-1 h-4 w-4" />
                            Serahkan
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!isDispensedStatus(request.status) || actionLoading === request.id}
                            onClick={() => handleReturnRequest(request)}
                          >
                            Retur Obat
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
                  value={editForm.status ?? "requested"}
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
      <AlertDialog open={!!dialogAction} onOpenChange={(open) => !open && setDialogAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              {dialogAction?.title}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialogAction?.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDialogConfirm}>Lanjutkan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
