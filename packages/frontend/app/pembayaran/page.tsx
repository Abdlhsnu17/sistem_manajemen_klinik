"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import { useToast } from "@/hooks/use-toast";
import type {
    Appointment,
    MedicalRecord,
    Medicine,
    Patient,
    PaymentMethod,
    PaymentRecord,
    Service,
} from "@/lib/auth-types";
import { addPayment, formatCurrency, formatDate } from "@/lib/clinic-utils";
import { ArrowUpRightSquare, CreditCard, QrCode, Shield, ShieldCheck, Wallet } from "lucide-react";
import type { ElementType } from "react";
import { useMemo, useState } from "react";

type PaymentOption = {
  title: string
  description: string
  icon: ElementType
  badge: string
  value: PaymentMethod
  href?: string
}

const paymentOptions: PaymentOption[] = [
  {
    title: "Tunai",
    description: "Pembayaran langsung di loket klinik tanpa perlu tautan eksternal.",
    icon: Wallet,
    badge: "Pribadi",
    value: "tunai",
  },
  {
    title: "Transfer Bank/Himbara",
    description:
      "Transfer ke HIMBARA (BSI, Mandiri, BRI, BNI) atau bank swasta (BCA, Mayapada, BSI) serta bank lain di Indonesia; gunakan kode bayar klinik.",
    href: "https://www.himbara.or.id",
    icon: CreditCard,
    badge: "Elektronik",
    value: "transfer-himbara",
  },
  {
    title: "QRIS Klinik",
    description: "Scan QRIS (kode bank klinik) untuk pembayaran cepat lewat e-wallet.",
    href: "https://www.bi.go.id/id/ruang-media/siaran-pers/Pages/BI-Quick-Response-Code-Indonesia-Standard--QRIS-.aspx",
    icon: QrCode,
    badge: "Digital",
    value: "qris",
  },
  {
    title: "Asuransi Kesehatan",
    description:
      "Perusahaan utama: Allianz, Prudential, Manulife, Astra Life, AXA, BRI Life, BNI Life, Sinarmas MSIG. OJK menjamin proses klaim.",
    href: "https://www.ojk.go.id/id/kanal/perasuransian/Pages/Asuransi-Kesehatan.aspx",
    icon: ShieldCheck,
    badge: "Rekanan",
    value: "asuransi-swasta",
  },
  {
    title: "Asuransi Wajib (BUMN)",
    description:
      "Layanan wajib: PT ASABRI (persero), PT Jasa Raharja (persero), PT TASPEN (persero) untuk personel publik.",
    href: "https://www.ojk.go.id/id/kanal/perasuransian/Pages/Asuransi-Kesehatan.aspx",
    icon: Shield,
    badge: "Publik",
    value: "asuransi-bumn",
  },
  {
    title: "Asuransi Syariah",
    description: "Pilihan syariah seperti Allianz Life Syariah, Prudential Sharia, dan Zurich Syariah tersedia.",
    href: "https://www.ojk.go.id/id/kanal/perasuransian/Pages/Asuransi-Kesehatan.aspx",
    icon: ShieldCheck,
    badge: "Syariah",
    value: "asuransi-syariah",
  },
  {
    title: "BPJS Kesehatan",
    description: "Pembayaran dikonfirmasi dengan nomor peserta BPJS aktif, proses klaim via portal resmi.",
    href: "https://www.bpjs-kesehatan.go.id",
    icon: Shield,
    badge: "Publik",
    value: "bpjs",
  },
]

const paymentMethodLabels = paymentOptions.reduce<Record<PaymentMethod, string>>((acc, option) => {
  acc[option.value] = option.title
  return acc
}, {} as Record<PaymentMethod, string>)

type PaymentSummary = {
  id: string
  patientId: string
  patientName: string
  serviceName: string
  category: string
  date: string
  treatment: string
  medicines: string[]
  serviceCost: number
  medicineCost: number
  total: number
}

export default function PembayaranPage() {
  const { toast } = useToast()
  const { data: records = [], loading: recordsLoading, error: recordsError, refetch: refetchRecords } = useClinicData<MedicalRecord>("medical-records")
  const { data: patients = [], loading: patientsLoading, error: patientsError, refetch: refetchPatients } = useClinicData<Patient>("patients")
  const { data: appointments = [], loading: appointmentsLoading, error: appointmentsError, refetch: refetchAppointments } = useClinicData<Appointment>("appointments")
  const { data: services = [], loading: servicesLoading, error: servicesError, refetch: refetchServices } = useClinicData<Service>("services")
  const { data: medicines = [], loading: medicinesLoading, error: medicinesError, refetch: refetchMedicines } = useClinicData<Medicine>("medicines")
  const { data: paymentRecords = [], loading: paymentsLoading, error: paymentsError, refetch: refetchPayments } = useClinicData<PaymentRecord>("payments")

  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [selectedSummary, setSelectedSummary] = useState<PaymentSummary | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(paymentOptions[0].value)
  const [paymentNotes, setPaymentNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const paymentSummaries: PaymentSummary[] = useMemo(() => {
    if (!records.length || !patients.length || !appointments.length || !services.length || !medicines.length) {
      return []
    }

    const appointmentsMap = new Map(appointments.map((a) => [a.id, a]))
    const patientsMap = new Map(patients.map((p) => [p.id, p]))
    const servicesMap = new Map(services.map((s) => [s.id, s]))
    const medicinesMap = new Map(medicines.map((m) => [m.id, m]))

    return records
      .map((record): PaymentSummary => {
        const appointment = appointmentsMap.get(record.appointmentId)
        const patient = patientsMap.get(record.patientId)
        const fallbackService = servicesMap.get(appointment?.serviceId ?? "")
        const appointmentServiceIds =
          appointment?.serviceIds?.length
            ? appointment.serviceIds
            : appointment?.serviceId
              ? [appointment.serviceId]
              : []
        const servicesForAppointment = appointmentServiceIds
          .map((id) => servicesMap.get(id))
          .filter((service): service is Service => Boolean(service))
        const resolvedServices =
          servicesForAppointment.length > 0
            ? servicesForAppointment
            : fallbackService
              ? [fallbackService]
              : []
        const serviceCost = resolvedServices.reduce((sum, service) => sum + service.price, 0)
        const serviceNames =
          appointment?.serviceNames?.length && appointment.serviceNames.length > 0
            ? appointment.serviceNames
            : resolvedServices.map((service) => service.name)
        const serviceLabel =
          serviceNames.length > 0
            ? serviceNames.join(", ")
            : appointment?.serviceName ?? "Layanan Klinik"
        const medicinesUsed = record.prescription ?? []
        const medicineCost = medicinesUsed.reduce((sum, rx) => {
          const medicine = medicinesMap.get(rx.medicineId)
          return sum + (medicine?.price ?? 0) * rx.quantity
        }, 0)

        return {
          id: record.id,
          patientId: patient?.id ?? record.patientId,
          patientName: patient?.name ?? appointment?.patientName ?? "Pasien Tidak Diketahui",
          serviceName: serviceLabel,
          category: resolvedServices[0]?.category ?? fallbackService?.category ?? "Lainnya",
          date: record.date,
          treatment: record.treatment,
          medicines: medicinesUsed.map((rx) => rx.medicineName),
          serviceCost,
          medicineCost,
          total: serviceCost + medicineCost,
        }
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [records, appointments, patients, services, medicines])

  const paymentSummaryMap = new Map(paymentSummaries.map((summary) => [summary.id, summary]))
  const paidRecordIds = new Set(paymentRecords.map((payment) => payment.medicalRecordId))
  const outstandingSummaries = paymentSummaries.filter((summary) => !paidRecordIds.has(summary.id))

  const paidEntries = paymentRecords
    .map((payment) => {
      const summary = paymentSummaryMap.get(payment.medicalRecordId)
      if (!summary) return null
      return { ...summary, payment }
    })
    .filter(
      (entry): entry is PaymentSummary & { payment: PaymentRecord } => entry !== null
    )

  const totalOutstanding = outstandingSummaries.reduce((sum, entry) => sum + entry.total, 0)
  const totalPaid = paidEntries.reduce((sum, entry) => sum + entry.payment.amount, 0)
  const recentPaidEntries = [...paidEntries]
    .sort((a, b) => new Date(b.payment.paidAt).getTime() - new Date(a.payment.paidAt).getTime())
    .slice(0, 5)

  const openPaymentDialog = (summary: PaymentSummary) => {
    setSelectedSummary(summary)
    setSelectedMethod(paymentOptions[0].value)
    setPaymentNotes("")
    setIsPaymentDialogOpen(true)
  }

  const handleDialogOpenChange = (open: boolean) => {
    setIsPaymentDialogOpen(open)
    if (!open) {
      setSelectedSummary(null)
      setPaymentNotes("")
    }
  }

  const handleConfirmPayment = async () => {
    if (!selectedSummary) return
    setIsSubmitting(true)
    try {
      const newPaymentData = {
        medicalRecordId: selectedSummary.id,
        patientId: selectedSummary.patientId,
        amount: selectedSummary.total,
        method: selectedMethod,
        notes: paymentNotes.trim() || undefined,
        paidAt: new Date().toISOString(),
      }
      
      await addPayment(newPaymentData)
      
      toast({
        title: "Pembayaran Berhasil Dicatat",
        description: `Pembayaran untuk ${selectedSummary.patientName} sejumlah ${formatCurrency(selectedSummary.total)} telah disimpan.`,
      })
      
      await refetchPayments()
      handleDialogOpenChange(false)
    } catch (error) {
      console.error("Gagal menambahkan pembayaran", error)
      toast({
        title: "Gagal Mencatat Pembayaran",
        description: error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const isLoading = recordsLoading || patientsLoading || appointmentsLoading || servicesLoading || medicinesLoading || paymentsLoading
  const combinedError = recordsError || patientsError || appointmentsError || servicesError || medicinesError || paymentsError
  const handleRetry = () => {
    if (recordsError) refetchRecords()
    if (patientsError) refetchPatients()
    if (appointmentsError) refetchAppointments()
    if (servicesError) refetchServices()
    if (medicinesError) refetchMedicines()
    if (paymentsError) refetchPayments()
  }

  if (isLoading) return <DataLoading />
  if (combinedError) return <DataError error={combinedError} onRetry={handleRetry} />

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Pembayaran</p>
        <h1 className="text-3xl font-bold text-foreground">Metode Pembayaran Klinik</h1>
        <p className="text-sm text-muted-foreground">
          Pilih metode yang paling nyaman. Setiap opsi memuat tautan ke laman resmi mitra untuk memverifikasi detail dan prosedur.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Wallet className="w-4 h-4" />
            Ringkasan Tagihan
          </CardTitle>
          <CardDescription>
            Perkiraan biaya dihitung dari rekam medis pasien, tindakan, dan resep yang dimasukkan sebelumnya.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <p>Total tagihan tertunggak: {formatCurrency(totalOutstanding)}</p>
            <p>
              {outstandingSummaries.length} menunggu pembayaran · {paidEntries.length} sudah tercatat
            </p>
            <p className="text-base font-semibold text-foreground">
              {formatCurrency(totalPaid)}
            </p>
          </div>

          {outstandingSummaries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
              {paymentSummaries.length === 0 ? (
                <>
                  Belum ada rekam medis selesai yang dapat dihitung. Tambahkan tindakan di{" "}
                  <span className="font-semibold text-foreground">Rekam Medis</span> sebelum memilih metode pembayaran.
                </>
              ) : (
                "Semua tagihan telah dicatat dan tidak ada saldo tertunggak."
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {outstandingSummaries.map((summary) => (
                <div
                  key={summary.id}
                  className="rounded-2xl border border-border bg-transparent p-4 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-[0.4em] text-muted-foreground">
                        Pasien
                      </p>
                      <p className="text-base font-semibold text-foreground">
                        {summary.patientName}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDate(summary.date)}</p>
                    </div>
                    <Badge className="border border-border bg-transparent text-xs uppercase">
                      {summary.category}
                    </Badge>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        {summary.serviceName}
                      </p>
                      {summary.treatment && (
                        <p className="text-xs text-muted-foreground">Tindakan: {summary.treatment}</p>
                      )}
                      {summary.medicines.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Resep: {summary.medicines.slice(0, 3).join(", ")}
                          {summary.medicines.length > 3 && ` +${summary.medicines.length - 3} lainnya`}
                        </p>
                      )}
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-lg font-semibold text-foreground">{formatCurrency(summary.total)}</p>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openPaymentDialog(summary)}
                      >
                        Catat Pembayaran
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-between border-t border-border/30 pt-3 text-xs text-muted-foreground">
                    <span>
                      Layanan: <span className="text-foreground">{formatCurrency(summary.serviceCost)}</span>
                    </span>
                    <span>
                      Obat: <span className="text-foreground">{formatCurrency(summary.medicineCost)}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <Button variant="outline" size="sm" asChild>
              <a href="#metode-pembayaran">Lihat Metode Pembayaran</a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Riwayat Pembayaran
          </CardTitle>
          <CardDescription>
            Daftar pembayaran yang telah dicatat lewat sistem.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {paidEntries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada pembayaran yang dicatat. Gunakan tombol “Catat Pembayaran” pada tagihan tertunggak untuk mulai menyimpan bukti transaksi.
            </p>
          ) : (
            <div className="space-y-3">
              {recentPaidEntries.map((entry) => (
                <div
                  key={entry.payment.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-transparent p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.4em] text-muted-foreground">
                      Pasien
                    </p>
                    <p className="text-base font-semibold text-foreground">
                      {entry.patientName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {paymentMethodLabels[entry.payment.method]} • {formatDate(entry.payment.paidAt)}
                    </p>
                    {entry.payment.notes && (
                      <p className="text-xs text-muted-foreground">
                        Catatan: {entry.payment.notes}
                      </p>
                    )}
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-lg font-semibold text-foreground">
                      {formatCurrency(entry.payment.amount)}
                    </p>
                    <Badge variant="secondary" className="capitalize">
                      {entry.serviceName}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card id="metode-pembayaran">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Daftar Metode Pembayaran
          </CardTitle>
          <CardDescription>
            Pilih setelah melihat estimasi tagihan di atas dan ikuti prosedur resmi mitra pembayaran.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Klinik menerima pembayaran tunai maupun digital, termasuk asuransi pemeriksaan. Klik opsi di bawah untuk membuka informasi lengkapnya.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paymentOptions.map((option) => {
              const Icon = option.icon
              const Wrapper: ElementType = option.href ? "a" : "div"

              return (
                <Wrapper
                  key={option.title}
                  {...(option.href
                    ? {
                        href: option.href,
                        target: "_blank",
                        rel: "noreferrer",
                      }
                    : {})}
                  className="group flex flex-col gap-3 rounded-2xl border border-border p-4 transition hover:border-primary hover:bg-primary/5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-transparent text-muted-foreground transition group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-base font-semibold text-foreground">{option.title}</p>
                        <p className="text-xs text-muted-foreground">{option.description}</p>
                      </div>
                    </div>
                    <Badge className="capitalize">{option.badge}</Badge>
                  </div>
                  {option.href && (
                    <Button variant="ghost" size="sm" className="gap-2 self-start">
                      <ArrowUpRightSquare className="h-4 w-4" />
                      Kunjungi situs resmi
                    </Button>
                  )}
                </Wrapper>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isPaymentDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat Pembayaran</DialogTitle>
            <DialogDescription>
              Catat pembayaran untuk <span className="font-semibold text-foreground">{selectedSummary?.patientName}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Total tagihan: <span className="font-semibold text-foreground">{formatCurrency(selectedSummary?.total ?? 0)}</span>
            </p>
            <div className="space-y-1">
              <Label htmlFor="payment-method">Metode Pembayaran</Label>
              <Select
                value={selectedMethod}
                onValueChange={(value) => setSelectedMethod(value as PaymentMethod)}
              >
                <SelectTrigger id="payment-method">
                  <SelectValue placeholder="Pilih metode" />
                </SelectTrigger>
                <SelectContent>
                  {paymentOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="payment-notes">Catatan (opsional)</Label>
              <Textarea
                id="payment-notes"
                placeholder="Contoh: Nomor kwitansi atau bukti transfer"
                value={paymentNotes}
                onChange={(event) => setPaymentNotes(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="space-x-2">
            <Button variant="ghost" onClick={() => handleDialogOpenChange(false)}>
              Batal
            </Button>
            <Button onClick={handleConfirmPayment} disabled={!selectedSummary || isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan Pembayaran"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
