import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import catalogRoutes from "./routes/catalogRoutes";
import orderRoutes from "./routes/orderRoutes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const configuredOrigins = process.env.CORS_ORIGIN
  ?.split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const allowedOrigins =
  !configuredOrigins?.length || configuredOrigins.includes("*")
    ? "*"
    : configuredOrigins;

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Route utama
app.get("/", (req, res) => {
  res.json({
    message: "Snack and Food API berjalan!"
  });
});

// Route autentikasi
app.use("/api/auth", authRoutes);
app.use("/api", catalogRoutes);
app.use("/api/orders", orderRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: "Endpoint tidak ditemukan" });
});

app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Server error:", error);
  res.status(500).json({ message: "Terjadi kesalahan server" });
});

// Jalankan server
app.listen(PORT, () => {
  console.log(` Server berjalan di http://localhost:${PORT}`);
});