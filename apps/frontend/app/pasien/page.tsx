"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import type { Appointment, MedicalRecord, Patient } from "@/lib/auth-types";
import { getCurrentUser } from "@/lib/auth-utils";
import {
    calculateAge,
    formatDate,
    getPatientAppointments,
    getPatientMedicalRecords
} from "@/lib/clinic-utils";
import { CalendarClock, Eye, FileText, Plus, Search, UserPlus, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PasienPage() {
  const router = useRouter()
  const { data: patients, loading, error, refetch } = useClinicData<Patient>("patients")
  const [searchTerm, setSearchTerm] = useState("")
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null)
  const [patientRecords, setPatientRecords] = useState<MedicalRecord[]>([])
  const [patientAppointments, setPatientAppointments] = useState<Appointment[]>([])

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.push("/login")
    }
  }, [router])

  const handleView = async (patient: Patient) => {
    setViewingPatient(patient)
    const [records, appointments] = await Promise.all([
      getPatientMedicalRecords(patient.id),
      getPatientAppointments(patient.id),
    ])
    setPatientRecords(records)
    setPatientAppointments(appointments)
    setIsViewDialogOpen(true)
  }

  const handleRegisterToQueue = (patientId: string) => {
    router.push(`/antrian?action=daftar&patientId=${patientId}`);
  }

  if (loading) return <DataLoading />
  if (error) return <DataError error={error} onRetry={refetch} />

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.noRM.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.nik.includes(searchTerm) ||
      p.phone.includes(searchTerm)
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Data Pasien</h1>
          <p className="text-muted-foreground text-sm">
            Kelola data pasien klinik
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Pasien
            </CardTitle>
            <Users className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{patients.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pasien Laki-laki
            </CardTitle>
            <UserPlus className="w-4 h-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {patients.filter((p) => p.gender === "Laki-laki").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pasien Perempuan
            </CardTitle>
            <UserPlus className="w-4 h-4 text-chart-5" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {patients.filter((p) => p.gender === "Perempuan").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <CardTitle className="text-base">Daftar Pasien</CardTitle>
              <CardDescription>
                Cari berdasarkan nama, No. RM, NIK, atau telepon
              </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cari pasien..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. RM</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead className="hidden md:table-cell">Jenis Kelamin</TableHead>
                  <TableHead className="hidden md:table-cell">Usia</TableHead>
                  <TableHead className="hidden lg:table-cell">Telepon</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {searchTerm
                        ? "Tidak ada pasien yang sesuai dengan pencarian"
                        : "Belum ada data pasien"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPatients.map((patient) => (
                    <TableRow key={patient.id}>
                      <TableCell className="font-mono text-sm">
                        {patient.noRM}
                      </TableCell>
                      <TableCell className="font-medium">{patient.name}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant={patient.gender === "Laki-laki" ? "default" : "secondary"}>
                          {patient.gender}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {calculateAge(patient.birthDate)} tahun
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{patient.phone}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleView(patient)}
                            title="Lihat detail"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRegisterToQueue(patient.id)}
                            title="Daftarkan ke antrian"
                          >
                            <CalendarClock className="w-4 h-4" />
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

      {/* View Patient Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Pasien</DialogTitle>
            <DialogDescription>Informasi lengkap pasien</DialogDescription>
          </DialogHeader>
          {viewingPatient && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">No. Rekam Medis</p>
                  <p className="font-mono font-medium">{viewingPatient.noRM}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">NIK</p>
                  <p className="font-medium">{viewingPatient.nik}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Nama Lengkap</p>
                  <p className="font-medium">{viewingPatient.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Jenis Kelamin</p>
                  <p className="font-medium">{viewingPatient.gender}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tanggal Lahir</p>
                  <p className="font-medium">
                    {formatDate(viewingPatient.birthDate)} ({calculateAge(viewingPatient.birthDate)} tahun)
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Golongan Darah</p>
                  <p className="font-medium">{viewingPatient.bloodType || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Telepon</p>
                  <p className="font-medium">{viewingPatient.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{viewingPatient.email || "-"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Alamat</p>
                  <p className="font-medium">{viewingPatient.address}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Alergi</p>
                  <p className="font-medium">{viewingPatient.allergies || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Kontak Darurat</p>
                  <p className="font-medium">{viewingPatient.emergencyContact || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Telepon Darurat</p>
                  <p className="font-medium">{viewingPatient.emergencyPhone || "-"}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Tindakan Cepat
                </h4>
                <Button onClick={() => handleRegisterToQueue(viewingPatient.id)}>
                  Daftarkan ke Antrian
                </Button>
              </div>
              {patientRecords.length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Riwayat Kunjungan ({patientRecords.length})
                  </h4>
                  <div className="space-y-2">
                    {patientRecords.slice(0, 5).map((record) => (
                      <div
                        key={record.id}
                        className="rounded-lg border border-border/60 bg-transparent p-3"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-sm">{record.diagnosis}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(record.date)} - {record.doctorName}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <CalendarClock className="w-4 h-4" />
                    Riwayat Pendaftaran & Antrian ({patientAppointments.length})
                  </h4>
                </div>
                {patientAppointments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada jadwal atau antrian untuk pasien ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {patientAppointments.slice(0, 5).map((appointment) => (
                      <div
                        key={appointment.id}
                        className="rounded-lg border border-border/60 bg-transparent p-3"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="font-medium text-sm">
                              {appointment.serviceNames?.length
                                ? appointment.serviceNames.join(", ")
                                : appointment.serviceName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(appointment.date)} {appointment.time} - {appointment.doctorName}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">No. {appointment.queueNumber}</Badge>
                            <Badge>{appointment.status}</Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
