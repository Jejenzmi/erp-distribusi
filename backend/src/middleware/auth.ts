import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { errorResponse } from '../utils/helpers';
import prisma from '../config/database';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    companyId: string;
    roleId: string;
    userType: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      errorResponse(res, 'Token tidak ditemukan', 401);
      return;
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);

    // Verifikasi user masih aktif
    const user = await prisma.user.findFirst({
      where: { id: payload.userId, status: 'ACTIVE' },
    });

    if (!user) {
      errorResponse(res, 'Sesi tidak valid atau akun dinonaktifkan', 401);
      return;
    }

    req.user = payload;
    next();
  } catch {
    errorResponse(res, 'Token tidak valid atau kadaluarsa', 401);
  }
};

// Middleware RBAC - cek izin per modul + aksi
export const authorize = (module: string, action: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        errorResponse(res, 'Unauthorized', 401);
        return;
      }

      const permission = await prisma.rolePermission.findFirst({
        where: {
          roleId: req.user.roleId,
          permission: { module, action },
        },
      });

      if (!permission) {
        errorResponse(res, `Tidak memiliki izin untuk ${action} di modul ${module}`, 403);
        return;
      }

      next();
    } catch {
      errorResponse(res, 'Error saat memeriksa izin', 500);
    }
  };
};
