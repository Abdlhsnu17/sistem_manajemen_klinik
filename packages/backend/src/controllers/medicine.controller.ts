import type { NextFunction, Request, Response } from 'express';
import { medicineService } from '../services/medicine.service';

const createMedicine = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validasi dasar
    const { name, category, stock, price, expiryDate } = req.body;
    if (!name || !category || stock === undefined || price === undefined || !expiryDate) {
      return res.status(400).json({ message: 'Input tidak lengkap. Pastikan nama, kategori, stok, harga, dan tanggal kedaluwarsa terisi.' });
    }

    const newMedicine = await medicineService.create(req.body);
    res.status(201).json(newMedicine);
  } catch (error) {
    next(error);
  }
};

const getAllMedicines = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const medicines = await medicineService.getAll();
        res.status(200).json(medicines);
    } catch (error) {
        next(error);
    }
};

export const medicineController = {
  createMedicine,
  getAllMedicines,
};