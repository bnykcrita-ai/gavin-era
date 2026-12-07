"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const router = (0, express_1.Router)();
router.get("/products", async (_req, res) => {
    try {
        const [products] = await database_1.default.execute(`SELECT p.id, p.category_id, p.name, p.description, p.image, p.price, p.stock,
              c.category_name AS category
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC, p.id DESC`);
        return res.json({ products });
    }
    catch (error) {
        console.error("Get products error:", error);
        return res.status(500).json({ message: "Gagal mengambil daftar produk" });
    }
});
router.get("/categories", async (_req, res) => {
    try {
        const [categories] = await database_1.default.execute("SELECT id, category_name FROM categories ORDER BY category_name");
        return res.json({ categories });
    }
    catch (error) {
        console.error("Get categories error:", error);
        return res.status(500).json({ message: "Gagal mengambil daftar kategori" });
    }
});
exports.default = router;
