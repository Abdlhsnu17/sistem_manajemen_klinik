import { randomUUID } from 'crypto';
import db from '../config/mysqlClient';
import { writeCollection } from '../models/store';
import type { Medicine, NewMedicinePayload } from '../types/medicine.types';

/**
 * Synchronizes the entire 'medicines' table with the 'collections' store.
 * This is a measure to ensure data consistency across different data access patterns
 * where some parts of the app might still read from the 'collections' table.
 */
const syncToCollectionStore = async () => {
  try {
    const [allMedicines] = await db.query('SELECT * FROM medicines ORDER BY name ASC');
    await writeCollection('medicines', allMedicines as Medicine[]);
  } catch (error) {
    // Log this error, but don't let it fail the main operation
    console.error('[medicine.service] Failed to sync with collection store:', error);
  }
};
/**
 * Membuat data obat baru di database.
 * @param payload Data obat dari frontend.
 * @returns Data obat lengkap yang telah disimpan.
 */
const create = async (payload: NewMedicinePayload): Promise<Medicine> => {
  const { name, category, stock, minStock, sellPrice, unit, expiryDate } = payload;
  const resolvedUnit = unit || 'Tablet';

  // Logika sederhana untuk menentukan apakah obat memerlukan resep berdasarkan kategori
  const requiresPrescription = [
    'Antibiotik', 'Antivirus', 'Diabetes', 'Hipertensi & Kardiovaskular', 
    'Injeksi', 'Emergency', 'Antikoagulan & Antiplatelet'
  ].includes(category);

  const newMedicine = {
    id: randomUUID(),
    code: `OBT-${Date.now()}`, // Kode unik sederhana
    name: name,
    brandName: name, // Default nama dagang = nama generik
    form: resolvedUnit as Medicine['form'],
    strength: '', // Tidak ada di form, default kosong
    unit: resolvedUnit,
    group: 'Umum', // Default
    category: category as Medicine['category'],
    manufacturer: '', // Tidak ada di form
    supplier: '', // Tidak ada di form
    buyPrice: 0, // Tidak ada di form, perlu diisi saat modul pembelian dibuat
    sellPrice: sellPrice ?? payload.price ?? 0,
    stock: stock,
    minStock: minStock,
    maxStock: stock * 2, // Default stok maks = 2x stok awal
    batchNumber: '', // Tidak ada di form
    expiryDate: expiryDate,
    location: 'Gudang Utama', // Default
    barcode: '', // Tidak ada di form
    isActive: true,
    requiresPrescription: requiresPrescription,
  };

  const query = 'INSERT INTO medicines SET ?';
  await db.query(query, [newMedicine]);

  // Ambil kembali data yang baru saja dimasukkan untuk memastikan konsistensi
  const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [newMedicine.id]);
  
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Gagal mengambil data obat setelah pembuatan.');
  }

  await syncToCollectionStore();

  return (rows as Medicine[])[0];
};

/**
 * Memperbarui data obat di database.
 * @param id ID obat yang akan diperbarui.
 * @param payload Data obat yang akan diubah.
 * @returns Data obat lengkap yang telah diperbarui.
 */
const update = async (id: string, payload: Partial<Medicine>): Promise<Medicine> => {
  // Hapus properti yang tidak boleh diubah secara langsung
  const { id: _, createdAt: __, updatedAt: ___, ...updateData } = payload;

  if (Object.keys(updateData).length === 0) {
    // Jika payload kosong, ambil dan kembalikan data saat ini
    const [currentRows] = await db.query('SELECT * FROM medicines WHERE id = ?', [id]);
    if (!Array.isArray(currentRows) || currentRows.length === 0) {
      throw new Error('Obat dengan ID tersebut tidak ditemukan.');
    }
    return (currentRows as Medicine[])[0];
  }

  const query = 'UPDATE medicines SET ? WHERE id = ?';
  await db.query(query, [updateData, id]);

  // Ambil kembali data yang baru saja diperbarui untuk memastikan konsistensi
  const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [id]);
  
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Gagal mengambil data obat setelah pembaruan.');
  }

  await syncToCollectionStore();

  return (rows as Medicine[])[0];
};

/**
 * Mengambil semua data obat dari database.
 */
const getAll = async (): Promise<Medicine[]> => {
    const [rows] = await db.query('SELECT * FROM medicines ORDER BY name ASC');
    return rows as Medicine[];
}

/**
 * Menghapus data obat dari database.
 * @param id ID obat yang akan dihapus.
 */
const remove = async (id: string): Promise<void> => {
  const query = 'DELETE FROM medicines WHERE id = ?';
  const [result] = await db.query(query, [id]);

  const affectedRows = (result as any).affectedRows;
  if (affectedRows === 0) {
    // This isn't a critical error if the item was already gone, but good for debugging.
    console.warn(`[medicine.service] Delete operation for ID ${id} affected 0 rows.`);
  }

  await syncToCollectionStore(); // Sync after delete
};

export const medicineService = { create, getAll, update, remove };
