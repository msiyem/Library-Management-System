const express = require("express");
const cors = require("cors");
const path = require("path");

const env = require("./config/env");
const routes = require("./routes/index.routes");
const { errorHandler } = require("./middlewares/error.middleware");
const { notFound } = require("./middlewares/notFound.middleware");

const app = express();

app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Keep serving covers uploaded before the Cloudinary migration.
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

app.get("/", (req, res) => {
  res.json({ success: true, message: "IICT Library Management System API is running" });
});

app.get("/health", (req, res) => {
  res.json({ success: true, message: "OK", timestamp: new Date().toISOString() });
});

app.use("/api/v1", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
