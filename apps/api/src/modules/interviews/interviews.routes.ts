import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import {
  create,
  getOne,
  list,
  remove,
  update,
} from "./interviews.controller.js";
import {
  createInterviewSchema,
  interviewIdParamSchema,
  listInterviewsQuerySchema,
  updateInterviewSchema,
} from "./interviews.validation.js";

const router: Router = Router();

router.use(requireAuth);

router.get("/", validate(listInterviewsQuerySchema, "query"), list);
router.post("/", validate(createInterviewSchema), create);
router.get("/:id", validate(interviewIdParamSchema, "params"), getOne);
router.patch(
  "/:id",
  validate(interviewIdParamSchema, "params"),
  validate(updateInterviewSchema),
  update,
);
router.delete("/:id", validate(interviewIdParamSchema, "params"), remove);

export default router;
