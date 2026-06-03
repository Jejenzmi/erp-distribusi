import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import {
  successResponse,
  errorResponse,
  getPaginationParams,
  buildPaginationMeta,
  generateCode,
} from '../utils/helpers';
import { postStockMovement } from '../services/inventoryService';
import { postJournal, getAccountId, ACC } from '../services/accountingService';

// =============================================
// TRIPS & DO BUNDLING
// =============================================

// GET /api/logistics/trips
export const getTrips = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, vehicleId } = req.query;

    const where: Record<string, unknown> = { companyId: req.user!.companyId };
    if (status) where.status = String(status);
    if (vehicleId) where.vehicleId = String(vehicleId);

    const [trips, total] = await Promise.all([
      prisma.trip.findMany({
        where,
        include: {
          vehicle: true,
          driver: true,
          _count: { select: { DeliveryOrder: true } },
        },
        orderBy: { plannedDate: 'desc' },
        skip,
        take: limit,
      }),
      prisma.trip.count({ where }),
    ]);

    successResponse(res, trips, 'Data trip berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data trip', 500);
  }
};

// POST /api/logistics/trips
export const createTrip = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { vehicleId, driverId, plannedDate, doIds } = req.body;

    const tripNo = generateCode('TRP');

    // Hitung total berat dan volume dari DO yang di-bundle
    const dos = await prisma.deliveryOrder.findMany({
      where: { id: { in: doIds } },
    });

    const totalWeight = dos.reduce((s, d) => s + (d.totalWeightKg || 0), 0);
    const totalVolume = dos.reduce((s, d) => s + (d.totalVolumeM3 || 0), 0);

    const trip = await prisma.trip.create({
      data: {
        companyId: req.user!.companyId,
        tripNo,
        vehicleId,
        driverId,
        plannedDate: new Date(plannedDate),
        totalWeightKg: totalWeight,
        totalVolumeM3: totalVolume,
        status: 'PLANNED',
      },
    });

    // Assign DO ke trip
    await prisma.deliveryOrder.updateMany({
      where: { id: { in: doIds } },
      data: { tripId: trip.id, status: 'ASSIGNED' },
    });

    successResponse(res, trip, 'Trip berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat trip', 500);
  }
};

// PATCH /api/logistics/trips/:id/start
export const startTrip = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const trip = await prisma.trip.update({
      where: { id: String(req.params.id) },
      data: { status: 'IN_PROGRESS', actualStartTime: new Date() },
    });

    await prisma.deliveryOrder.updateMany({
      where: { tripId: String(req.params.id) },
      data: { status: 'IN_TRANSIT' },
    });

    successResponse(res, trip, 'Trip dimulai');
  } catch {
    errorResponse(res, 'Gagal memulai trip', 500);
  }
};

// =============================================
// DELIVERY ORDERS
// =============================================

// GET /api/logistics/delivery-orders
export const getDeliveryOrders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, tripId } = req.query;

    const where: Record<string, unknown> = { companyId: req.user!.companyId };
    if (status) where.status = String(status);
    if (tripId) where.tripId = String(tripId);

    const [orders, total] = await Promise.all([
      prisma.deliveryOrder.findMany({
        where,
        include: {
          customer: { select: { id: true, code: true, name: true, phone: true } },
          trip: { include: { vehicle: true, driver: true } },
          ProofOfDelivery: true,
          _count: { select: { DeliveryOrderItem: true } },
        },
        orderBy: { scheduledDate: 'asc' },
        skip,
        take: limit,
      }),
      prisma.deliveryOrder.count({ where }),
    ]);

    successResponse(res, orders, 'Data DO berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data DO', 500);
  }
};

// POST /api/logistics/delivery-orders
export const createDeliveryOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { salesOrderId, customerId, deliveryAddress, scheduledDate, items, notes } = req.body;

    const doNo = generateCode('DO');

    const delivery = await prisma.deliveryOrder.create({
      data: {
        companyId: req.user!.companyId,
        salesOrderId,
        customerId,
        doNo,
        deliveryAddress,
        scheduledDate: new Date(scheduledDate),
        status: 'DRAFT',
        notes,
        DeliveryOrderItem: {
          create: items.map((item: {
            productId: string;
            batchId?: string;
            quantity: number;
            uomId: string;
            soItemId?: string;
          }) => ({
            productId: item.productId,
            batchId: item.batchId,
            quantity: item.quantity,
            uomId: item.uomId,
            soItemId: item.soItemId,
          })),
        },
      },
      include: {
        customer: true,
        DeliveryOrderItem: { include: { product: true } },
      },
    });

    successResponse(res, delivery, 'DO berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat DO', 500);
  }
};

// =============================================
// PROOF OF DELIVERY
// =============================================

// POST /api/logistics/delivery-orders/:id/pod
export const createPOD = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { receiverName, receiverTitle, signatureUrl, photoUrl, gpsLat, gpsLng, notes } = req.body;
    const doId = String(req.params.id);
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;

    const delivery = await prisma.deliveryOrder.findUnique({
      where: { id: doId },
      include: { DeliveryOrderItem: true, salesOrder: { select: { warehouseId: true } } },
    });
    if (!delivery) {
      errorResponse(res, 'DO tidak ditemukan', 404);
      return;
    }
    if (delivery.status === 'DELIVERED') {
      errorResponse(res, 'DO sudah berstatus DELIVERED (stok sudah dikeluarkan)', 400);
      return;
    }

    // Tentukan gudang asal: dari SO, fallback gudang pertama perusahaan.
    let warehouseId = delivery.salesOrder?.warehouseId ?? null;
    if (!warehouseId) {
      const wh = await prisma.warehouse.findFirst({ where: { companyId }, select: { id: true } });
      warehouseId = wh?.id ?? null;
    }
    if (!warehouseId) {
      errorResponse(res, 'Gudang asal pengeluaran stok tidak dapat ditentukan', 400);
      return;
    }
    const fromWarehouse = warehouseId;

    const pod = await prisma.$transaction(async (tx) => {
      const created = await tx.proofOfDelivery.create({
        data: { doId, receiverName, receiverTitle, signatureUrl, photoUrl, gpsLat, gpsLng, notes },
      });

      // Keluarkan stok (ISSUE) + hitung HPP berdasarkan harga rata-rata.
      let totalCogs = 0;
      for (const item of delivery.DeliveryOrderItem) {
        const result = await postStockMovement(tx, {
          productId: item.productId,
          warehouseId: fromWarehouse,
          batchId: item.batchId,
          uomId: item.uomId,
          quantity: item.quantity,
          movementType: 'ISSUE',
          referenceType: 'DELIVERY_ORDER',
          referenceId: doId,
          referenceNo: delivery.doNo,
          createdById: userId,
        });
        totalCogs += result.baseQty * (result.unitCost ?? 0);

        // Catat realisasi pengiriman pada item SO bila tertaut.
        if (item.soItemId) {
          await tx.salesOrderItem.update({
            where: { id: item.soItemId },
            data: { deliveredQty: { increment: item.quantity } },
          }).catch(() => undefined);
        }
      }

      // Jurnal HPP: Dr HPP, Cr Persediaan (PSAK 14 — pengakuan beban saat barang keluar)
      if (totalCogs > 0) {
        const [hpp, persediaan] = await Promise.all([
          getAccountId(tx, companyId, ACC.HPP),
          getAccountId(tx, companyId, ACC.PERSEDIAAN),
        ]);
        await postJournal(tx, {
          companyId,
          createdById: userId,
          type: 'SALE',
          transactionDate: new Date(),
          description: `HPP pengiriman ${delivery.doNo}`,
          referenceType: 'DELIVERY_ORDER',
          referenceId: doId,
          lines: [
            { coaId: hpp, debitAmount: totalCogs, description: 'Harga pokok penjualan' },
            { coaId: persediaan, creditAmount: totalCogs, description: 'Persediaan keluar' },
          ],
        });
      }

      await tx.deliveryOrder.update({
        where: { id: doId },
        data: { status: 'DELIVERED', actualDate: new Date() },
      });

      return created;
    });

    successResponse(res, pod, 'POD berhasil dicatat, stok & HPP diperbarui', 201);
  } catch (error) {
    errorResponse(res, error instanceof Error ? error.message : 'Gagal membuat POD', 500);
  }
};

// =============================================
// VEHICLES & DRIVERS
// =============================================

// GET /api/logistics/vehicles
export const getVehicles = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { companyId: req.user!.companyId, isActive: true },
      include: { _count: { select: { Trip: true } } },
    });
    successResponse(res, vehicles);
  } catch {
    errorResponse(res, 'Gagal mengambil data kendaraan', 500);
  }
};

// GET /api/logistics/drivers
export const getDrivers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const drivers = await prisma.driver.findMany({
      where: { companyId: req.user!.companyId, isActive: true },
      orderBy: { fullName: 'asc' },
    });
    successResponse(res, drivers);
  } catch {
    errorResponse(res, 'Gagal mengambil data driver', 500);
  }
};
