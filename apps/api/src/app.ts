import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import express, { type Application, type Request, type Response } from "express";

import env from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import corsOptions from "./config/cors.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { notFound } from "./middleware/notFound.middleware.js";

const app: Application = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req: Request, res: Response) => {
  res.send(`HireFlow API Running — Version ${env.PROJECT_VERSION}`);
});

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    version: env.PROJECT_VERSION,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", async (req, _res, next) => {
  if (req.path === "/" || req.path === "/health") {
    return next();
  }
  try {
    await connectDatabase();
    return next();
  } catch (err) {
    return next(err);
  }
});

app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

export default app;
