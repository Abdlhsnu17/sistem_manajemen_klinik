import db from '../config/mysqlClient';
import { readCollection, writeCollection } from '../models/store';
import type { Medicine, NewMedicinePayload } from '../types/medicine.types';
import { generateId } from '../utils';

/**
 * Synchronizes the entire 'medicines' table with the 'collections' store.
 * This is a measure to ensure data consistency across different data access patterns
 * where some parts of the app might still read from the 'collections' table.
 */
const syncToCollectionStore = async (
  operation: 'create' | 'update' | 'delete' | 'full',
  data?: Medicine | Partial<Medicine> & { id: string }
) => {
  try {
    if (operation === 'full' || !data) {
      const [allMedicines] = await db.query('SELECT * FROM medicines ORDER BY name ASC');
      await writeCollection('medicines', allMedicines as Medicine[]);
      return;
    }

    const medicines = (await readCollection('medicines')) as Medicine[];
    if (operation === 'create') {
      medicines.push(data as Medicine);
    } else if (operation === 'update') {
      const index = medicines.findIndex((m) => m.id === data.id);
      if (index !== -1) medicines[index] = { ...medicines[index], ...data };
    } else if (operation === 'delete') {
      const index = medicines.findIndex((m) => m.id === data.id);
      if (index !== -1) medicines.splice(index, 1);
    }
    medicines.sort((a, b) => a.name.localeCompare(b.name));
    await writeCollection('medicines', medicines);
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
    id: generateId(),
    code: `OBT-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`, // Kode lebih unik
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

  await syncToCollectionStore('create', (rows as Medicine[])[0]);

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
    return (currentRows as Medicine[])[0]; // Tidak perlu sync karena tidak ada perubahan
  }

  // Ambil data obat saat ini untuk perbandingan
  const [existingRows] = await db.query('SELECT * FROM medicines WHERE id = ?', [id]);
  if (!Array.isArray(existingRows) || existingRows.length === 0) {
    throw new Error('Obat dengan ID tersebut tidak ditemukan untuk pembaruan.');
  }
  const existingMedicine = (existingRows as Medicine[])[0];

  // Jika stok diubah, perbarui status secara otomatis
  if (typeof updateData.stock === 'number') {
    const newStock = updateData.stock;
    updateData.status = newStock <= 0 ? 'Habis' : newStock <= existingMedicine.minStock ? 'Stok Rendah' : 'Tersedia';
  }

  const query = 'UPDATE medicines SET ? WHERE id = ?';
  await db.query(query, [updateData, id]);

  // Ambil kembali data yang baru saja diperbarui untuk memastikan konsistensi
  const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [id]);
  
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Gagal mengambil data obat setelah pembaruan.');
  }

  const updatedMedicine = (rows as Medicine[])[0];

  await syncToCollectionStore('update', updatedMedicine);

  return updatedMedicine;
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
  // Cek apakah obat masih ada di resep aktif
  const [requests] = await db.query(
    'SELECT COUNT(*) as count FROM pharmacy_requests WHERE JSON_CONTAINS(items, ?)',
    [JSON.stringify({ medicineId: id })]
  );
  const activeRequestsCount = (requests as any)[0].count;
  if (activeRequestsCount > 0) {
    throw new Error(`Obat tidak dapat dihapus karena masih terdaftar di ${activeRequestsCount} resep aktif.`);
  }

  // Contoh validasi tambahan: Cek keterkaitan dengan tabel lain, misal 'medical_equipments'
  const [equipments] = await db.query(
    'SELECT COUNT(*) as count FROM medical_equipments WHERE notes LIKE ?',
    [`%medicine_id:${id}%`] // Asumsi format relasi di catatan
  );
  const relatedEquipmentsCount = (equipments as any)[0].count;
  if (relatedEquipmentsCount > 0) {
    throw new Error(`Obat tidak dapat dihapus karena terkait dengan ${relatedEquipmentsCount} catatan alat medis.`);
  }

  const query = 'DELETE FROM medicines WHERE id = ?';
  const [result] = await db.query(query, [id]);

  const affectedRows = (result as any).affectedRows;
  if (affectedRows === 0) {
    // This isn't a critical error if the item was already gone, but good for debugging.
    console.warn(`[medicine.service] Delete operation for ID ${id} affected 0 rows.`);
  }

  await syncToCollectionStore('delete', { id }); // Sync after delete
};

export const medicineService = { create, getAll, update, remove };
