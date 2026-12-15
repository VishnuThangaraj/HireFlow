import http from "node:http";
import app from "./app.js";
import env from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import {
  startAutoGhostingJob,
  stopAutoGhostingJob,
} from "./jobs/autoGhosting.job.js";

const bootstrap = async () => {
  const PORT = env.PORT;

  try {
    if (!env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured. Set JWT_SECRET in .env.");
    }

    await connectDatabase();

    const httpServer = http.createServer(app);

    httpServer.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        console.error(
          `[SERVER ERROR] Port ${PORT} is already in use by another process.`,
        );
      } else {
        console.error("[SERVER ERROR] HTTP server error:", err);
      }
      process.exit(1);
    });

    httpServer.listen(PORT, () => {
      console.log(`HireFlow API Server Running on PORT: ${PORT}`);
      startAutoGhostingJob();
    });

    let isShuttingDown = false;
    const shutdown = (signal: string) => {
      if (isShuttingDown) return;
      isShuttingDown = true;

      console.log(`Signal ${signal} received, shutting down gracefully...`);

      httpServer.close(async () => {
        try {
          await stopAutoGhostingJob();
          await disconnectDatabase();
          process.exit(0);
        } catch (err) {
          console.error("[SERVER] Error during shutdown:", err);
          process.exit(1);
        }
      });

      setTimeout(() => {
        console.error("[SERVER] Forced shutdown timed out.");
        process.exit(1);
      }, 10000).unref();
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error(`Failed to start HireFlow API server on port ${PORT}`);
    console.error(error);
    process.exit(1);
  }
};

bootstrap();
