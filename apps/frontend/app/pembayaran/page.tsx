"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import { useToast } from "@/hooks/use-toast";
import type { Patient, PaymentMethod, PaymentRecord, PaymentSummary } from "@/lib/auth-types";
import { createPayment, formatCurrency, formatDate } from "@/lib/clinic-utils";
import { Banknote, CheckCircle, CircleDollarSign, FileText, History, Search } from "lucide-react";
import { useMemo, useState } from "react";

const PAYMENT_METHODS: { label: string; value: PaymentMethod }[] = [
  { label: "Tunai", value: "tunai" },
  { label: "QRIS", value: "qris" },
  { label: "Transfer Bank", value: "transfer-himbara" },
  { label: "Asuransi Swasta", value: "asuransi-swasta" },
  { label: "Asuransi BUMN", value: "asuransi-bumn" },
  { label: "Asuransi Syariah", value: "asuransi-syariah" },
  { label: "BPJS", value: "bpjs" },
];

export default function PembayaranPage() {
  const { data: patients = [], loading: patientsLoading, error: patientsError, refetch: refetchPatients } = useClinicData<Patient>("patients");
  const { data: paymentSummaries = [], loading: summariesLoading, error: summariesError, refetch: refetchSummaries } = useClinicData<PaymentSummary>("payment-summaries");
  const { data: paymentRecords = [], loading: paymentsLoading, error: paymentsError, refetch: refetchPayments } = useClinicData<PaymentRecord>("payments");
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [isPayDialogOpen, setIsPayDialogOpen] = useState(false);
  const [selectedSummary, setSelectedSummary] = useState<PaymentSummary | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("tunai");
  const [amountPaid, setAmountPaid] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const patientMap = useMemo(() => new Map(patients.map(p => [p.id, p])), [patients]);

  const outstandingSummaries = useMemo(() => {
    const paidRecordIds = new Set(paymentRecords.map(p => p.medicalRecordId));
    return paymentSummaries.filter(summary => !paidRecordIds.has(summary.id));
  }, [paymentSummaries, paymentRecords]);

  const filteredOutstanding = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return outstandingSummaries;
    return outstandingSummaries.filter(summary =>
      summary.patientName.toLowerCase().includes(term) ||
      patientMap.get(summary.patientId)?.noRM?.toLowerCase().includes(term)
    );
  }, [searchTerm, outstandingSummaries, patientMap]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayPayments = paymentRecords.filter(p => p.paidAt.startsWith(today));
    const totalRevenueToday = todayPayments.reduce((sum, p) => sum + p.amount, 0);
    return {
      outstandingCount: outstandingSummaries.length,
      outstandingAmount: outstandingSummaries.reduce((sum, s) => sum + (s.totalAmount ?? s.total), 0),
      paidTodayCount: todayPayments.length,
      paidTodayAmount: totalRevenueToday,
    };
  }, [outstandingSummaries, paymentRecords]);

  const handleOpenPayDialog = (summary: PaymentSummary) => {
    setSelectedSummary(summary);
    setAmountPaid(summary.totalAmount ?? summary.total);
    setPaymentMethod("tunai");
    setIsPayDialogOpen(true);
  };

  const handleProcessPayment = async () => {
    if (!selectedSummary) return;
    setIsSubmitting(true);
    try {
      await createPayment({
        patientId: selectedSummary.patientId,
        medicalRecordId: selectedSummary.id,
        amount: amountPaid,
        method: paymentMethod,
        notes: `Pembayaran untuk tagihan ${selectedSummary.id}`,
        paidAt: new Date().toISOString(),
      });
      toast({
        title: "Pembayaran Berhasil",
        description: `Pembayaran untuk ${selectedSummary.patientName} telah dicatat.`,
      });
      await refetchSummaries();
      await refetchPayments();
      setIsPayDialogOpen(false);
      setSelectedSummary(null);
    } catch (error) {
      toast({
        title: "Gagal Memproses Pembayaran",
        description: error instanceof Error ? error.message : "Terjadi kesalahan.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = patientsLoading || summariesLoading || paymentsLoading;
  const combinedError = patientsError || summariesError || paymentsError;
  const handleRetry = () => {
    if (patientsError) refetchPatients();
    if (summariesError) refetchSummaries();
    if (paymentsError) refetchPayments();
  };

  if (isLoading) return <DataLoading message="Memuat data pembayaran..." />;
  if (combinedError) return <DataError error={combinedError} onRetry={handleRetry} />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Modul Pembayaran & Kasir</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Tagihan Terbuka</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.outstandingCount}</div><p className="text-xs text-muted-foreground">{formatCurrency(stats.outstandingAmount)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">Transaksi Hari Ini</CardTitle><CheckCircle className="h-4 w-4 text-muted-foreground" /></CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.paidTodayCount}</div><p className="text-xs text-muted-foreground">{formatCurrency(stats.paidTodayAmount)}</p></CardContent>
        </Card>
      </div>

      <Tabs defaultValue="outstanding">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="outstanding"><CircleDollarSign className="mr-2 h-4 w-4" />Tagihan Belum Lunas</TabsTrigger>
          <TabsTrigger value="history"><History className="mr-2 h-4 w-4" />Riwayat Transaksi</TabsTrigger>
        </TabsList>

        <TabsContent value="outstanding" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Cari pasien atau No. RM..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" /></div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Pasien</TableHead><TableHead>Tanggal</TableHead><TableHead>Deskripsi</TableHead><TableHead className="text-right">Jumlah</TableHead><TableHead className="text-center">Aksi</TableHead></TableRow></TableHeader>
                <TableBody>
                  {filteredOutstanding.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8">Tidak ada tagihan terbuka.</TableCell></TableRow>
                  ) : (
                    filteredOutstanding.map(summary => (
                      <TableRow key={summary.id}>
                        <TableCell><div><p className="font-medium">{summary.patientName}</p><p className="text-xs text-muted-foreground">No. RM: {patientMap.get(summary.patientId)?.noRM}</p></div></TableCell>
                        <TableCell>{formatDate(summary.visitDate ?? summary.date)}</TableCell>
                        <TableCell>{summary.serviceDetails}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(summary.totalAmount ?? summary.total)}</TableCell>
                        <TableCell className="text-center"><Button size="sm" onClick={() => handleOpenPayDialog(summary)}>Bayar</Button></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Pasien</TableHead><TableHead>Tanggal Bayar</TableHead><TableHead>Metode</TableHead><TableHead className="text-right">Jumlah</TableHead></TableRow></TableHeader>
                <TableBody>
                  {paymentRecords.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8">Belum ada riwayat transaksi.</TableCell></TableRow>
                  ) : (
                    paymentRecords.map(record => (
                      <TableRow key={record.id}>
                        <TableCell>{patientMap.get(record.patientId)?.name ?? 'Pasien Dihapus'}</TableCell>
                        <TableCell>{formatDate(record.paidAt)}</TableCell>
                        <TableCell><Badge variant="outline">{record.method}</Badge></TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(record.amount)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isPayDialogOpen} onOpenChange={setIsPayDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Proses Pembayaran</DialogTitle>
            <DialogDescription>
              Catat pembayaran untuk pasien <span className="font-semibold">{selectedSummary?.patientName}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Total Tagihan</Label>
              <Input value={formatCurrency(selectedSummary?.totalAmount ?? 0)} disabled />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="payment-method">Metode Pembayaran</Label>
                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                  <SelectTrigger id="payment-method"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map(method => <SelectItem key={method.value} value={method.value}>{method.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount-paid">Jumlah Dibayar</Label>
                <Input id="amount-paid" type="number" value={amountPaid} onChange={(e) => setAmountPaid(Number(e.target.value))} />
              </div>
            </div>
            {amountPaid > (selectedSummary?.totalAmount ?? 0) && (
              <Alert>
                <Banknote className="h-4 w-4" />
                <AlertTitle>Kembalian</AlertTitle>
                <AlertDescription className="font-semibold text-lg">{formatCurrency(amountPaid - (selectedSummary?.totalAmount ?? 0))}</AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPayDialogOpen(false)}>Batal</Button>
            <Button onClick={handleProcessPayment} disabled={isSubmitting}>
              {isSubmitting ? "Memproses..." : "Konfirmasi Pembayaran"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
