import type { Medicine, StockMovement } from "@sistem-klinik/types";
import db from "@sistem-klinik/database";

type StockMovementPayload = {
  medicineId: string;
  quantityChange: number;
  reason: "dispense" | "adjustment" | "stock-opname";
  referenceId?: string;
  notes?: string;
};

const findById = async (id: string): Promise<Medicine | null> => {
  const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [id]);
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }
  return (rows as Medicine[])[0];
};

const findAll = async (): Promise<Medicine[]> => {
  const [rows] = await db.query('SELECT * FROM medicines ORDER BY name ASC');
  return rows as Medicine[];
};

const create = async (medicine: Medicine): Promise<void> => {
  await db.query('INSERT INTO medicines SET ?', [medicine]);
};

const update = async (id: string, data: Partial<Medicine>): Promise<void> => {
  await db.query('UPDATE medicines SET ? WHERE id = ?', [data, id]);
};

const remove = async (id: string): Promise<number> => {
  const [result] = await db.query('DELETE FROM medicines WHERE id = ?', [id]);
  return (result as any).affectedRows;
};

const recordStockMovement = async (payload: StockMovementPayload): Promise<void> => {
  await db.query(
    `INSERT INTO stock_movements (medicineId, quantityChange, reason, referenceId, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [payload.medicineId, payload.quantityChange, payload.reason, payload.referenceId ?? null, payload.notes ?? null],
  );
};

const findStockMovements = async (limit = 100): Promise<StockMovement[]> => {
  const safeLimit = Math.max(1, Math.min(limit, 500));
  const [rows] = await db.query(
    `SELECT
       sm.id,
       sm.medicineId,
       m.name as medicineName,
       sm.quantityChange,
       sm.reason,
       sm.referenceId,
       sm.notes,
       sm.createdAt
     FROM stock_movements sm
     LEFT JOIN medicines m ON m.id = sm.medicineId
     ORDER BY sm.createdAt DESC, sm.id DESC
     LIMIT ?`,
    [safeLimit],
  );
  return rows as StockMovement[];
};

export const medicineRepository = { findById, findAll, create, update, remove, recordStockMovement, findStockMovements };
