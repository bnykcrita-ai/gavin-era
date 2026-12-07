import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export type UserRole = "admin" | "user";

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: UserRole;
  };
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authorization = req.headers.authorization;
  const secret = process.env.JWT_SECRET;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token tidak ditemukan" });
  }

  if (!secret) {
    return res.status(500).json({ message: "Konfigurasi server belum lengkap" });
  }

  try {
    const payload = jwt.verify(authorization.slice(7), secret);
    if (
      typeof payload !== "object" ||
      typeof payload.id !== "number" ||
      typeof payload.email !== "string"
    ) {
      return res.status(401).json({ message: "Token tidak valid atau kedaluwarsa" });
    }

    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role === "admin" ? "admin" : "user",
    };
    return next();
  } catch {
    return res.status(401).json({ message: "Token tidak valid atau kedaluwarsa" });
  }
}

export function requireRole(role: UserRole) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ message: "Anda tidak memiliki akses" });
    }
    return next();
  };
}
