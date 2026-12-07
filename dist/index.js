"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const cors_1 = __importDefault(require("cors"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const catalogRoutes_1 = __importDefault(require("./routes/catalogRoutes"));
const orderRoutes_1 = __importDefault(require("./routes/orderRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
const configuredOrigins = process.env.CORS_ORIGIN
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
const allowedOrigins = !configuredOrigins?.length || configuredOrigins.includes("*")
    ? "*"
    : configuredOrigins;
// Middleware
app.use(express_1.default.json());
app.use((0, cors_1.default)({
    origin: allowedOrigins,
}));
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
app.use("/api/auth", authRoutes_1.default);
app.use("/api", catalogRoutes_1.default);
app.use("/api/orders", orderRoutes_1.default);
app.use((_req, res) => {
    res.status(404).json({ message: "Endpoint tidak ditemukan" });
});
app.use((error, _req, res, _next) => {
    console.error("Server error:", error);
    res.status(500).json({ message: "Terjadi kesalahan server" });
});
// Jalankan server
app.listen(PORT, () => {
    console.log(` Server berjalan di http://localhost:${PORT}`);
});
