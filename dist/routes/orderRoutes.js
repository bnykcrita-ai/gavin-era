"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
router.get("/", authMiddleware_1.requireAuth, async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ message: "Silakan login terlebih dahulu" });
    }
    try {
        const [rows] = await database_1.default.execute(`SELECT o.id AS order_id, o.total_price, o.status, o.created_at,
              pay.payment_method, pay.payment_status,
              oi.product_id, oi.quantity, oi.price,
              p.name AS product_name
       FROM orders o
       LEFT JOIN payments pay ON pay.order_id = o.id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC, o.id DESC, oi.id ASC`, [userId]);
        const orders = new Map();
        for (const row of rows) {
            let order = orders.get(row.order_id);
            if (!order) {
                order = {
                    id: row.order_id,
                    totalPrice: Number(row.total_price),
                    status: row.status,
                    createdAt: row.created_at,
                    paymentMethod: row.payment_method,
                    paymentStatus: row.payment_status,
                    items: [],
                };
                orders.set(row.order_id, order);
            }
            if (row.product_id !== null &&
                row.product_name !== null &&
                row.quantity !== null &&
                row.price !== null) {
                order.items.push({
                    productId: row.product_id,
                    name: row.product_name,
                    quantity: row.quantity,
                    price: Number(row.price),
                });
            }
        }
        return res.json({ orders: [...orders.values()] });
    }
    catch (error) {
        console.error("Get order history error:", error);
        return res.status(500).json({ message: "Gagal mengambil riwayat pesanan" });
    }
});
router.post("/", authMiddleware_1.requireAuth, async (req, res) => {
    const userId = req.user?.id;
    const inputItems = req.body?.items;
    if (!userId) {
        return res.status(401).json({ message: "Silakan login terlebih dahulu" });
    }
    if (!Array.isArray(inputItems) || inputItems.length === 0) {
        return res.status(400).json({ message: "Keranjang masih kosong" });
    }
    const quantities = new Map();
    for (const item of inputItems) {
        if (!Number.isSafeInteger(item.productId) ||
            item.productId < 1 ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity < 1) {
            return res.status(400).json({
                message: "ID produk dan jumlah harus berupa bilangan bulat positif",
            });
        }
        const productId = item.productId;
        const quantity = item.quantity;
        quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    }
    const connection = await database_1.default.getConnection();
    let transactionStarted = false;
    try {
        await connection.beginTransaction();
        transactionStarted = true;
        const productIds = [...quantities.keys()];
        const placeholders = productIds.map(() => "?").join(", ");
        const [products] = await connection.query(`SELECT id, name, price, stock
       FROM products
       WHERE id IN (${placeholders})
       FOR UPDATE`, productIds);
        if (products.length !== productIds.length) {
            await connection.rollback();
            transactionStarted = false;
            return res.status(404).json({ message: "Satu atau lebih produk tidak ditemukan" });
        }
        let totalCents = 0;
        for (const product of products) {
            const quantity = quantities.get(product.id);
            const unitPriceCents = Math.round(Number(product.price) * 100);
            if (product.stock < quantity) {
                await connection.rollback();
                transactionStarted = false;
                return res.status(409).json({
                    message: `Stok ${product.name} tidak mencukupi`,
                });
            }
            totalCents += unitPriceCents * quantity;
        }
        const [orderResult] = await connection.execute("INSERT INTO orders (user_id, total_price) VALUES (?, ?)", [userId, totalCents / 100]);
        const orderId = orderResult.insertId;
        await connection.execute(`INSERT INTO payments (order_id, payment_method, payment_status)
       VALUES (?, 'COD', 'unpaid')`, [orderId]);
        for (const product of products) {
            const quantity = quantities.get(product.id);
            await connection.execute(`INSERT INTO order_items (order_id, product_id, quantity, price)
         VALUES (?, ?, ?, ?)`, [orderId, product.id, quantity, product.price]);
            await connection.execute("UPDATE products SET stock = stock - ? WHERE id = ?", [quantity, product.id]);
        }
        await connection.commit();
        transactionStarted = false;
        return res.status(201).json({
            message: "Pesanan berhasil dibuat",
            order: {
                id: orderId,
                totalPrice: totalCents / 100,
                status: "pending",
                paymentMethod: "COD",
                paymentStatus: "unpaid",
            },
        });
    }
    catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }
        console.error("Create order error:", error);
        return res.status(500).json({ message: "Gagal membuat pesanan" });
    }
    finally {
        connection.release();
    }
});
exports.default = router;
