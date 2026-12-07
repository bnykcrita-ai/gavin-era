"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
function requireAuth(req, res, next) {
    const authorization = req.headers.authorization;
    const secret = process.env.JWT_SECRET;
    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Token tidak ditemukan" });
    }
    if (!secret) {
        return res.status(500).json({ message: "Konfigurasi server belum lengkap" });
    }
    try {
        const payload = jsonwebtoken_1.default.verify(authorization.slice(7), secret);
        if (typeof payload !== "object" ||
            typeof payload.id !== "number" ||
            typeof payload.email !== "string") {
            return res.status(401).json({ message: "Token tidak valid atau kedaluwarsa" });
        }
        req.user = {
            id: payload.id,
            email: payload.email,
            role: payload.role === "admin" ? "admin" : "user",
        };
        return next();
    }
    catch {
        return res.status(401).json({ message: "Token tidak valid atau kedaluwarsa" });
    }
}
function requireRole(role) {
    return (req, res, next) => {
        if (req.user?.role !== role) {
            return res.status(403).json({ message: "Anda tidak memiliki akses" });
        }
        return next();
    };
}
