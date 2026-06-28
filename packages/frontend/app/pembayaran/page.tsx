"use client";
import { CreditCard, HandCoins, Landmark, QrCode, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const paymentMethods = [
  {
    title: "Tunai",
    description: "Pembayaran langsung di loket klinik.",
    icon: <HandCoins size={48} />,
  },
  {
    title: "Debit Bank",
    description: "Gunakan kartu debit Bank Mandiri atau BCA.",
    icon: <CreditCard size={48} />,
  },
  {
    title: "QRIS",
    description: "Scan QRIS (BI) untuk transaksi cepat.",
    icon: <QrCode size={48} />,
  },
  {
    title: "Asuransi Kesehatan",
    description: "Terima polis dari mitra asuransi jiwa/kesehatan.",
    icon: <ShieldCheck size={48} />,
  },
  {
    title: "BPJS Kesehatan",
    description: "Tranfser klaim melalui portal resmi.",
    icon: <Landmark size={48} />,
  },
];

export default function PembayaranPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pilih Metode Pembayaran</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {paymentMethods.map((method) => (
          <Card key={method.title} className="cursor-pointer hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-lg font-medium">{method.title}</CardTitle>
              {method.icon}
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{method.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
