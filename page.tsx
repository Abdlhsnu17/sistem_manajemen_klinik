"use client"

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { getApiUrl } from "@/lib/api-client";
import { downloadWithAuth } from "@/lib/download-with-auth";
import { FileDown, LineChart } from "lucide-react";
import { useState } from "react";
import { DateRange } from "react-day-picker";

type ReportType = "visits" | "finance" | "inventory";

const reportOptions: { value: ReportType; label: string }[] = [
  { value: "visits", label: "Laporan Kunjungan Pasien" },
  { value: "finance", label: "Laporan Keuangan" },
  { value: "inventory", label: "Laporan Stok Obat" },
];

export default function LaporanPage() {
  const [reportType, setReportType] = useState<ReportType | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [reportData, setReportData] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGenerateReport = async () => {
    if (!reportType) {
      toast({ title: "Pilih Jenis Laporan", description: "Anda harus memilih jenis laporan terlebih dahulu.", variant: "destructive" });
      return;
    }

    setLoading(true);
    setReportData(null);

    // Placeholder: Di sini Anda akan memanggil API backend yang sesungguhnya
    // Contoh: const data = await getVisitReport({ from: dateRange?.from, to: dateRange?.to });
    // Untuk demo, kita gunakan data dummy.
    setTimeout(() => {
      let dummyData = [];
      if (reportType === 'visits') {
        dummyData = [
          { date: '2023-10-01', patientName: 'Budi', doctorName: 'Dr. Strange', service: 'Konsultasi Umum' },
          { date: '2023-10-01', patientName: 'Ani', doctorName: 'Dr. House', service: 'Pemeriksaan Gigi' },
        ];
      } else if (reportType === 'finance') {
        dummyData = [
          { date: '2023-10-01', description: 'Pendapatan Konsultasi', amount: 150000 },
          { date: '2023-10-01', description: 'Pendapatan Obat', amount: 75000 },
        ];
      }
      setReportData(dummyData);
      setLoading(false);
    }, 1000);
  };

  const handleExport = async () => {
    if (!reportType) return;

    const from = dateRange?.from?.toISOString();
    const to = dateRange?.to?.toISOString();
    const query = new URLSearchParams({
      ...(from && { from }),
      ...(to && { to }),
    }).toString();

    const url = getApiUrl(`/reports/${reportType}/export?${query}`);
    const filename = `laporan_${reportType}_${new Date().toISOString().split('T')[0]}.csv`;

    try {
      toast({ title: "Mempersiapkan Unduhan...", description: "Laporan sedang dibuat dan akan segera diunduh." });
      await downloadWithAuth(url, filename);
    } catch (error) {
      console.error("Gagal mengunduh laporan:", error);
      toast({ title: "Gagal Mengunduh", description: "Tidak dapat mengunduh file laporan dari server.", variant: "destructive" });
    }
  };

  const renderReportTable = () => {
    if (!reportData) return null;
    if (reportData.length === 0) return <p className="text-muted-foreground">Tidak ada data untuk ditampilkan.</p>;

    const headers = Object.keys(reportData[0]);

    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {headers.map(header => <TableHead key={header}>{header}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {reportData.map((row, index) => (
              <TableRow key={index}>
                {headers.map(header => <TableCell key={header}>{row[header]}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Laporan</h1>
          <p className="text-muted-foreground text-sm">
            Hasilkan laporan operasional dan keuangan klinik.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LineChart className="h-5 w-5" />
            Generator Laporan
          </CardTitle>
          <CardDescription>Pilih jenis laporan dan rentang tanggal untuk melihat data.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Jenis Laporan</Label>
              <Select onValueChange={(v) => setReportType(v as ReportType)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih jenis laporan" />
                </SelectTrigger>
                <SelectContent>
                  {reportOptions.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Rentang Tanggal</Label>
              <DateRangePicker date={dateRange} onDateChange={setDateRange} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleGenerateReport} disabled={loading}>
              {loading ? "Menghasilkan..." : "Hasilkan Laporan"}
            </Button>
            <Button variant="outline" onClick={handleExport} disabled={!reportData || reportData.length === 0}>
              <FileDown className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          {loading && <p>Memuat data laporan...</p>}
          {reportData && <div className="pt-4">{renderReportTable()}</div>}
        </CardContent>
      </Card>
    </div>
  );
}