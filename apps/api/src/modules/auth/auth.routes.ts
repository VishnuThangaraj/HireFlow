import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { profileImageUploadMiddleware } from "../../middleware/upload.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import {
  changePassword,
  login,
  logout,
  me,
  register,
  removeProfileImage,
  updateProfile,
  updateProfileImage,
} from "./auth.controller.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "./auth.validation.js";

const router: Router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);
router.patch(
  "/me",
  requireAuth,
  validate(updateProfileSchema),
  updateProfile,
);
router.patch(
  "/me/password",
  requireAuth,
  validate(changePasswordSchema),
  changePassword,
);
router.patch(
  "/me/profile-image",
  requireAuth,
  profileImageUploadMiddleware,
  updateProfileImage,
);
router.delete("/me/profile-image", requireAuth, removeProfileImage);

export default router;
