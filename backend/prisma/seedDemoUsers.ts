/**
 * Seed AKUN DEMO dengan hak akses berbeda per role (idempoten).
 * Jalankan: npx ts-node prisma/seedDemoUsers.ts
 *
 * Password semua akun: admin123
 *
 *  superadmin     → Super Admin     : akses penuh semua modul
 *  manager.jkt    → Branch Manager  : operasional penuh, TANPA master & settings
 *  sales.jkt      → Sales Staff     : hanya penjualan, produk (lihat), retur, laporan
 *  warehouse.bdg  → Warehouse Staff : gudang/stok, penerimaan barang, pengiriman
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ALL = ['view', 'create', 'edit', 'delete', 'approve', 'export'];
const MODULES = ['dashboard', 'products', 'inventory', 'sales', 'purchasing', 'logistics', 'returns', 'finance', 'reports', 'master', 'settings'];

// Spesifikasi hak akses per role: { modul: [aksi...] }
const ROLE_SPECS: Record<string, Record<string, string[]>> = {
  'Super Admin': Object.fromEntries(MODULES.map((m) => [m, ALL])),
  'Branch Manager': {
    dashboard: ['view'],
    sales: ALL, purchasing: ALL, inventory: ALL, logistics: ALL, returns: ALL,
    products: ['view', 'edit'],
    reports: ['view', 'export'],
    finance: ['view', 'export'],
    // tanpa master & settings
  },
  'Sales Staff': {
    dashboard: ['view'],
    sales: ['view', 'create', 'edit', 'approve', 'export'],
    products: ['view'],
    returns: ['view', 'create'],
    reports: ['view'],
  },
  'Warehouse Staff': {
    dashboard: ['view'],
    inventory: ['view', 'create', 'edit', 'approve', 'export'],
    products: ['view'],
    purchasing: ['view', 'create', 'edit'], // penerimaan barang (GR)
    logistics: ['view', 'edit'],            // proof of delivery
  },
};

const USERS = [
  { username: 'superadmin', role: 'Super Admin', fullName: 'Super Admin Demo', email: 'superadmin@demo.zen' },
  { username: 'manager.jkt', role: 'Branch Manager', fullName: 'Branch Manager Jakarta', email: 'manager.jkt@demo.zen' },
  { username: 'sales.jkt', role: 'Sales Staff', fullName: 'Sales Staff Jakarta', email: 'sales.jkt@demo.zen' },
  { username: 'warehouse.bdg', role: 'Warehouse Staff', fullName: 'Warehouse Staff Bandung', email: 'warehouse.bdg@demo.zen' },
];

async function main() {
  console.log('🌱 Seed akun demo (role berbeda fungsi)...');

  const company = await prisma.company.findFirst({ orderBy: { createdAt: 'asc' }, select: { id: true, code: true } });
  if (!company) throw new Error('Perusahaan tidak ditemukan.');

  // Peta permission "modul:aksi" → id
  const perms = await prisma.permission.findMany({ select: { id: true, module: true, action: true } });
  const permId = new Map(perms.map((p) => [`${p.module}:${p.action}`, p.id]));

  const passwordHash = await bcrypt.hash('admin123', 10);

  for (const [roleName, spec] of Object.entries(ROLE_SPECS)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: `Role demo: ${roleName}` },
    });
    // Selaraskan permission role ke spesifikasi (hapus lalu pasang ulang).
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    const wanted: string[] = [];
    for (const [mod, actions] of Object.entries(spec)) {
      for (const act of actions) {
        const id = permId.get(`${mod}:${act}`);
        if (id) wanted.push(id);
      }
    }
    await prisma.rolePermission.createMany({
      data: wanted.map((permissionId) => ({ roleId: role.id, permissionId })),
      skipDuplicates: true,
    });
    console.log(`  ✅ Role ${roleName}: ${wanted.length} izin`);
  }

  for (const u of USERS) {
    const role = await prisma.role.findUnique({ where: { name: u.role }, select: { id: true } });
    if (!role) continue;
    await prisma.user.upsert({
      where: { username: u.username },
      update: { roleId: role.id, status: 'ACTIVE', passwordHash, fullName: u.fullName },
      create: {
        companyId: company.id,
        roleId: role.id,
        username: u.username,
        email: u.email,
        passwordHash,
        fullName: u.fullName,
        status: 'ACTIVE',
        userType: 'INTERNAL',
      },
    });
    console.log(`  ✅ User ${u.username} (${u.role})`);
  }

  console.log('\n🎉 Akun demo siap. Password semua: admin123');
}

main().catch((e) => { console.error('❌', e); process.exit(1); }).finally(() => prisma.$disconnect());
