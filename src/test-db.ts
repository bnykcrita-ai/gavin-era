import db from "./config/database";

async function testConnection() {
  try {
    const [rows] = await db.query("SELECT 1 AS result");

    console.log("Database MySQL berhasil terhubung!");
    console.log(rows);
  } catch (error) {
    console.error(" Koneksi database gagal:", error);
  } finally {
    await db.end();
  }
}

testConnection();