import { Router } from 'express';
import { medicineController } from '../controllers/medicine.controller';

const router = Router();

// Endpoint untuk mengambil semua obat (sudah ada di halaman farmasi)
router.get('/', medicineController.getAllMedicines);

// Endpoint untuk menambah obat baru
router.post('/', medicineController.createMedicine);

// Endpoint untuk memperbarui obat
router.put('/:id', medicineController.updateMedicine);

// Endpoint untuk menghapus obat
router.delete('/:id', medicineController.deleteMedicine);

export default router;