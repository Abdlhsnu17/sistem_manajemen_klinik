import type { NextFunction, Request, Response } from "express";
import * as userService from "../services/userService";
import { sanitizeUser } from "../utils";

export async function updateAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.id;
    const file = req.file;

    if (!userId) {
      res.status(401).json({ message: "Otentikasi diperlukan." });
      return;
    }

    if (!file) {
      res.status(400).json({ message: "File avatar tidak ditemukan." });
      return;
    }

    const updatedUser = await userService.updateAvatar(userId, file.path);

    res.status(200).json({ user: sanitizeUser(updatedUser) });
  } catch (error) {
    next(error);
  }
}
