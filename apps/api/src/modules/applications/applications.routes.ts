import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import {
  create,
  getOne,
  list,
  remove,
  update,
  updateStatus,
} from "./applications.controller.js";
import {
  changeStatusSchema,
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from "./applications.validation.js";

const router: Router = Router();

router.use(requireAuth);

router.get("/", validate(listApplicationsQuerySchema, "query"), list);
router.post("/", validate(createApplicationSchema), create);
router.get("/:id", getOne);
router.patch("/:id", validate(updateApplicationSchema), update);
router.patch("/:id/status", validate(changeStatusSchema), updateStatus);
router.delete("/:id", remove);

export default router;
