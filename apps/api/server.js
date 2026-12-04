require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const connection = require("./src/db/connection");
const responseHandler = require("./src/middleware/responseHandler");
const errorHandler = require("./src/middleware/errorHandler");

const authRouter = require("./src/routes/auth.routes");
const projectRouter = require("./src/routes/projects.route");
const projectTypeRouter = require("./src/routes/project-type.routes");
const contactRouter = require("./src/routes/contact.routes");
const experienceRouter = require("./src/routes/experiences.routes");
const resumeRouter = require("./src/routes/resume.routes");
const techRouter = require("./src/routes/tech.routes");

const app = express();
app.set("trust proxy", true);
const PORT = process.env.PORT || 8765;

// Initialize database connection
connection().catch((err) => {
  console.error("Initial MongoDB connection failure:", err.message);
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(responseHandler);

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173,http://localhost:5476"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  }),
);

// Ensure DB connection is established before handling API requests (serverless cold starts / retries)
app.use("/api", async (req, res, next) => {
  try {
    await connection();
    next();
  } catch (err) {
    next(err);
  }
});

// Routes
app.use("/api", authRouter);
app.use("/api", projectRouter);
app.use("/api", projectTypeRouter);
app.use("/api", contactRouter);
app.use("/api", experienceRouter);
app.use("/api", resumeRouter);
app.use("/api", techRouter);

// Health check
app.get("/", (req, res) => {
  res.success(
    { status: "ok", timestamp: new Date().toISOString() },
    "Portfolio backend is running",
  );
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.error(`Route ${req.originalUrl} not found`, 404);
});

// Centralized error handling middleware
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
