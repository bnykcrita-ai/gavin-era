"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = __importDefault(require("../config/database"));
const router = (0, express_1.Router)();
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body ?? {};
        if (typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string" ||
            password.length < 8) {
            return res.status(400).json({
                message: "Nama, email valid, dan password minimal 8 karakter wajib diisi",
            });
        }
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        await database_1.default.execute(`INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'user')`, [name.trim(), email.trim().toLowerCase(), hashedPassword]);
        return res.status(201).json({
            message: "Registrasi berhasil!",
        });
    }
    catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email sudah terdaftar",
            });
        }
        console.error("Register error:", error);
        return res.status(500).json({
            message: "Terjadi kesalahan server",
        });
    }
});
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body ?? {};
        if (typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password) {
            return res.status(400).json({
                message: "Email dan password wajib diisi",
            });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const [rows] = await database_1.default.execute(`SELECT id, name, email, password, role
       FROM users
       WHERE email = ?
       LIMIT 1`, [normalizedEmail]);
        const users = rows;
        if (users.length === 0) {
            return res.status(401).json({
                message: "Email atau password salah",
            });
        }
        const user = users[0];
        const passwordMatches = await bcryptjs_1.default.compare(password, user.password);
        if (!passwordMatches) {
            return res.status(401).json({
                message: "Email atau password salah",
            });
        }
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            return res.status(500).json({
                message: "Konfigurasi server belum lengkap",
            });
        }
        const role = user.role === "admin" ? "admin" : "user";
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role }, secret, { expiresIn: (process.env.JWT_EXPIRES_IN || "7d") });
        return res.json({
            message: "Login berhasil",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role,
            },
        });
    }
    catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            message: "Terjadi kesalahan server",
        });
    }
});
router.get("/me", async (req, res) => {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Token tidak ditemukan" });
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        return res.status(500).json({ message: "Konfigurasi server belum lengkap" });
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(authorization.slice(7), secret);
        const [rows] = await database_1.default.execute("SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1", [decoded.id]);
        const users = rows;
        if (users.length === 0) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }
        const user = users[0];
        return res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role === "admin" ? "admin" : "user",
            },
        });
    }
    catch {
        return res.status(401).json({ message: "Token tidak valid atau kedaluwarsa" });
    }
});
exports.default = router;
