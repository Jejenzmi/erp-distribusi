import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import prisma from '../config/database';
import { successResponse, errorResponse } from '../utils/helpers';
import bcrypt from 'bcryptjs';

const router = Router();
router.use(authenticate);

// GET /api/master/companies
router.get('/companies', async (req, res) => {
  try {
    const companies = await prisma.company.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    successResponse(res, companies);
  } catch {
    errorResponse(res, 'Gagal mengambil data perusahaan', 500);
  }
});

// POST /api/master/companies
router.post('/companies', async (req, res) => {
  try {
    const { name, code, type, address, city, phone, email, taxId } = req.body;
    const company = await prisma.company.create({
      data: { name, code, type: type || 'BRANCH', address, city, phone, email, taxId, isActive: true },
    });
    successResponse(res, company, 'Perusahaan berhasil ditambahkan', 201);
  } catch (e: any) {
    if (e.code === 'P2002') errorResponse(res, 'Kode perusahaan sudah digunakan', 400);
    else errorResponse(res, 'Gagal membuat perusahaan', 500);
  }
});

// GET /api/master/warehouses
router.get('/warehouses', async (req, res) => {
  try {
    const { companyId } = req.query;
    const warehouses = await prisma.warehouse.findMany({
      where: { isActive: true, ...(companyId && { companyId: String(companyId) }) },
      include: { company: { select: { name: true, code: true } }, WarehouseZone: true },
      orderBy: { name: 'asc' },
    });
    successResponse(res, warehouses);
  } catch {
    errorResponse(res, 'Gagal mengambil data gudang', 500);
  }
});

// POST /api/master/warehouses
router.post('/warehouses', async (req, res) => {
  try {
    const { name, code, companyId, address, city } = req.body;
    const warehouse = await prisma.warehouse.create({
      data: { name, code, companyId, address, city, isActive: true },
    });
    successResponse(res, warehouse, 'Gudang berhasil ditambahkan', 201);
  } catch (e: any) {
    if (e.code === 'P2002') errorResponse(res, 'Kode gudang sudah digunakan', 400);
    else errorResponse(res, 'Gagal membuat gudang', 500);
  }
});

// GET /api/master/uom
router.get('/uom', async (_req, res) => {
  try {
    const uoms = await prisma.unitOfMeasure.findMany({ orderBy: { name: 'asc' } });
    successResponse(res, uoms);
  } catch {
    errorResponse(res, 'Gagal mengambil data UoM', 500);
  }
});

// GET /api/master/roles
router.get('/roles', async (_req, res) => {
  try {
    const roles = await prisma.role.findMany({
      include: {
        _count: { select: { users: true, permissions: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    successResponse(res, roles);
  } catch {
    errorResponse(res, 'Gagal mengambil data role', 500);
  }
});

// POST /api/master/roles
router.post('/roles', async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return errorResponse(res, 'Nama role wajib diisi', 400);
    const role = await prisma.role.create({ data: { name, description } });
    successResponse(res, role, 'Role berhasil dibuat', 201);
  } catch (e: any) {
    if (e.code === 'P2002') errorResponse(res, 'Nama role sudah digunakan', 400);
    else errorResponse(res, 'Gagal membuat role', 500);
  }
});

// PUT /api/master/roles/:id
router.put('/roles/:id', async (req, res) => {
  try {
    const { name, description } = req.body;
    const role = await prisma.role.update({
      where: { id: req.params.id },
      data: { ...(name && { name }), ...(description !== undefined && { description }) },
    });
    successResponse(res, role, 'Role berhasil diperbarui');
  } catch {
    errorResponse(res, 'Gagal memperbarui role', 500);
  }
});

// DELETE /api/master/roles/:id
router.delete('/roles/:id', async (req, res) => {
  try {
    const role = await prisma.role.findUnique({ where: { id: req.params.id }, include: { _count: { select: { users: true } } } });
    if (!role) return errorResponse(res, 'Role tidak ditemukan', 404);
    if (role.isSystem) return errorResponse(res, 'Role sistem tidak dapat dihapus', 400);
    if (role._count.users > 0) return errorResponse(res, `Role masih digunakan oleh ${role._count.users} pengguna`, 400);
    await prisma.rolePermission.deleteMany({ where: { roleId: req.params.id } });
    await prisma.role.delete({ where: { id: req.params.id } });
    successResponse(res, null, 'Role berhasil dihapus');
  } catch {
    errorResponse(res, 'Gagal menghapus role', 500);
  }
});

// GET /api/master/roles/:id/permissions
router.get('/roles/:id/permissions', async (req, res) => {
  try {
    const [allPerms, rolePerms] = await Promise.all([
      prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { action: 'asc' }] }),
      prisma.rolePermission.findMany({
        where: { roleId: req.params.id },
        include: { permission: true },
      }),
    ]);
    const granted = new Set(rolePerms.map(rp => rp.permissionId));
    const matrix = allPerms.map(p => ({ ...p, granted: granted.has(p.id) }));
    successResponse(res, matrix);
  } catch {
    errorResponse(res, 'Gagal mengambil permissions', 500);
  }
});

// PUT /api/master/roles/:id/permissions  — bulk set
router.put('/roles/:id/permissions', async (req, res) => {
  try {
    const { permissionIds } = req.body; // array of permissionId strings
    await prisma.rolePermission.deleteMany({ where: { roleId: req.params.id } });
    if (permissionIds && permissionIds.length > 0) {
      await prisma.rolePermission.createMany({
        data: permissionIds.map((pid: string) => ({ roleId: req.params.id, permissionId: pid })),
        skipDuplicates: true,
      });
    }
    successResponse(res, null, 'Permissions berhasil disimpan');
  } catch {
    errorResponse(res, 'Gagal menyimpan permissions', 500);
  }
});

// GET /api/master/permissions
router.get('/permissions', async (_req, res) => {
  try {
    const perms = await prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { action: 'asc' }] });
    successResponse(res, perms);
  } catch {
    errorResponse(res, 'Gagal mengambil permissions', 500);
  }
});

// GET /api/master/users
router.get('/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, username: true, fullName: true, email: true,
        status: true, userType: true,
        role: { select: { name: true } },
        company: { select: { name: true, code: true } },
      },
      orderBy: { fullName: 'asc' },
    });
    successResponse(res, users);
  } catch {
    errorResponse(res, 'Gagal mengambil data pengguna', 500);
  }
});

// POST /api/master/users
router.post('/users', async (req, res) => {
  try {
    const { username, fullName, email, password, userType, roleId, companyId } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        username, fullName, email,
        passwordHash: hash,
        userType: userType || 'STAFF',
        status: 'ACTIVE',
        roleId: roleId || undefined,
        companyId: companyId || undefined,
      },
      select: { id: true, username: true, fullName: true, email: true, status: true, userType: true },
    });
    successResponse(res, user, 'Pengguna berhasil dibuat', 201);
  } catch (e: any) {
    if (e.code === 'P2002') errorResponse(res, 'Username atau email sudah digunakan', 400);
    else errorResponse(res, 'Gagal membuat pengguna', 500);
  }
});

// PUT /api/master/users/:id — update user (role, status, info)
router.put('/users/:id', async (req, res) => {
  try {
    const { fullName, email, phone, roleId, status, userType } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        ...(fullName && { fullName }),
        ...(email && { email }),
        ...(phone !== undefined && { phone }),
        ...(roleId && { roleId }),
        ...(status && { status }),
        ...(userType && { userType }),
      },
      select: { id: true, username: true, fullName: true, email: true, status: true, userType: true, roleId: true },
    });
    successResponse(res, user, 'Pengguna berhasil diperbarui');
  } catch (e: any) {
    if (e.code === 'P2002') errorResponse(res, 'Email sudah digunakan', 400);
    else errorResponse(res, 'Gagal memperbarui pengguna', 500);
  }
});

// DELETE /api/master/users/:id
router.delete('/users/:id', async (req, res) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { status: 'INACTIVE' } });
    successResponse(res, null, 'Pengguna dinonaktifkan');
  } catch {
    errorResponse(res, 'Gagal menonaktifkan pengguna', 500);
  }
});

// PATCH /api/master/users/:id/reset-password
router.patch('/users/:id/reset-password', async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return errorResponse(res, 'Password minimal 6 karakter', 400);
    }
    const hash = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { id: req.params.id }, data: { passwordHash: hash } });
    successResponse(res, null, 'Password berhasil direset');
  } catch {
    errorResponse(res, 'Gagal mereset password', 500);
  }
});

// GET /api/master/notifications
router.get('/notifications', async (req: any, res) => {
  try {
    const notifs = await prisma.notification.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    successResponse(res, notifs);
  } catch {
    errorResponse(res, 'Gagal mengambil notifikasi', 500);
  }
});

// PATCH /api/master/notifications/:id/read
router.patch('/notifications/:id/read', async (req, res) => {
  try {
    await prisma.notification.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    successResponse(res, null, 'Notifikasi ditandai dibaca');
  } catch {
    errorResponse(res, 'Gagal memperbarui notifikasi', 500);
  }
});

export default router;
