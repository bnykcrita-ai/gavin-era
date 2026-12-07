import { Router } from "express";
import db from "../config/database";

const router = Router();

router.get("/products", async (_req, res) => {
  try {
    const [products] = await db.execute(
      `SELECT p.id, p.category_id, p.name, p.description, p.image, p.price, p.stock,
              c.category_name AS category
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC, p.id DESC`
    );

    return res.json({ products });
  } catch (error) {
    console.error("Get products error:", error);
    return res.status(500).json({ message: "Gagal mengambil daftar produk" });
  }
});

router.get("/categories", async (_req, res) => {
  try {
    const [categories] = await db.execute(
      "SELECT id, category_name FROM categories ORDER BY category_name"
    );

    return res.json({ categories });
  } catch (error) {
    console.error("Get categories error:", error);
    return res.status(500).json({ message: "Gagal mengambil daftar kategori" });
  }
});

export default router;
