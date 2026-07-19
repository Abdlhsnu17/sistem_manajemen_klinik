import type { NextFunction, Request, Response } from 'express';
import { medicineService } from './medicine.service';
import { createHttpError } from '../../utils/httpError';

const createMedicine = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validasi dasar
    const { name, category, stock, price, sellPrice, expiryDate } = req.body;
    if (!name || !category || stock === undefined || (price === undefined && sellPrice === undefined) || !expiryDate) {
      throw createHttpError(400, 'Input tidak lengkap. Pastikan nama, kategori, stok, harga, dan tanggal kedaluwarsa terisi.');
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

const getStockMovements = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const movements = await medicineService.getStockMovements(limit);
    res.status(200).json(movements);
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
  getStockMovements,
  updateMedicine,
  deleteMedicine,
};
