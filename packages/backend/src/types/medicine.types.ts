/**
 * Merepresentasikan struktur lengkap dari tabel 'medicines' di database,
 * sesuai dengan rancangan master data farmasi.
 */
export interface Medicine {
  id: string;
  code: string;
  name: string; // Nama Generik
  brandName?: string; // Nama Dagang
  form?: string; // Bentuk Sediaan (Tablet, Sirup)
  strength?: string; // Kekuatan (500mg)
  unit: string; // Satuan (Tablet, Botol)
  group?: string; // Golongan (Obat Keras, Bebas)
  category: string;
  manufacturer?: string; // Produsen
  supplier?: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  maxStock?: number;
  batchNumber?: string;
  expiryDate: string; // YYYY-MM-DD
  location?: string; // Lokasi Gudang
  barcode?: string;
  isActive: boolean;
  requiresPrescription: boolean;
  createdAt: string;
  updatedAt:string;
}

/**
 * Tipe data yang diterima dari frontend saat membuat obat baru.
 */
export type NewMedicinePayload = Omit<Medicine, 'id' | 'code' | 'buyPrice' | 'isActive' | 'requiresPrescription' | 'createdAt' | 'updatedAt'> & { price: number };