import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { successResponse, errorResponse } from '../utils/helpers';
import { AuthRequest } from '../middleware/auth';
import logger from '../utils/logger';

// POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      errorResponse(res, 'Username dan password wajib diisi', 400);
      return;
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email: username }],
        status: 'ACTIVE',
      },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
        company: { select: { id: true, name: true, code: true, type: true } },
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      errorResponse(res, 'Username atau password salah', 401);
      return;
    }

    const payload = {
      userId: user.id,
      companyId: user.companyId,
      roleId: user.roleId,
      userType: user.userType,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Log audit
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        module: 'auth',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      },
    });

    successResponse(res, {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        userType: user.userType,
        company: user.company,
        role: {
          id: user.role.id,
          name: user.role.name,
          permissions: user.role.permissions.map((rp) => ({
            module: rp.permission.module,
            action: rp.permission.action,
          })),
        },
      },
    }, 'Login berhasil');
  } catch (error) {
    logger.error('Login error:', error);
    errorResponse(res, 'Terjadi kesalahan server', 500);
  }
};

// POST /api/auth/refresh
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) {
      errorResponse(res, 'Refresh token tidak ditemukan', 400);
      return;
    }

    const payload = verifyRefreshToken(token);
    const user = await prisma.user.findFirst({
      where: { id: payload.userId, status: 'ACTIVE' },
    });

    if (!user) {
      errorResponse(res, 'User tidak valid', 401);
      return;
    }

    const newPayload = {
      userId: user.id,
      companyId: user.companyId,
      roleId: user.roleId,
      userType: user.userType,
    };

    successResponse(res, {
      accessToken: generateAccessToken(newPayload),
      refreshToken: generateRefreshToken(newPayload),
    }, 'Token diperbarui');
  } catch {
    errorResponse(res, 'Refresh token tidak valid', 401);
  }
};

// GET /api/auth/me
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        company: true,
      },
    });

    if (!user) {
      errorResponse(res, 'User tidak ditemukan', 404);
      return;
    }

    successResponse(res, {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      userType: user.userType,
      company: user.company,
      role: {
        id: user.role.id,
        name: user.role.name,
        permissions: user.role.permissions.map((rp) => ({
          module: rp.permission.module,
          action: rp.permission.action,
        })),
      },
    });
  } catch (error) {
    logger.error('GetMe error:', error);
    errorResponse(res, 'Terjadi kesalahan server', 500);
  }
};

// POST /api/auth/logout
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'LOGOUT',
        module: 'auth',
        ipAddress: req.ip,
      },
    });
    successResponse(res, null, 'Logout berhasil');
  } catch {
    successResponse(res, null, 'Logout berhasil');
  }
};
