import { Router } from "express";
import type { RowDataPacket } from "mysql2";
import db from "../config/database";
import { AuthRequest, requireAuth } from "../middlewares/authMiddleware";

interface ProductRow extends RowDataPacket {
  id: number;
  name: string;
  price: string;
  stock: number;
}

interface OrderItemInput {
  productId: number;
  quantity: number;
}

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "Silakan login terlebih dahulu" });
  }

  try {
    const [rows] = await db.execute(
      `SELECT o.id AS order_id, o.total_price, o.status, o.created_at,
              pay.payment_method, pay.payment_status,
              oi.product_id, oi.quantity, oi.price,
              p.name AS product_name
       FROM orders o
       LEFT JOIN payments pay ON pay.order_id = o.id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC, o.id DESC, oi.id ASC`,
      [userId]
    );

    const orders = new Map<number, {
      id: number;
      totalPrice: number;
      status: string;
      createdAt: Date | string;
      paymentMethod: string | null;
      paymentStatus: string | null;
      items: Array<{
        productId: number;
        name: string;
        quantity: number;
        price: number;
      }>;
    }>();

    for (const row of rows as Array<{
      order_id: number;
      total_price: string;
      status: string;
      created_at: Date | string;
      payment_method: string | null;
      payment_status: string | null;
      product_id: number | null;
      product_name: string | null;
      quantity: number | null;
      price: string | null;
    }>) {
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

      if (
        row.product_id !== null &&
        row.product_name !== null &&
        row.quantity !== null &&
        row.price !== null
      ) {
        order.items.push({
          productId: row.product_id,
          name: row.product_name,
          quantity: row.quantity,
          price: Number(row.price),
        });
      }
    }

    return res.json({ orders: [...orders.values()] });
  } catch (error) {
    console.error("Get order history error:", error);
    return res.status(500).json({ message: "Gagal mengambil riwayat pesanan" });
  }
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  const inputItems = req.body?.items;

  if (!userId) {
    return res.status(401).json({ message: "Silakan login terlebih dahulu" });
  }

  if (!Array.isArray(inputItems) || inputItems.length === 0) {
    return res.status(400).json({ message: "Keranjang masih kosong" });
  }

  const quantities = new Map<number, number>();
  for (const item of inputItems as Partial<OrderItemInput>[]) {
    if (
      !Number.isSafeInteger(item.productId) ||
      (item.productId as number) < 1 ||
      !Number.isSafeInteger(item.quantity) ||
      (item.quantity as number) < 1
    ) {
      return res.status(400).json({
        message: "ID produk dan jumlah harus berupa bilangan bulat positif",
      });
    }

    const productId = item.productId as number;
    const quantity = item.quantity as number;
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }

  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const productIds = [...quantities.keys()];
    const placeholders = productIds.map(() => "?").join(", ");
    const [products] = await connection.query<ProductRow[]>(
      `SELECT id, name, price, stock
       FROM products
       WHERE id IN (${placeholders})
       FOR UPDATE`,
      productIds
    );

    if (products.length !== productIds.length) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({ message: "Satu atau lebih produk tidak ditemukan" });
    }

    let totalCents = 0;
    for (const product of products) {
      const quantity = quantities.get(product.id)!;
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

    const [orderResult] = await connection.execute(
      "INSERT INTO orders (user_id, total_price) VALUES (?, ?)",
      [userId, totalCents / 100]
    );
    const orderId = (orderResult as { insertId: number }).insertId;
    await connection.execute(
      `INSERT INTO payments (order_id, payment_method, payment_status)
       VALUES (?, 'COD', 'unpaid')`,
      [orderId]
    );

    for (const product of products) {
      const quantity = quantities.get(product.id)!;
      await connection.execute(
        `INSERT INTO order_items (order_id, product_id, quantity, price)
         VALUES (?, ?, ?, ?)`,
        [orderId, product.id, quantity, product.price]
      );
      await connection.execute(
        "UPDATE products SET stock = stock - ? WHERE id = ?",
        [quantity, product.id]
      );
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
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    console.error("Create order error:", error);
    return res.status(500).json({ message: "Gagal membuat pesanan" });
  } finally {
    connection.release();
  }
});

export default router;
