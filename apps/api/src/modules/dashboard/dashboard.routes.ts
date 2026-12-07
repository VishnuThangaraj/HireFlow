import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { overview, recentActivity } from "./dashboard.controller.js";

const router: Router = Router();

router.use(requireAuth);

router.get("/overview", overview);
router.get("/activity", recentActivity);

export default router;
