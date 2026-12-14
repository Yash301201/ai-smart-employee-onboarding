import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { seedDemoData } from "./config/seedDemoData.js";
import { healthController } from "./controllers/healthController.js";
import { authenticate } from "./middleware/auth.js";
import { assistantRouter } from "./routes/assistant.js";
import { authRouter } from "./routes/auth.js";
import { documentsRouter } from "./routes/documents.js";
import { onboardingRouter } from "./routes/onboarding.js";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: "1mb" }));
app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);
app.get("/api/v1/health", healthController);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/onboarding", onboardingRouter);
app.use("/api/v1/documents", documentsRouter);
app.use("/api/v1/assistant", assistantRouter);
app.use("/api/v1", (_request, response) =>
  response.status(404).json({ message: "API route not found." }),
);
app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error instanceof Error ? error.message : error);
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : 500;
    response.status(status).json({
      message:
        status < 500 && error instanceof Error
          ? error.message
          : "An unexpected server error occurred.",
    });
  },
);

async function start(): Promise<void> {
  try {
    await connectDatabase();
    await seedDemoData();
    app.listen(env.PORT, "127.0.0.1", () =>
      console.log(
        "Employee onboarding API listening at http://127.0.0.1:" + env.PORT,
      ),
    );
  } catch (error) {
    console.error(
      "Could not connect to MongoDB. Start MongoDB or update server/.env MONGODB_URI.",
    );
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
void start();
