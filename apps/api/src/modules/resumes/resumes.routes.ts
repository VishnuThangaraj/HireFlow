import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { resumeUploadMiddleware } from "../../middleware/upload.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import {
  list,
  remove,
  rename,
  streamFile,
  upload,
} from "./resumes.controller.js";
import {
  renameResumeSchema,
  resumeIdParamSchema,
  uploadResumeBodySchema,
} from "./resumes.validation.js";

const router: Router = Router();

router.use(requireAuth);

router.get("/", list);
router.post(
  "/",
  resumeUploadMiddleware,
  validate(uploadResumeBodySchema),
  upload,
);
router.get("/:id/file", validate(resumeIdParamSchema, "params"), streamFile);
router.patch(
  "/:id",
  validate(resumeIdParamSchema, "params"),
  validate(renameResumeSchema),
  rename,
);
router.delete("/:id", validate(resumeIdParamSchema, "params"), remove);

export default router;
