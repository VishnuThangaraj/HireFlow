import { Router } from "express";
import env from "../config/env.js";
import authRoutes from "../modules/auth/auth.routes.js";
import applicationsRoutes from "../modules/applications/applications.routes.js";
import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";
import interviewsRoutes from "../modules/interviews/interviews.routes.js";
import resumesRoutes from "../modules/resumes/resumes.routes.js";

const router: Router = Router();

router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: `HireFlow - Server Running Version : ${env.PROJECT_VERSION}`,
  });
});

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    version: env.PROJECT_VERSION,
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRoutes);
router.use("/applications", applicationsRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/interviews", interviewsRoutes);
router.use("/resumes", resumesRoutes);

export default router;
