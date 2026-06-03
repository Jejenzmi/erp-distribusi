/**
 * Seed: COA, Roles, Users, Jurnal Pembuka
 * Run: node seed-setup.js
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const COMPANY_ID = 'cmpnla21y0001kun9jltn1oxb';

// ─────────────────────────────────────────────────────────
// CHART OF ACCOUNTS
// ─────────────────────────────────────────────────────────
const COA_LIST = [
  // ── ASET LANCAR ──────────────────────────────────────
  { code: '1000', name: 'ASET',                          type: 'ASSET',     normal: 'DEBIT',  parent: null },
  { code: '1100', name: 'Kas dan Setara Kas',            type: 'ASSET',     normal: 'DEBIT',  parent: '1000' },
  { code: '1101', name: 'Kas',                           type: 'ASSET',     normal: 'DEBIT',  parent: '1100' },
  { code: '1102', name: 'Bank BCA',                      type: 'ASSET',     normal: 'DEBIT',  parent: '1100' },
  { code: '1103', name: 'Bank BRI',                      type: 'ASSET',     normal: 'DEBIT',  parent: '1100' },
  { code: '1104', name: 'Bank Mandiri',                  type: 'ASSET',     normal: 'DEBIT',  parent: '1100' },
  { code: '1200', name: 'Piutang Usaha',                 type: 'ASSET',     normal: 'DEBIT',  parent: '1000' },
  { code: '1201', name: 'Piutang Usaha - Pelanggan',    type: 'ASSET',     normal: 'DEBIT',  parent: '1200' },
  { code: '1202', name: 'Piutang Lain-lain',             type: 'ASSET',     normal: 'DEBIT',  parent: '1200' },
  { code: '1203', name: 'Cadangan Kerugian Piutang',     type: 'ASSET',     normal: 'CREDIT', parent: '1200' },
  { code: '1300', name: 'Persediaan',                    type: 'ASSET',     normal: 'DEBIT',  parent: '1000' },
  { code: '1301', name: 'Persediaan Barang Dagangan',    type: 'ASSET',     normal: 'DEBIT',  parent: '1300' },
  { code: '1400', name: 'Aset Lancar Lainnya',           type: 'ASSET',     normal: 'DEBIT',  parent: '1000' },
  { code: '1401', name: 'Uang Muka Pembelian',           type: 'ASSET',     normal: 'DEBIT',  parent: '1400' },
  { code: '1402', name: 'PPN Masukan',                   type: 'ASSET',     normal: 'DEBIT',  parent: '1400' },
  { code: '1403', name: 'Biaya Dibayar Dimuka',          type: 'ASSET',     normal: 'DEBIT',  parent: '1400' },
  { code: '1404', name: 'Pajak Dibayar Dimuka',          type: 'ASSET',     normal: 'DEBIT',  parent: '1400' },
  // ── ASET TIDAK LANCAR ────────────────────────────────
  { code: '1500', name: 'Aset Tetap',                    type: 'ASSET',     normal: 'DEBIT',  parent: '1000' },
  { code: '1501', name: 'Tanah',                         type: 'ASSET',     normal: 'DEBIT',  parent: '1500' },
  { code: '1502', name: 'Bangunan',                      type: 'ASSET',     normal: 'DEBIT',  parent: '1500' },
  { code: '1503', name: 'Kendaraan',                     type: 'ASSET',     normal: 'DEBIT',  parent: '1500' },
  { code: '1504', name: 'Peralatan & Inventaris',        type: 'ASSET',     normal: 'DEBIT',  parent: '1500' },
  { code: '1505', name: 'Komputer & Perangkat IT',       type: 'ASSET',     normal: 'DEBIT',  parent: '1500' },
  { code: '1511', name: 'Akm. Penyusutan Bangunan',      type: 'ASSET',     normal: 'CREDIT', parent: '1500' },
  { code: '1512', name: 'Akm. Penyusutan Kendaraan',     type: 'ASSET',     normal: 'CREDIT', parent: '1500' },
  { code: '1513', name: 'Akm. Penyusutan Peralatan',     type: 'ASSET',     normal: 'CREDIT', parent: '1500' },
  { code: '1514', name: 'Akm. Penyusutan Komputer',      type: 'ASSET',     normal: 'CREDIT', parent: '1500' },

  // ── LIABILITAS ───────────────────────────────────────
  { code: '2000', name: 'LIABILITAS',                    type: 'LIABILITY', normal: 'CREDIT', parent: null },
  { code: '2100', name: 'Utang Jangka Pendek',           type: 'LIABILITY', normal: 'CREDIT', parent: '2000' },
  { code: '2101', name: 'Utang Usaha - Pemasok',         type: 'LIABILITY', normal: 'CREDIT', parent: '2100' },
  { code: '2102', name: 'Utang Gaji & Karyawan',         type: 'LIABILITY', normal: 'CREDIT', parent: '2100' },
  { code: '2103', name: 'PPN Keluaran',                  type: 'LIABILITY', normal: 'CREDIT', parent: '2100' },
  { code: '2104', name: 'PPh 21 Terutang',               type: 'LIABILITY', normal: 'CREDIT', parent: '2100' },
  { code: '2105', name: 'PPh 25 Terutang',               type: 'LIABILITY', normal: 'CREDIT', parent: '2100' },
  { code: '2106', name: 'Uang Muka Penjualan',           type: 'LIABILITY', normal: 'CREDIT', parent: '2100' },
  { code: '2107', name: 'Biaya Masih Harus Dibayar',     type: 'LIABILITY', normal: 'CREDIT', parent: '2100' },
  { code: '2200', name: 'Utang Jangka Panjang',          type: 'LIABILITY', normal: 'CREDIT', parent: '2000' },
  { code: '2201', name: 'Utang Bank Jangka Panjang',     type: 'LIABILITY', normal: 'CREDIT', parent: '2200' },
  { code: '2202', name: 'Utang Sewa Guna Usaha',         type: 'LIABILITY', normal: 'CREDIT', parent: '2200' },

  // ── EKUITAS ──────────────────────────────────────────
  { code: '3000', name: 'EKUITAS',                       type: 'EQUITY',    normal: 'CREDIT', parent: null },
  { code: '3101', name: 'Modal Disetor',                 type: 'EQUITY',    normal: 'CREDIT', parent: '3000' },
  { code: '3102', name: 'Laba Ditahan',                  type: 'EQUITY',    normal: 'CREDIT', parent: '3000' },
  { code: '3103', name: 'Laba/Rugi Tahun Berjalan',      type: 'EQUITY',    normal: 'CREDIT', parent: '3000' },

  // ── PENDAPATAN ───────────────────────────────────────
  { code: '4000', name: 'PENDAPATAN',                    type: 'REVENUE',   normal: 'CREDIT', parent: null },
  { code: '4101', name: 'Penjualan Barang',              type: 'REVENUE',   normal: 'CREDIT', parent: '4000' },
  { code: '4102', name: 'Retur Penjualan',               type: 'REVENUE',   normal: 'DEBIT',  parent: '4000' },
  { code: '4103', name: 'Potongan Penjualan',            type: 'REVENUE',   normal: 'DEBIT',  parent: '4000' },
  { code: '4201', name: 'Pendapatan Bunga',              type: 'REVENUE',   normal: 'CREDIT', parent: '4000' },
  { code: '4202', name: 'Pendapatan Lain-lain',          type: 'REVENUE',   normal: 'CREDIT', parent: '4000' },

  // ── HARGA POKOK PENJUALAN ────────────────────────────
  { code: '5000', name: 'HARGA POKOK PENJUALAN',         type: 'EXPENSE',   normal: 'DEBIT',  parent: null },
  { code: '5101', name: 'HPP Barang Dagangan',           type: 'EXPENSE',   normal: 'DEBIT',  parent: '5000' },
  { code: '5102', name: 'Ongkos Angkut Pembelian',       type: 'EXPENSE',   normal: 'DEBIT',  parent: '5000' },
  { code: '5103', name: 'Retur Pembelian',               type: 'EXPENSE',   normal: 'CREDIT', parent: '5000' },
  { code: '5104', name: 'Potongan Pembelian',            type: 'EXPENSE',   normal: 'CREDIT', parent: '5000' },

  // ── BEBAN PENJUALAN ──────────────────────────────────
  { code: '6000', name: 'BEBAN OPERASIONAL',             type: 'EXPENSE',   normal: 'DEBIT',  parent: null },
  { code: '6100', name: 'Beban Penjualan',               type: 'EXPENSE',   normal: 'DEBIT',  parent: '6000' },
  { code: '6101', name: 'Beban Gaji Penjualan',          type: 'EXPENSE',   normal: 'DEBIT',  parent: '6100' },
  { code: '6102', name: 'Beban Komisi Sales',            type: 'EXPENSE',   normal: 'DEBIT',  parent: '6100' },
  { code: '6103', name: 'Beban Iklan & Promosi',         type: 'EXPENSE',   normal: 'DEBIT',  parent: '6100' },
  { code: '6104', name: 'Beban Pengiriman & Ekspedisi',  type: 'EXPENSE',   normal: 'DEBIT',  parent: '6100' },
  { code: '6105', name: 'Beban Perjalanan Dinas Sales',  type: 'EXPENSE',   normal: 'DEBIT',  parent: '6100' },

  // ── BEBAN ADMINISTRASI ───────────────────────────────
  { code: '6200', name: 'Beban Administrasi & Umum',     type: 'EXPENSE',   normal: 'DEBIT',  parent: '6000' },
  { code: '6201', name: 'Beban Gaji Administrasi',       type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6202', name: 'Beban Sewa Gedung',             type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6203', name: 'Beban Listrik, Air & Telp',     type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6204', name: 'Beban ATK & Perlengkapan',      type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6205', name: 'Beban Penyusutan Aset Tetap',   type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6206', name: 'Beban Pemeliharaan & Perbaikan',type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6207', name: 'Beban Asuransi',                type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6208', name: 'Beban Pajak & Perizinan',       type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },
  { code: '6209', name: 'Beban Representasi',            type: 'EXPENSE',   normal: 'DEBIT',  parent: '6200' },

  // ── BEBAN KEUANGAN ───────────────────────────────────
  { code: '6300', name: 'Beban Keuangan',                type: 'EXPENSE',   normal: 'DEBIT',  parent: '6000' },
  { code: '6301', name: 'Beban Bunga Pinjaman',          type: 'EXPENSE',   normal: 'DEBIT',  parent: '6300' },
  { code: '6302', name: 'Beban Administrasi Bank',       type: 'EXPENSE',   normal: 'DEBIT',  parent: '6300' },
  { code: '6303', name: 'Beban Kerugian Piutang',        type: 'EXPENSE',   normal: 'DEBIT',  parent: '6300' },
];

// ─────────────────────────────────────────────────────────
// ROLES
// ─────────────────────────────────────────────────────────
const ROLES_CONFIG = [
  {
    name: 'General Manager',
    description: 'Akses penuh ke semua modul — approve transaksi besar',
    modules: '*',
  },
  {
    name: 'Finance',
    description: 'Kelola keuangan, COA, jurnal, faktur, laporan keuangan',
    modules: ['finance', 'reports', 'master'],
  },
  {
    name: 'Sales',
    description: 'Kelola penjualan, pelanggan, faktur',
    modules: ['sales', 'products', 'reports'],
  },
  {
    name: 'Purchasing',
    description: 'Kelola pembelian, vendor, purchase order, goods receipt',
    modules: ['purchasing', 'products', 'inventory'],
  },
  {
    name: 'Warehouse',
    description: 'Kelola stok, transfer, cycle count, penyesuaian',
    modules: ['inventory', 'products'],
  },
  {
    name: 'Logistics',
    description: 'Kelola pengiriman, armada, driver',
    modules: ['logistics', 'sales'],
  },
  {
    name: 'Viewer',
    description: 'Hanya bisa melihat data, tidak bisa mengubah',
    modules: [],  // read-only
  },
];

// ─────────────────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────────────────
const USERS_CONFIG = [
  {
    username: 'gm001',
    fullName: 'Budi Santoso',
    email: 'budi.santoso@distriversa.co.id',
    password: 'Manager@123',
    roleName: 'General Manager',
  },
  {
    username: 'fin001',
    fullName: 'Sari Dewi',
    email: 'sari.dewi@distriversa.co.id',
    password: 'Finance@123',
    roleName: 'Finance',
  },
  {
    username: 'sal001',
    fullName: 'Andi Firmansyah',
    email: 'andi.firmansyah@distriversa.co.id',
    password: 'Sales@123',
    roleName: 'Sales',
  },
  {
    username: 'pur001',
    fullName: 'Hendra Wijaya',
    email: 'hendra.wijaya@distriversa.co.id',
    password: 'Purchasing@123',
    roleName: 'Purchasing',
  },
  {
    username: 'whs001',
    fullName: 'Dodi Prasetyo',
    email: 'dodi.prasetyo@distriversa.co.id',
    password: 'Warehouse@123',
    roleName: 'Warehouse',
  },
  {
    username: 'log001',
    fullName: 'Rizki Ananda',
    email: 'rizki.ananda@distriversa.co.id',
    password: 'Logistik@123',
    roleName: 'Logistics',
  },
];

// ─────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────
async function main() {
  console.log('\n═══════════════════════════════════════════════════');
  console.log(' ERP Distriversa — Setup Awal');
  console.log('═══════════════════════════════════════════════════\n');

  // ──────────────────────────────────────────────────────
  // 1. CHART OF ACCOUNTS
  // ──────────────────────────────────────────────────────
  console.log('📊 [1/4] Membuat Chart of Accounts...');

  // Cek apakah sudah ada
  const existingCOA = await prisma.chartOfAccount.count({ where: { companyId: COMPANY_ID } });
  if (existingCOA > 0) {
    console.log(`   ⚠️  COA sudah ada (${existingCOA} akun). Lewati.`);
  } else {
    // Map code → id untuk referensi parent
    const codeToId = {};

    for (const acc of COA_LIST) {
      const parentId = acc.parent ? codeToId[acc.parent] || null : null;
      const created = await prisma.chartOfAccount.create({
        data: {
          companyId: COMPANY_ID,
          code:      acc.code,
          name:      acc.name,
          accountType: acc.type,
          normalBalance: acc.normal,
          parentId,
          isSystem: true,
          isActive: true,
        },
      });
      codeToId[acc.code] = created.id;
    }
    console.log(`   ✅ ${COA_LIST.length} akun berhasil dibuat.`);
  }

  // ──────────────────────────────────────────────────────
  // 2. ROLES & PERMISSIONS
  // ──────────────────────────────────────────────────────
  console.log('\n🔐 [2/4] Membuat Role & Hak Akses...');

  const allPermissions = await prisma.permission.findMany();
  console.log(`   ℹ️  Total permissions tersedia: ${allPermissions.length}`);

  const roleMap = {};

  for (const roleCfg of ROLES_CONFIG) {
    const existing = await prisma.role.findFirst({ where: { name: roleCfg.name } });
    if (existing) {
      console.log(`   ⚠️  Role '${roleCfg.name}' sudah ada. Perbarui permissions.`);
      roleMap[roleCfg.name] = existing;
    } else {
      const role = await prisma.role.create({
        data: { name: roleCfg.name, description: roleCfg.description },
      });
      roleMap[roleCfg.name] = role;
      console.log(`   + Role '${roleCfg.name}' dibuat.`);
    }

    const role = roleMap[roleCfg.name];

    // Assign permissions
    let targetPerms = [];
    if (roleCfg.modules === '*') {
      // Full access
      targetPerms = allPermissions;
    } else if (Array.isArray(roleCfg.modules) && roleCfg.modules.length > 0) {
      // Module-based access
      targetPerms = allPermissions.filter(p => roleCfg.modules.includes(p.module));
    } else {
      // Viewer: only 'view' actions (read-only across all modules)
      targetPerms = allPermissions.filter(p => p.action === 'view');
    }

    // Replace all permissions for this role
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    if (targetPerms.length > 0) {
      await prisma.rolePermission.createMany({
        data: targetPerms.map(p => ({ roleId: role.id, permissionId: p.id })),
        skipDuplicates: true,
      });
    }
    console.log(`   → ${roleCfg.name}: ${targetPerms.length} permissions`);
  }

  // Full access untuk Administrator (role sistem)
  const adminRole = await prisma.role.findFirst({ where: { name: 'Administrator' } });
  if (adminRole) {
    await prisma.rolePermission.deleteMany({ where: { roleId: adminRole.id } });
    await prisma.rolePermission.createMany({
      data: allPermissions.map(p => ({ roleId: adminRole.id, permissionId: p.id })),
      skipDuplicates: true,
    });
    console.log(`   → Administrator: semua ${allPermissions.length} permissions`);
  }

  console.log(`   ✅ ${ROLES_CONFIG.length + 1} role berhasil dikonfigurasi.`);

  // ──────────────────────────────────────────────────────
  // 3. USERS
  // ──────────────────────────────────────────────────────
  console.log('\n👤 [3/4] Membuat Akun Pengguna...');

  let createdUsers = 0;
  for (const u of USERS_CONFIG) {
    const existing = await prisma.user.findFirst({ where: { username: u.username } });
    if (existing) {
      console.log(`   ⚠️  User '${u.username}' sudah ada. Lewati.`);
      continue;
    }

    const role = roleMap[u.roleName];
    if (!role) {
      console.log(`   ❌ Role '${u.roleName}' tidak ditemukan untuk user '${u.username}'.`);
      continue;
    }

    const passwordHash = await bcrypt.hash(u.password, 10);
    await prisma.user.create({
      data: {
        companyId: COMPANY_ID,
        roleId: role.id,
        username: u.username,
        email: u.email,
        passwordHash,
        fullName: u.fullName,
        status: 'ACTIVE',
        userType: 'INTERNAL',
      },
    });
    console.log(`   + ${u.fullName} (${u.username}) — ${u.roleName}`);
    createdUsers++;
  }
  console.log(`   ✅ ${createdUsers} pengguna baru dibuat.`);

  // ──────────────────────────────────────────────────────
  // 4. JURNAL PEMBUKA
  // ──────────────────────────────────────────────────────
  console.log('\n📖 [4/4] Membuat Jurnal Pembuka (Saldo Awal)...');

  const existingJournal = await prisma.journalEntry.findFirst({
    where: { companyId: COMPANY_ID, type: 'OPENING' },
  });

  if (existingJournal) {
    console.log('   ⚠️  Jurnal pembuka sudah ada. Lewati.');
  } else {
    // Ambil ID akun
    const getCoaId = async (code) => {
      const acc = await prisma.chartOfAccount.findFirst({
        where: { companyId: COMPANY_ID, code },
      });
      if (!acc) throw new Error(`Akun ${code} tidak ditemukan`);
      return acc.id;
    };

    // Saldo awal PT Distriversa Buanamas per 1 Januari 2026
    // ─────────────────────────────────────────────────────
    // DEBIT (ASET)
    //   Kas                      :   50,000,000
    //   Bank BCA                 :  350,000,000
    //   Bank BRI                 :  150,000,000
    //   Piutang Usaha            :  280,000,000
    //   Persediaan Barang        :  960,000,000  (~182 produk × avg stok)
    //   Uang Muka Pembelian      :   25,000,000
    //   Bangunan                 :  500,000,000
    //   Kendaraan                :  320,000,000
    //   Peralatan & Inventaris   :   80,000,000
    //   Komputer & IT            :   45,000,000
    //   Akm. Peny. Bangunan      : (100,000,000) → CREDIT
    //   Akm. Peny. Kendaraan     : (160,000,000) → CREDIT
    //   Akm. Peny. Peralatan     :  (30,000,000) → CREDIT
    //   Akm. Peny. Komputer      :  (20,000,000) → CREDIT
    // ─────────────────────────────────────────────────────
    // KREDIT (LIABILITAS + EKUITAS)
    //   Utang Usaha Pemasok      :  450,000,000
    //   Modal Disetor            : 1,500,000,000
    //   Laba Ditahan             :  500,000,000
    // ─────────────────────────────────────────────────────
    // Total Debit  = 50+350+150+280+960+25+500+320+80+45 = 2,760,000,000
    // Total Kredit = 100+160+30+20+450+1500+500           = 2,760,000,000  ✓
    // ─────────────────────────────────────────────────────

    const adminUser = await prisma.user.findFirst({ where: { username: 'admin' } });

    const journalLines = [
      { code: '1101', debit: 50_000_000,    credit: 0,             desc: 'Saldo awal kas' },
      { code: '1102', debit: 350_000_000,   credit: 0,             desc: 'Saldo awal Bank BCA' },
      { code: '1103', debit: 150_000_000,   credit: 0,             desc: 'Saldo awal Bank BRI' },
      { code: '1201', debit: 280_000_000,   credit: 0,             desc: 'Saldo awal piutang usaha' },
      { code: '1301', debit: 960_000_000,   credit: 0,             desc: 'Saldo awal persediaan barang' },
      { code: '1401', debit: 25_000_000,    credit: 0,             desc: 'Saldo awal uang muka pembelian' },
      { code: '1502', debit: 500_000_000,   credit: 0,             desc: 'Saldo awal bangunan' },
      { code: '1503', debit: 320_000_000,   credit: 0,             desc: 'Saldo awal kendaraan' },
      { code: '1504', debit: 80_000_000,    credit: 0,             desc: 'Saldo awal peralatan & inventaris' },
      { code: '1505', debit: 45_000_000,    credit: 0,             desc: 'Saldo awal komputer & IT' },
      { code: '1511', debit: 0,             credit: 100_000_000,   desc: 'Akm. penyusutan bangunan' },
      { code: '1512', debit: 0,             credit: 160_000_000,   desc: 'Akm. penyusutan kendaraan' },
      { code: '1513', debit: 0,             credit: 30_000_000,    desc: 'Akm. penyusutan peralatan' },
      { code: '1514', debit: 0,             credit: 20_000_000,    desc: 'Akm. penyusutan komputer' },
      { code: '2101', debit: 0,             credit: 450_000_000,   desc: 'Saldo awal utang usaha pemasok' },
      { code: '3101', debit: 0,             credit: 1_500_000_000, desc: 'Modal disetor' },
      { code: '3102', debit: 0,             credit: 500_000_000,   desc: 'Laba ditahan' },
    ];

    const totalDebit  = journalLines.reduce((s, l) => s + l.debit,  0);
    const totalCredit = journalLines.reduce((s, l) => s + l.credit, 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error(`Jurnal tidak balance! Debit=${totalDebit} Kredit=${totalCredit}`);
    }

    const linesData = await Promise.all(journalLines.map(async (l) => ({
      coaId: await getCoaId(l.code),
      description: l.desc,
      debitAmount: l.debit,
      creditAmount: l.credit,
    })));

    const journal = await prisma.journalEntry.create({
      data: {
        companyId: COMPANY_ID,
        journalNo: 'JE/OPEN/2026/00001',
        type: 'OPENING',
        transactionDate: new Date('2026-01-01'),
        description: 'Saldo Awal PT Distriversa Buanamas per 1 Januari 2026',
        totalDebit,
        totalCredit,
        isPosted: true,
        postedAt: new Date(),
        createdById: adminUser.id,
        JournalEntryLine: { create: linesData },
      },
    });

    const fmt = (n) => 'Rp ' + n.toLocaleString('id-ID');
    console.log(`   ✅ Jurnal pembuka dibuat: ${journal.journalNo}`);
    console.log(`   Total Debit  : ${fmt(totalDebit)}`);
    console.log(`   Total Kredit : ${fmt(totalCredit)}`);
    console.log(`   Status       : POSTED`);
  }

  // ──────────────────────────────────────────────────────
  // RINGKASAN
  // ──────────────────────────────────────────────────────
  const coaCount   = await prisma.chartOfAccount.count({ where: { companyId: COMPANY_ID } });
  const roleCount  = await prisma.role.count();
  const userCount  = await prisma.user.count({ where: { companyId: COMPANY_ID } });
  const jurCount   = await prisma.journalEntry.count({ where: { companyId: COMPANY_ID } });

  console.log('\n═══════════════════════════════════════════════════');
  console.log(' ✅ SETUP SELESAI');
  console.log('═══════════════════════════════════════════════════');
  console.log(`  COA       : ${coaCount} akun`);
  console.log(`  Roles     : ${roleCount} role`);
  console.log(`  Users     : ${userCount} pengguna`);
  console.log(`  Jurnal    : ${jurCount} entri`);
  console.log('');
  console.log('  Akun Login:');
  console.log('  ┌─────────┬──────────────────┬─────────────────┐');
  console.log('  │ Username│ Password         │ Role            │');
  console.log('  ├─────────┼──────────────────┼─────────────────┤');
  console.log('  │ admin   │ admin123         │ Administrator   │');
  console.log('  │ gm001   │ Manager@123      │ General Manager │');
  console.log('  │ fin001  │ Finance@123      │ Finance         │');
  console.log('  │ sal001  │ Sales@123        │ Sales           │');
  console.log('  │ pur001  │ Purchasing@123   │ Purchasing      │');
  console.log('  │ whs001  │ Warehouse@123    │ Warehouse       │');
  console.log('  │ log001  │ Logistik@123     │ Logistics       │');
  console.log('  └─────────┴──────────────────┴─────────────────┘');
  console.log('═══════════════════════════════════════════════════\n');
}

main()
  .catch((e) => { console.error('❌ Error:', e.message); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
