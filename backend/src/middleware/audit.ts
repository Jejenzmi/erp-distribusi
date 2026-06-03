import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import prisma from '../config/database';

const METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

/**
 * Audit otomatis: catat setiap mutasi sukses (POST/PUT/PATCH/DELETE) ke AuditLog.
 * Non-blocking — kegagalan tulis audit tidak mengganggu respons.
 */
export const auditLogger = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!METHODS.includes(req.method)) return next();
  res.on('finish', () => {
    try {
      if (res.statusCode >= 400 || !req.user) return;
      if (req.originalUrl.includes('/auth/')) return; // jangan log login/refresh
      // modul = segmen path setelah /api
      const parts = req.originalUrl.split('?')[0].split('/').filter(Boolean);
      const ai = parts.indexOf('api');
      const module = (ai >= 0 ? parts[ai + 1] : parts[0]) || 'unknown';
      prisma.auditLog.create({
        data: {
          userId: req.user.userId,
          action: req.method,
          module: module || 'unknown',
          recordId: (req.params?.id || req.params?.invoiceId || req.params?.billId || null) as string | null,
          newValue: undefined,
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'] || null,
        },
      }).catch(() => undefined);
    } catch { /* abaikan */ }
  });
  next();
};
