import { Response } from 'express';

// ===========================================
// RESPONSE HELPERS
// ===========================================
export const successResponse = (
  res: Response,
  data: unknown,
  message = 'Success',
  statusCode = 200,
  meta?: object
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...(meta && { meta }),
  });
};

export const errorResponse = (
  res: Response,
  message: string,
  statusCode = 400,
  errors?: unknown
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};

// ===========================================
// PAGINATION HELPER
// ===========================================
export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export const getPaginationParams = (query: {
  page?: string;
  limit?: string;
}): PaginationParams => {
  const page = Math.max(1, parseInt(query.page || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20')));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const buildPaginationMeta = (
  total: number,
  page: number,
  limit: number
) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNext: page * limit < total,
  hasPrev: page > 1,
});

// ===========================================
// CODE GENERATOR
// ===========================================
export const generateCode = (prefix: string, date?: Date): string => {
  const d = date || new Date();
  const year = d.getFullYear().toString().slice(-2);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `${prefix}${year}${month}${day}${random}`;
};

// ===========================================
// DATE HELPERS
// ===========================================
export const getDaysToExpiry = (expiryDate: Date): number => {
  const now = new Date();
  const diff = expiryDate.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

export const getAlertLevel = (daysToExpiry: number): string => {
  if (daysToExpiry <= 30) return 'CRITICAL';
  if (daysToExpiry <= 90) return 'WARNING';
  return 'INFO';
};

// ===========================================
// AGING BUCKET
// ===========================================
export const getAgingBucket = (daysOverdue: number): string => {
  if (daysOverdue <= 0) return 'CURRENT';
  if (daysOverdue <= 30) return '1-30';
  if (daysOverdue <= 60) return '31-60';
  if (daysOverdue <= 90) return '61-90';
  return '91+';
};
