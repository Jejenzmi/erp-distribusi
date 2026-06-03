"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Mulai seeding database ERP Distribution...');
    // ===========================================
    // 1. COMPANIES
    // ===========================================
    const holding = await prisma.company.upsert({
        where: { code: 'HQ' },
        update: {},
        create: {
            code: 'HQ',
            name: 'PT Zen Distribution Holding',
            type: 'HOLDING',
            address: 'Jl. Sudirman No. 1',
            city: 'Jakarta',
            province: 'DKI Jakarta',
            phone: '021-12345678',
            email: 'info@zendistr.co.id',
            taxId: '01.234.567.8-000.000',
        },
    });
    const branchJakarta = await prisma.company.upsert({
        where: { code: 'JKT' },
        update: {},
        create: {
            code: 'JKT',
            name: 'PT Zen Distribution Jakarta',
            type: 'BRANCH',
            parentId: holding.id,
            address: 'Jl. Kemayoran No. 5',
            city: 'Jakarta',
            province: 'DKI Jakarta',
        },
    });
    const branchBandung = await prisma.company.upsert({
        where: { code: 'BDG' },
        update: {},
        create: {
            code: 'BDG',
            name: 'PT Zen Distribution Bandung',
            type: 'BRANCH',
            parentId: holding.id,
            address: 'Jl. Dago No. 10',
            city: 'Bandung',
            province: 'Jawa Barat',
        },
    });
    console.log('✅ Companies created');
    // ===========================================
    // 2. ROLES & PERMISSIONS
    // ===========================================
    const modules = ['products', 'inventory', 'sales', 'purchasing', 'logistics', 'finance', 'reports', 'customers', 'master'];
    const actions = ['read', 'create', 'update', 'delete', 'approve'];
    for (const mod of modules) {
        for (const action of actions) {
            await prisma.permission.upsert({
                where: { module_action: { module: mod, action } },
                update: {},
                create: { module: mod, action },
            });
        }
    }
    const superAdminRole = await prisma.role.upsert({
        where: { name: 'Super Admin' },
        update: {},
        create: { name: 'Super Admin', description: 'Akses penuh semua modul', isSystem: true },
    });
    const managerRole = await prisma.role.upsert({
        where: { name: 'Branch Manager' },
        update: {},
        create: { name: 'Branch Manager', description: 'Manager cabang' },
    });
    const salesRole = await prisma.role.upsert({
        where: { name: 'Sales Staff' },
        update: {},
        create: { name: 'Sales Staff', description: 'Staff penjualan' },
    });
    const warehouseRole = await prisma.role.upsert({
        where: { name: 'Warehouse Staff' },
        update: {},
        create: { name: 'Warehouse Staff', description: 'Staff gudang' },
    });
    // Assign semua permission ke Super Admin
    const allPermissions = await prisma.permission.findMany();
    for (const perm of allPermissions) {
        await prisma.rolePermission.upsert({
            where: { roleId_permissionId: { roleId: superAdminRole.id, permissionId: perm.id } },
            update: {},
            create: { roleId: superAdminRole.id, permissionId: perm.id },
        });
    }
    // Sales role permissions
    const salesPerms = await prisma.permission.findMany({
        where: { module: { in: ['sales', 'customers', 'products', 'reports'] }, action: { in: ['read', 'create', 'update'] } },
    });
    for (const perm of salesPerms) {
        await prisma.rolePermission.upsert({
            where: { roleId_permissionId: { roleId: salesRole.id, permissionId: perm.id } },
            update: {},
            create: { roleId: salesRole.id, permissionId: perm.id },
        });
    }
    console.log('✅ Roles & Permissions created');
    // ===========================================
    // 3. USERS
    // ===========================================
    const password = await bcryptjs_1.default.hash('admin123', 10);
    await prisma.user.upsert({
        where: { username: 'superadmin' },
        update: {},
        create: {
            companyId: holding.id,
            roleId: superAdminRole.id,
            username: 'superadmin',
            email: 'superadmin@zendistr.co.id',
            passwordHash: password,
            fullName: 'Super Administrator',
            userType: 'INTERNAL',
        },
    });
    await prisma.user.upsert({
        where: { username: 'manager.jkt' },
        update: {},
        create: {
            companyId: branchJakarta.id,
            roleId: managerRole.id,
            username: 'manager.jkt',
            email: 'manager.jkt@zendistr.co.id',
            passwordHash: password,
            fullName: 'Manager Jakarta',
            userType: 'INTERNAL',
        },
    });
    await prisma.user.upsert({
        where: { username: 'sales.jkt' },
        update: {},
        create: {
            companyId: branchJakarta.id,
            roleId: salesRole.id,
            username: 'sales.jkt',
            email: 'sales.jkt@zendistr.co.id',
            passwordHash: password,
            fullName: 'Sales Staff Jakarta',
            userType: 'INTERNAL',
        },
    });
    await prisma.user.upsert({
        where: { username: 'warehouse.bdg' },
        update: {},
        create: {
            companyId: branchBandung.id,
            roleId: warehouseRole.id,
            username: 'warehouse.bdg',
            email: 'warehouse.bdg@zendistr.co.id',
            passwordHash: password,
            fullName: 'Warehouse Staff Bandung',
            userType: 'INTERNAL',
        },
    });
    console.log('✅ Users created');
    // ===========================================
    // 4. UNITS OF MEASURE
    // ===========================================
    const uoms = [
        { code: 'PCS', name: 'Pieces', type: 'PIECE', isBaseUnit: true },
        { code: 'PACK', name: 'Pack', type: 'PACK' },
        { code: 'DUS', name: 'Dus/Box', type: 'BOX' },
        { code: 'CTN', name: 'Carton', type: 'CARTON' },
        { code: 'PLT', name: 'Pallet', type: 'PALLET' },
        { code: 'KG', name: 'Kilogram', type: 'KG', isBaseUnit: true },
        { code: 'GR', name: 'Gram', type: 'GRAM' },
        { code: 'LTR', name: 'Liter', type: 'LITER', isBaseUnit: true },
    ];
    for (const uom of uoms) {
        await prisma.unitOfMeasure.upsert({
            where: { code: uom.code },
            update: {},
            create: uom,
        });
    }
    console.log('✅ UoM created');
    // ===========================================
    // 5. PRODUCT FAMILIES & CATEGORIES
    // ===========================================
    const familyFMCG = await prisma.productFamily.upsert({
        where: { code: 'FMCG' },
        update: {},
        create: { code: 'FMCG', name: 'Fast Moving Consumer Goods' },
    });
    const familyElec = await prisma.productFamily.upsert({
        where: { code: 'ELEC' },
        update: {},
        create: { code: 'ELEC', name: 'Elektronik & Peralatan' },
    });
    const catFood = await prisma.productCategory.upsert({
        where: { code: 'FOOD' },
        update: {},
        create: { familyId: familyFMCG.id, code: 'FOOD', name: 'Makanan & Minuman' },
    });
    const catCare = await prisma.productCategory.upsert({
        where: { code: 'CARE' },
        update: {},
        create: { familyId: familyFMCG.id, code: 'CARE', name: 'Personal Care' },
    });
    const catElec = await prisma.productCategory.upsert({
        where: { code: 'GADGET' },
        update: {},
        create: { familyId: familyElec.id, code: 'GADGET', name: 'Gadget & Aksesoris' },
    });
    // ===========================================
    // 6. BRANDS
    // ===========================================
    const brands = [
        { code: 'UNV', name: 'Unilever' },
        { code: 'P&G', name: 'Procter & Gamble' },
        { code: 'NSTL', name: 'Nestle' },
        { code: 'SMSG', name: 'Samsung' },
    ];
    const createdBrands = {};
    for (const b of brands) {
        const brand = await prisma.brand.upsert({
            where: { code: b.code },
            update: {},
            create: b,
        });
        createdBrands[b.code] = brand.id;
    }
    console.log('✅ Brands created');
    // ===========================================
    // 7. SAMPLE PRODUCTS
    // ===========================================
    const pcsUom = await prisma.unitOfMeasure.findUnique({ where: { code: 'PCS' } });
    const products = [
        { code: 'SKU-001', name: 'Sabun Mandi Lifebuoy 100gr', categoryId: catCare.id, brandId: createdBrands['UNV'], listPrice: 5000, standardCost: 3500 },
        { code: 'SKU-002', name: 'Shampoo Sunsilk 170ml', categoryId: catCare.id, brandId: createdBrands['UNV'], listPrice: 15000, standardCost: 10000 },
        { code: 'SKU-003', name: 'Mie Instan Goreng', categoryId: catFood.id, brandId: createdBrands['NSTL'], listPrice: 3500, standardCost: 2200, isExpiryTracked: true, isBatchTracked: true },
        { code: 'SKU-004', name: 'Air Mineral 600ml', categoryId: catFood.id, brandId: createdBrands['NSTL'], listPrice: 2500, standardCost: 1500, isExpiryTracked: true },
        { code: 'SKU-005', name: 'Earphone Bluetooth', categoryId: catElec.id, brandId: createdBrands['SMSG'], listPrice: 350000, standardCost: 200000, isSerialTracked: true },
    ];
    for (const p of products) {
        await prisma.product.upsert({
            where: { code: p.code },
            update: {},
            create: { ...p, baseUoMId: pcsUom.id },
        });
    }
    console.log('✅ Products created');
    // ===========================================
    // 8. WAREHOUSES
    // ===========================================
    const whJKT = await prisma.warehouse.upsert({
        where: { code: 'WH-JKT-01' },
        update: {},
        create: {
            companyId: branchJakarta.id,
            code: 'WH-JKT-01',
            name: 'Gudang Utama Jakarta',
            address: 'Kawasan Industri Pulogadung',
            city: 'Jakarta Timur',
        },
    });
    const whBDG = await prisma.warehouse.upsert({
        where: { code: 'WH-BDG-01' },
        update: {},
        create: {
            companyId: branchBandung.id,
            code: 'WH-BDG-01',
            name: 'Gudang Utama Bandung',
            address: 'Kawasan Industri Cimahi',
            city: 'Bandung Barat',
        },
    });
    // Zone & Rack
    const zoneA = await prisma.warehouseZone.create({
        data: { warehouseId: whJKT.id, code: 'ZA', name: 'Zona A - Dry Storage' },
    }).catch(() => prisma.warehouseZone.findFirst({ where: { warehouseId: whJKT.id, code: 'ZA' } }));
    console.log('✅ Warehouses created');
    // ===========================================
    // 9. VENDORS & CUSTOMERS
    // ===========================================
    await prisma.vendor.upsert({
        where: { code: 'VND-001' },
        update: {},
        create: {
            code: 'VND-001',
            name: 'PT Unilever Indonesia',
            contactPerson: 'Budi Santoso',
            email: 'procurement@unilever.co.id',
            phone: '021-98765432',
            address: 'BSD City, Tangerang',
            paymentTermDays: 30,
        },
    });
    await prisma.vendor.upsert({
        where: { code: 'VND-002' },
        update: {},
        create: {
            code: 'VND-002',
            name: 'PT Nestle Indonesia',
            contactPerson: 'Sari Wulandari',
            email: 'supply@nestle.co.id',
            phone: '021-87654321',
            paymentTermDays: 45,
        },
    });
    await prisma.customer.upsert({
        where: { code: 'CST-001' },
        update: {},
        create: {
            code: 'CST-001',
            name: 'Toko Maju Jaya',
            type: 'RETAIL',
            contactPerson: 'Ahmad Fauzi',
            phone: '0812-3456789',
            address: 'Jl. Pasar Baru No. 12, Jakarta',
            city: 'Jakarta',
            creditLimit: 5000000,
            paymentTermDays: 14,
        },
    });
    await prisma.customer.upsert({
        where: { code: 'CST-002' },
        update: {},
        create: {
            code: 'CST-002',
            name: 'CV Berkah Niaga',
            type: 'WHOLESALE',
            contactPerson: 'Siti Rahayu',
            phone: '0821-9876543',
            address: 'Jl. Raya Bandung No. 45',
            city: 'Bandung',
            creditLimit: 50000000,
            paymentTermDays: 30,
        },
    });
    console.log('✅ Vendors & Customers created');
    // ===========================================
    // 10. INITIAL STOCK DATA
    // ===========================================
    const allProducts = await prisma.product.findMany();
    const stockData = [
        // Jakarta Warehouse
        { productCode: 'SKU-001', warehouseId: whJKT.id, quantity: 5000 },
        { productCode: 'SKU-002', warehouseId: whJKT.id, quantity: 2500 },
        { productCode: 'SKU-003', warehouseId: whJKT.id, quantity: 8000 },
        { productCode: 'SKU-004', warehouseId: whJKT.id, quantity: 12000 },
        { productCode: 'SKU-005', warehouseId: whJKT.id, quantity: 150 },
        // Bandung Warehouse
        { productCode: 'SKU-001', warehouseId: whBDG.id, quantity: 3000 },
        { productCode: 'SKU-002', warehouseId: whBDG.id, quantity: 1200 },
        { productCode: 'SKU-003', warehouseId: whBDG.id, quantity: 4500 },
        { productCode: 'SKU-004', warehouseId: whBDG.id, quantity: 6000 },
    ];
    for (const s of stockData) {
        const product = allProducts.find(p => p.code === s.productCode);
        if (!product)
            continue;
        const existing = await prisma.stock.findFirst({
            where: { productId: product.id, warehouseId: s.warehouseId, status: 'AVAILABLE', batchId: null, binId: null },
        });
        if (!existing) {
            await prisma.stock.create({
                data: { productId: product.id, warehouseId: s.warehouseId, quantity: s.quantity, status: 'AVAILABLE' },
            });
        }
    }
    console.log('✅ Stock data created');
    // ===========================================
    // 11. REORDER POINTS
    // ===========================================
    for (const product of allProducts.slice(0, 4)) {
        await prisma.reorderPoint.upsert({
            where: { companyId_productId_warehouseId: { companyId: branchJakarta.id, productId: product.id, warehouseId: whJKT.id } },
            update: {},
            create: {
                companyId: branchJakarta.id,
                productId: product.id,
                warehouseId: whJKT.id,
                minStock: 500,
                reorderQty: 2000,
                safetyStock: 200,
                leadTimeDays: 7,
                isActive: true,
            },
        });
    }
    console.log('✅ Reorder Points created');
    // ===========================================
    // 12. CHART OF ACCOUNTS (Bagan Akun - PSAK 1)
    // ===========================================
    console.log('📒 Creating Chart of Accounts (CoA)...');
    // Helper to upsert account
    const upsertCOA = async (data) => prisma.chartOfAccount.upsert({
        where: { companyId_code: { companyId: data.companyId, code: data.code } },
        update: { name: data.name },
        create: {
            companyId: data.companyId,
            code: data.code,
            name: data.name,
            accountType: data.accountType,
            parentId: data.parentId || null,
            normalBalance: data.normalBalance || 'DEBIT',
            description: data.description || null,
            isSystem: data.isSystem || false,
        },
    });
    for (const cId of [branchJakarta.id, branchBandung.id]) {
        // ── 1. ASET (ASSET) ──────────────────────────────────
        const a1 = await upsertCOA({ companyId: cId, code: '1000', name: 'ASET', accountType: 'ASSET', normalBalance: 'DEBIT', isSystem: true });
        // Aset Lancar
        const a11 = await upsertCOA({ companyId: cId, code: '1100', name: 'Aset Lancar', accountType: 'ASSET', parentId: a1.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1110', name: 'Kas dan Setara Kas', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT', description: 'PSAK 2: Uang tunai dan setara kas' });
        await upsertCOA({ companyId: cId, code: '1111', name: 'Kas Kecil (Petty Cash)', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1112', name: 'Bank BCA', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1113', name: 'Bank Mandiri', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1120', name: 'Piutang Usaha', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT', description: 'PSAK 55: Piutang dagang pelanggan' });
        await upsertCOA({ companyId: cId, code: '1121', name: 'Cadangan Kerugian Piutang', accountType: 'ASSET', parentId: a11.id, normalBalance: 'CREDIT', description: 'PSAK 55: Penyisihan piutang tak tertagih' });
        await upsertCOA({ companyId: cId, code: '1130', name: 'Persediaan Barang Dagangan', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT', description: 'PSAK 14: Penilaian persediaan metode rata-rata' });
        await upsertCOA({ companyId: cId, code: '1140', name: 'Uang Muka Pembelian', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1150', name: 'PPN Masukan', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT', description: 'Pajak Pertambahan Nilai yang dapat dikreditkan' });
        await upsertCOA({ companyId: cId, code: '1160', name: 'Biaya Dibayar Dimuka', accountType: 'ASSET', parentId: a11.id, normalBalance: 'DEBIT' });
        // Aset Tetap
        const a12 = await upsertCOA({ companyId: cId, code: '1200', name: 'Aset Tetap', accountType: 'ASSET', parentId: a1.id, normalBalance: 'DEBIT', description: 'PSAK 16: Aset Tetap' });
        await upsertCOA({ companyId: cId, code: '1210', name: 'Tanah', accountType: 'ASSET', parentId: a12.id, normalBalance: 'DEBIT', description: 'PSAK 16: Tidak disusutkan' });
        await upsertCOA({ companyId: cId, code: '1220', name: 'Bangunan', accountType: 'ASSET', parentId: a12.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1221', name: 'Akumulasi Penyusutan Bangunan', accountType: 'ASSET', parentId: a12.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '1230', name: 'Kendaraan', accountType: 'ASSET', parentId: a12.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1231', name: 'Akumulasi Penyusutan Kendaraan', accountType: 'ASSET', parentId: a12.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '1240', name: 'Peralatan & Mesin', accountType: 'ASSET', parentId: a12.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1241', name: 'Akumulasi Penyusutan Peralatan', accountType: 'ASSET', parentId: a12.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '1250', name: 'Inventaris Kantor', accountType: 'ASSET', parentId: a12.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '1251', name: 'Akumulasi Penyusutan Inventaris', accountType: 'ASSET', parentId: a12.id, normalBalance: 'CREDIT' });
        // ── 2. LIABILITAS (LIABILITY) ─────────────────────────
        const l2 = await upsertCOA({ companyId: cId, code: '2000', name: 'LIABILITAS', accountType: 'LIABILITY', normalBalance: 'CREDIT', isSystem: true });
        const l21 = await upsertCOA({ companyId: cId, code: '2100', name: 'Liabilitas Jangka Pendek', accountType: 'LIABILITY', parentId: l2.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '2110', name: 'Utang Usaha', accountType: 'LIABILITY', parentId: l21.id, normalBalance: 'CREDIT', description: 'Utang kepada pemasok/vendor' });
        await upsertCOA({ companyId: cId, code: '2120', name: 'Utang PPN Keluaran', accountType: 'LIABILITY', parentId: l21.id, normalBalance: 'CREDIT', description: 'PPN yang dipungut dari pelanggan' });
        await upsertCOA({ companyId: cId, code: '2121', name: 'Utang PPh 21', accountType: 'LIABILITY', parentId: l21.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '2122', name: 'Utang PPh 23', accountType: 'LIABILITY', parentId: l21.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '2130', name: 'Uang Muka Pelanggan', accountType: 'LIABILITY', parentId: l21.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '2140', name: 'Beban yang Masih Harus Dibayar', accountType: 'LIABILITY', parentId: l21.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '2150', name: 'Utang Bank Jangka Pendek', accountType: 'LIABILITY', parentId: l21.id, normalBalance: 'CREDIT' });
        const l22 = await upsertCOA({ companyId: cId, code: '2200', name: 'Liabilitas Jangka Panjang', accountType: 'LIABILITY', parentId: l2.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '2210', name: 'Utang Bank Jangka Panjang', accountType: 'LIABILITY', parentId: l22.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '2220', name: 'Liabilitas Imbalan Pasca Kerja', accountType: 'LIABILITY', parentId: l22.id, normalBalance: 'CREDIT', description: 'PSAK 24: Imbalan kerja' });
        // ── 3. EKUITAS (EQUITY) ──────────────────────────────
        const e3 = await upsertCOA({ companyId: cId, code: '3000', name: 'EKUITAS', accountType: 'EQUITY', normalBalance: 'CREDIT', isSystem: true });
        await upsertCOA({ companyId: cId, code: '3100', name: 'Modal Disetor', accountType: 'EQUITY', parentId: e3.id, normalBalance: 'CREDIT', description: 'Modal saham yang telah disetor' });
        await upsertCOA({ companyId: cId, code: '3110', name: 'Tambahan Modal Disetor (Agio)', accountType: 'EQUITY', parentId: e3.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '3200', name: 'Laba Ditahan', accountType: 'EQUITY', parentId: e3.id, normalBalance: 'CREDIT', description: 'Saldo laba yang belum dibagikan' });
        await upsertCOA({ companyId: cId, code: '3210', name: 'Laba Tahun Berjalan', accountType: 'EQUITY', parentId: e3.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '3300', name: 'Penghasilan Komprehensif Lain', accountType: 'EQUITY', parentId: e3.id, normalBalance: 'CREDIT', description: 'PSAK 1: OCI — Other Comprehensive Income' });
        // ── 4. PENDAPATAN (REVENUE) ──────────────────────────
        const r4 = await upsertCOA({ companyId: cId, code: '4000', name: 'PENDAPATAN', accountType: 'REVENUE', normalBalance: 'CREDIT', isSystem: true });
        const r41 = await upsertCOA({ companyId: cId, code: '4100', name: 'Pendapatan Usaha', accountType: 'REVENUE', parentId: r4.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '4110', name: 'Penjualan Barang', accountType: 'REVENUE', parentId: r41.id, normalBalance: 'CREDIT', description: 'PSAK 23: Pendapatan dari penjualan barang' });
        await upsertCOA({ companyId: cId, code: '4120', name: 'Retur & Potongan Penjualan', accountType: 'REVENUE', parentId: r41.id, normalBalance: 'DEBIT', description: 'Kontra pendapatan — retur barang' });
        await upsertCOA({ companyId: cId, code: '4130', name: 'Diskon Penjualan', accountType: 'REVENUE', parentId: r41.id, normalBalance: 'DEBIT' });
        const r42 = await upsertCOA({ companyId: cId, code: '4200', name: 'Pendapatan Lain-lain', accountType: 'REVENUE', parentId: r4.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '4210', name: 'Pendapatan Bunga', accountType: 'REVENUE', parentId: r42.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '4220', name: 'Keuntungan Selisih Kurs', accountType: 'REVENUE', parentId: r42.id, normalBalance: 'CREDIT' });
        await upsertCOA({ companyId: cId, code: '4230', name: 'Pendapatan Antar Perusahaan', accountType: 'REVENUE', parentId: r42.id, normalBalance: 'CREDIT', description: 'Intercompany revenue' });
        // ── 5. BEBAN (EXPENSE) ───────────────────────────────
        const x5 = await upsertCOA({ companyId: cId, code: '5000', name: 'BEBAN', accountType: 'EXPENSE', normalBalance: 'DEBIT', isSystem: true });
        // HPP
        const x51 = await upsertCOA({ companyId: cId, code: '5100', name: 'Harga Pokok Penjualan (HPP)', accountType: 'EXPENSE', parentId: x5.id, normalBalance: 'DEBIT', description: 'PSAK 14: Biaya persediaan yang terjual' });
        await upsertCOA({ companyId: cId, code: '5110', name: 'HPP — Barang Dagangan', accountType: 'EXPENSE', parentId: x51.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5120', name: 'Biaya Landed Cost / Impor', accountType: 'EXPENSE', parentId: x51.id, normalBalance: 'DEBIT', description: 'PSAK 14: Biaya yang dapat diatribusikan langsung' });
        await upsertCOA({ companyId: cId, code: '5130', name: 'Selisih Persediaan', accountType: 'EXPENSE', parentId: x51.id, normalBalance: 'DEBIT' });
        // Beban Penjualan
        const x52 = await upsertCOA({ companyId: cId, code: '5200', name: 'Beban Penjualan & Distribusi', accountType: 'EXPENSE', parentId: x5.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5210', name: 'Beban Gaji Staf Penjualan', accountType: 'EXPENSE', parentId: x52.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5220', name: 'Beban Komisi Penjualan', accountType: 'EXPENSE', parentId: x52.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5230', name: 'Beban Pengiriman & Transportasi', accountType: 'EXPENSE', parentId: x52.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5240', name: 'Beban Pemasaran & Promosi', accountType: 'EXPENSE', parentId: x52.id, normalBalance: 'DEBIT' });
        // Beban Umum & Administrasi
        const x53 = await upsertCOA({ companyId: cId, code: '5300', name: 'Beban Umum & Administrasi', accountType: 'EXPENSE', parentId: x5.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5310', name: 'Beban Gaji & Tunjangan', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5311', name: 'Beban BPJS Ketenagakerjaan', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5320', name: 'Beban Sewa Gedung & Gudang', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5330', name: 'Beban Listrik, Air & Telepon', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5340', name: 'Beban Penyusutan Aset Tetap', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT', description: 'PSAK 16: Penyusutan garis lurus' });
        await upsertCOA({ companyId: cId, code: '5350', name: 'Beban Perlengkapan Kantor', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5360', name: 'Beban Pemeliharaan & Reparasi', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5370', name: 'Beban Asuransi', accountType: 'EXPENSE', parentId: x53.id, normalBalance: 'DEBIT' });
        // Beban Keuangan
        const x54 = await upsertCOA({ companyId: cId, code: '5400', name: 'Beban Keuangan', accountType: 'EXPENSE', parentId: x5.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5410', name: 'Beban Bunga Pinjaman', accountType: 'EXPENSE', parentId: x54.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5420', name: 'Beban Administrasi Bank', accountType: 'EXPENSE', parentId: x54.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5430', name: 'Kerugian Selisih Kurs', accountType: 'EXPENSE', parentId: x54.id, normalBalance: 'DEBIT' });
        // Beban Pajak
        const x55 = await upsertCOA({ companyId: cId, code: '5500', name: 'Beban Pajak', accountType: 'EXPENSE', parentId: x5.id, normalBalance: 'DEBIT' });
        await upsertCOA({ companyId: cId, code: '5510', name: 'Beban Pajak Penghasilan (PPh Badan)', accountType: 'EXPENSE', parentId: x55.id, normalBalance: 'DEBIT', description: 'PSAK 46: Akuntansi Pajak Penghasilan' });
        await upsertCOA({ companyId: cId, code: '5520', name: 'Beban Lain-lain', accountType: 'EXPENSE', parentId: x55.id, normalBalance: 'DEBIT' });
    }
    console.log('✅ Chart of Accounts created (PSAK-compliant — 60+ akun per perusahaan)');
    console.log('');
    console.log('🎉 Seeding selesai!');
    console.log('');
    console.log('📋 Akun Login:');
    console.log('  superadmin / admin123   → Super Admin (Holding)');
    console.log('  manager.jkt / admin123  → Branch Manager Jakarta');
    console.log('  sales.jkt / admin123    → Sales Staff Jakarta');
    console.log('  warehouse.bdg / admin123 → Warehouse Staff Bandung');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map