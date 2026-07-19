import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { medicineService } from './medicine.service';

const getStockMovements = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const movements = await medicineService.getStockMovements(limit);
    sendSuccess(res, movements);
  } catch (error) {
    next(error);
  }
};

export const medicineController = {
  getStockMovements,
};
