import { Router } from "express"
import { AuthController } from "../controllers/authController"

export const authRouter = Router()

authRouter.post("/login", AuthController.login)
authRouter.post("/register", AuthController.register)
authRouter.post("/request-password-reset", AuthController.requestPasswordReset)
authRouter.post("/reset-password", AuthController.resetPassword)
