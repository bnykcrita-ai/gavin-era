"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = __importDefault(require("./config/database"));
async function testConnection() {
    try {
        const [rows] = await database_1.default.query("SELECT 1 AS result");
        console.log("Database MySQL berhasil terhubung!");
        console.log(rows);
    }
    catch (error) {
        console.error(" Koneksi database gagal:", error);
    }
    finally {
        await database_1.default.end();
    }
}
testConnection();
