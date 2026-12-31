import { Router } from "express";
import * as authController from "../Controllers/AuthController.js"

const authRouter= Router();

authRouter.post("/register",authController.register);
authRouter.get("/get-me",authController.getMe);
authRouter.get("/refreshtoken",authController.refreshToken);
authRouter.get("/logout",authController.logout);
authRouter.get("/logoutall",authController.logoutAll);
authRouter.post("/login",authController.login);
authRouter.post("/verify-email",authController.verifyEmail);

export default authRouter;