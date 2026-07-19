import type { NextFunction, Request, Response } from 'express';
import { medicineService } from './medicine.service';

const getStockMovements = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const movements = await medicineService.getStockMovements(limit);
    res.status(200).json(movements);
  } catch (error) {
    next(error);
  }
};

export const medicineController = {
  getStockMovements,
};
