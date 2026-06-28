import type { Medicine } from "./index";

export type MedicineCategory = Medicine["category"];
export type MedicineForm = Medicine["form"];

export interface NewMedicinePayload {
  name: string;
  category: string;
  stock: number;
  minStock?: number;
  price?: number;
  sellPrice?: number;
  unit?: string;
  form?: string;
  manufacturer?: string;
  expiryDate: string;
  description?: string;
}

export type UpdateMedicinePayload = Partial<NewMedicinePayload & Medicine>;
export type { Medicine };
