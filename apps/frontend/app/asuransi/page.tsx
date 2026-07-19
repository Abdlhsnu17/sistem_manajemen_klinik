"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import { useToast } from "@/hooks/use-toast";
import type { InsuranceProfile, Patient } from "@/lib/auth-types";
import {
    deleteInsuranceProfile,
    saveInsuranceProfile,
    verifyBpjsMember,
} from "@/lib/clinic-utils";
import { AlertTriangle, Edit, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { PatientCombobox } from "../laboratorium/patient-combobox";

const initialFormData: Partial<InsuranceProfile> = {
  patientId: "",
  patientName: "",
  provider: "bpjs",
  policyNumber: "",
  planName: "Kelas 1",
  validUntil: "",
  rateMultiplier: 1,
};

export default function AsuransiPage() {
  const { data: profiles = [], loading: profilesLoading, error: profilesError, refetch: refetchProfiles } = useClinicData<InsuranceProfile>("insurance-profiles");
  const { data: patients = [], loading: patientsLoading, error: patientsError, refetch: refetchPatients } = useClinicData<Patient>("patients");
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<InsuranceProfile | null>(null);
  const [deletingProfile, setDeletingProfile] = useState<InsuranceProfile | null>(null);
  const [formData, setFormData] = useState<Partial<InsuranceProfile>>(initialFormData);
  const [verifyResult, setVerifyResult] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false);

  const patientMap = useMemo(() => new Map(patients.map(p => [p.id, p])), [patients]);

  const handleVerify = async () => {
    if (!formData.policyNumber) return;
    setVerifyResult("Memverifikasi...");
    try {
      const result = await verifyBpjsMember(formData.policyNumber)
      if (result.success) {
        setVerifyResult(`✅ Peserta aktif (${result.facility})`)
        // Auto-fill plan name if available
        if (result.planName) {
          setFormData(prev => ({ ...prev, planName: result.planName }));
        }
      } else {
        setVerifyResult(`❌ ${result.message || "Tidak terverifikasi"}`)
      }
    } catch (error) {
      setVerifyResult(`Error: ${error instanceof Error ? error.message : "Terjadi kesalahan"}`)
    }
  }

  const handleSave = async () => {
    if (!formData.patientId) {
      toast({ title: "Pasien belum dipilih", description: "Silakan pilih pasien terlebih dahulu.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    const payload = {
      ...formData,
      patientName: patientMap.get(formData.patientId)?.name ?? formData.patientName,
      rateMultiplier: Number(formData.rateMultiplier) || 1,
    };

    try {
      await saveInsuranceProfile(editingProfile?.id ? { ...payload, id: editingProfile.id } : payload);
      toast({
        title: `Profil Asuransi ${editingProfile ? "Diperbarui" : "Disimpan"}`,
        description: `Data asuransi untuk pasien ${payload.patientName} telah disimpan.`,
      });
      await refetchProfiles();
      setIsDialogOpen(false);
    } catch (error) {
      toast({ title: "Gagal Menyimpan", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProfile) return;
    try {
      await deleteInsuranceProfile(deletingProfile.id);
      toast({ title: "Profil Dihapus", description: `Profil asuransi untuk ${deletingProfile.patientName} telah dihapus.` });
      await refetchProfiles();
      setIsDeleteDialogOpen(false);
    } catch (error) {
      toast({ title: "Gagal Menghapus", description: error instanceof Error ? error.message : "Terjadi kesalahan.", variant: "destructive" });
    }
  };

  const openDialog = (profile?: InsuranceProfile) => {
    if (profile) {
      setEditingProfile(profile);
      setFormData(profile);
    } else {
      setEditingProfile(null);
      setFormData(initialFormData);
    }
    setVerifyResult(null);
    setIsDialogOpen(true);
  };

  const openDeleteDialog = (profile: InsuranceProfile) => {
    setDeletingProfile(profile);
    setIsDeleteDialogOpen(true);
  };

  const isLoading = profilesLoading || patientsLoading;
  const combinedError = profilesError || patientsError;
  const handleRetry = () => {
    if (profilesError) refetchProfiles();
    if (patientsError) refetchPatients();
  };

  if (isLoading) return <DataLoading message="Memuat data asuransi..." />;
  if (combinedError) return <DataError error={combinedError} onRetry={handleRetry} />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Penjamin</p>
        <h1 className="text-3xl font-bold text-foreground">Asuransi dan BPJS</h1>
        <p className="text-sm text-muted-foreground">Kelola profil asuransi dan BPJS untuk setiap pasien.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Profil Penjamin Pasien</CardTitle>
            <Button onClick={() => openDialog()}><Plus className="h-4 w-4 mr-2" />Tambah Profil</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>No. Polis / Peserta</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Berlaku Hingga</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Belum ada profil asuransi yang terdaftar.
                    </TableCell>
                  </TableRow>
                ) : (
                  profiles.map((profile) => (
                    <TableRow key={profile.id}>
                      <TableCell><div><p className="font-medium">{profile.patientName}</p><p className="text-xs text-muted-foreground">No. RM: {patientMap.get(profile.patientId)?.noRM}</p></div></TableCell>
                      <TableCell><Badge variant={profile.provider === 'bpjs' ? 'default' : 'secondary'}>{profile.provider.toUpperCase()}</Badge></TableCell>
                      <TableCell>{profile.policyNumber}</TableCell>
                      <TableCell>{profile.planName}</TableCell>
                      <TableCell>{profile.validUntil ? new Date(profile.validUntil).toLocaleDateString('id-ID') : '-'}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => openDialog(profile)}><Edit className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(profile)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingProfile ? "Edit Profil Asuransi" : "Tambah Profil Asuransi"}</DialogTitle>
            <DialogDescription>Lengkapi data penjamin untuk pasien yang dipilih.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Pasien</Label>
              <PatientCombobox patients={patients} value={formData.patientId ?? ""} onValueChange={(id) => setFormData(prev => ({ ...prev, patientId: id }))} disabled={!!editingProfile} />
            </div>
            <div className="space-y-2">
              <Label>Provider</Label>
              <Select value={formData.provider} onValueChange={(v) => setFormData(prev => ({ ...prev, provider: v as any }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bpjs">BPJS Kesehatan</SelectItem>
                  <SelectItem value="asuransi-swasta">Asuransi Swasta</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="policyNumber">No. Polis / Peserta</Label>
              <div className="flex gap-2">
                <Input id="policyNumber" value={formData.policyNumber} onChange={(e) => setFormData(prev => ({ ...prev, policyNumber: e.target.value }))} />
                {formData.provider === 'bpjs' && <Button variant="outline" onClick={handleVerify}>Verifikasi</Button>}
              </div>
              {verifyResult && <p className="text-sm text-muted-foreground mt-1">{verifyResult}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label htmlFor="planName">Nama Plan</Label><Input id="planName" value={formData.planName} onChange={(e) => setFormData(prev => ({ ...prev, planName: e.target.value }))} /></div>
              <div className="space-y-2"><Label htmlFor="validUntil">Berlaku Hingga</Label><Input id="validUntil" type="date" value={formData.validUntil} onChange={(e) => setFormData(prev => ({ ...prev, validUntil: e.target.value }))} /></div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rateMultiplier">Pengali Tarif (Contoh: 0.8 untuk diskon 20%)</Label>
              <Input id="rateMultiplier" type="number" step="0.01" value={formData.rateMultiplier} onChange={(e) => setFormData(prev => ({ ...prev, rateMultiplier: Number(e.target.value) }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSave} disabled={isSubmitting}>{isSubmitting ? "Menyimpan..." : "Simpan Profil"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" />Hapus Profil Asuransi</DialogTitle>
            <DialogDescription>Apakah Anda yakin ingin menghapus profil asuransi untuk <strong>{deletingProfile?.patientName}</strong>? Tindakan ini tidak dapat dibatalkan.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>Batal</Button>
            <Button variant="destructive" onClick={handleDelete}>Hapus</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
