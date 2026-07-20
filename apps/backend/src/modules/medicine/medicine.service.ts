import type { Medicine, StockMovement } from '@sistem-klinik/types';
import { createHttpError } from '../../utils/httpError';
import { medicineRepository } from './medicine.repository';

/**
 * Updates an existing medicine record.
 * @param id The ID of the medicine to update.
 * @param payload The data to update.
 * @returns The complete updated medicine data.
 */
const update = async (id: string, payload: Partial<Medicine>): Promise<Medicine> => {
    const existingMedicine = await medicineRepository.findById(id);
    if (!existingMedicine) {
        throw createHttpError(404, 'Obat tidak ditemukan.');
    }

    // Kolom `updatedAt` di tabel `medicines` sudah ON UPDATE CURRENT_TIMESTAMP,
    // jadi tidak perlu (dan tidak boleh) dikirim manual: MySQL menolak string
    // ISO 8601 ("...T...Z") untuk kolom datetime, hanya menerima "YYYY-MM-DD HH:MM:SS".
    const updateData: Partial<Medicine> = {
        ...payload,
    };
    
    // Automatically update status based on stock if stock is being changed
    if (typeof payload.stock === 'number') {
        const minStock = payload.minStock ?? existingMedicine.minStock;
        if (payload.stock <= 0) {
            updateData.status = 'Habis';
        } else if (payload.stock <= minStock) {
            updateData.status = 'Stok Rendah';
        } else {
            updateData.status = 'Tersedia';
        }
    }

    await medicineRepository.update(id, updateData);

    const updatedMedicine = await medicineRepository.findById(id);
    if (!updatedMedicine) {
        throw createHttpError(500, 'Gagal mengambil data obat setelah proses pembaruan.');
    }
    
    return updatedMedicine;
};

const getStockMovements = async (limit?: number): Promise<StockMovement[]> => {
    return medicineRepository.findStockMovements(limit);
}

export const medicineService = { getStockMovements, update };
