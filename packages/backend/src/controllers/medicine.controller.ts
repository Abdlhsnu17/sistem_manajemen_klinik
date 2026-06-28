import type { NextFunction, Request, Response } from 'express';
import { medicineService } from '../services/medicine.service';

const createMedicine = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validasi dasar
    const { name, category, stock, price, sellPrice, expiryDate } = req.body;
    if (!name || !category || stock === undefined || (price === undefined && sellPrice === undefined) || !expiryDate) {
      return res.status(400).json({ message: 'Input tidak lengkap. Pastikan nama, kategori, stok, harga, dan tanggal kedaluwarsa terisi.' });
    }

    const newMedicine = await medicineService.create({
      ...req.body,
      sellPrice: sellPrice ?? price,
      price: price ?? sellPrice,
    });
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

const updateMedicine = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updatedMedicine = await medicineService.update(req.params.id, req.body);
    res.status(200).json(updatedMedicine);
  } catch (error) {
    next(error);
  }
};

const deleteMedicine = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await medicineService.remove(req.params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const medicineController = {
  createMedicine,
  getAllMedicines,
  updateMedicine,
  deleteMedicine,
};
