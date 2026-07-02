import { medicineRepository } from './medicine.repository';
import type { Medicine, NewMedicinePayload } from '@sistem-klinik/types';
import { generateId } from '@sistem-klinik/utils';

/**
 * Creates a new medicine record.
 * @param payload New medicine data from the frontend.
 * @returns The complete medicine data that was saved.
 */
const create = async (payload: NewMedicinePayload): Promise<Medicine> => {
    const newMedicine: Medicine = {
        id: generateId(),
        code: `OBT-${Date.now()}`,
        status: 'Tersedia',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...payload,
        // Ensure required fields that might be optional in payload have defaults
        minStock: payload.minStock ?? 0,
        price: payload.price ?? 0,
        sellPrice: payload.sellPrice ?? payload.price ?? 0,
        genericName: payload.name,
        unit: payload.unit ?? 'Tablet',
        form: payload.form ?? 'Tablet',
        manufacturer: payload.manufacturer ?? '',
        description: payload.description ?? '',
    };

    await medicineRepository.create(newMedicine);
    
    const createdMedicine = await medicineRepository.findById(newMedicine.id);
    if (!createdMedicine) {
        throw new Error('Failed to create or retrieve medicine after creation.');
    }

    return createdMedicine;
};

/**
 * Updates an existing medicine record.
 * @param id The ID of the medicine to update.
 * @param payload The data to update.
 * @returns The complete updated medicine data.
 */
const update = async (id: string, payload: Partial<Medicine>): Promise<Medicine> => {
    const existingMedicine = await medicineRepository.findById(id);
    if (!existingMedicine) {
        throw new Error('Medicine not found.');
    }

    const updateData: Partial<Medicine> = {
        ...payload,
        updatedAt: new Date().toISOString(),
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
        throw new Error('Failed to retrieve medicine after update.');
    }
    
    return updatedMedicine;
};

/**
 * Retrieves all medicines.
 */
const getAll = async (): Promise<Medicine[]> => {
    return medicineRepository.findAll();
}

/**
 * Deletes a medicine.
 * @param id The ID of the medicine to delete.
 */
const remove = async (id: string): Promise<void> => {
    // Here you could add business logic checks, e.g., check if the medicine is in any active prescriptions.
    // This example keeps it simple.
    const affectedRows = await medicineRepository.remove(id);
    if (affectedRows === 0) {
        // This could mean the medicine was already deleted, or never existed.
        // Depending on requirements, you might want to throw an error here.
        console.warn(`[medicine.service] Delete operation for ID ${id} affected 0 rows.`);
    }
};

export const medicineService = { create, getAll, update, remove };
