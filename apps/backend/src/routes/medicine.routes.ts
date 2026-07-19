import { Router } from 'express';
import { collectionPermissions } from '../config/collectionPermissions';
import { requireRole } from '../middlewares/auth';
import { medicineController } from '../modules/medicine';

const router = Router();

// CRUD obat (create/read/update/delete) dilayani oleh generic collection route
// ("/medicines" via registerCollectionRoutes di index.ts), yang sudah punya
// validasi dan role permission untuk collection "medicines". Router ini hanya
// menangani endpoint tambahan yang tidak dicakup collection route tersebut,
// dan harus dimount SEBELUM registerCollectionRoutes agar tidak tertutup
// oleh pola generic "/:id".
router.get('/stock-movements', requireRole(...collectionPermissions.medicines.read), medicineController.getStockMovements);

export default router;
