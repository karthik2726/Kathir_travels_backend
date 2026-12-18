const { PrismaClient } = require('@prisma/client');
const argon2 = require('argon2');
const { randomUUID } = require('node:crypto');

const permissions = [
  'dashboard.read',
  'bookings.read',
  'bookings.create',
  'bookings.cancel',
  'dispatch.assign',
  'drivers.read',
  'drivers.approve',
  'drivers.write',
  'fleet.read',
  'fleet.write',
  'fleet.assign',
  'pricing.read',
  'pricing.write',
  'finance.read',
  'finance.reconcile',
  'payments.refund',
  'rbac.read',
  'rbac.write',
  'reports.read',
  'reports.create',
  'support.read',
  'support.write',
];

const standardTrips = [
  { slug: 'aliyar', name: 'Aliyar', pickup: 'Pollachi / Coimbatore', drop: 'Aliyar Dam', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 1499, keywords: ['aliyar', 'aliyar dam'] },
  { slug: 'monkey-falls', name: 'Monkey Falls', pickup: 'Pollachi / Coimbatore', drop: 'Monkey Falls', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 1599, keywords: ['monkey falls', 'monkeyfalls'] },
  { slug: 'masaniamman-temple', name: 'Masaniamman Temple', pickup: 'Pollachi / Coimbatore', drop: 'Masaniamman Temple, Anaimalai', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 1499, keywords: ['masaniamman', 'masaniamman temple', 'anaimalai'] },
  { slug: 'topslip', name: 'Topslip', pickup: 'Pollachi / Coimbatore', drop: 'Topslip', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 1699, keywords: ['topslip', 'top slip'] },
  { slug: 'valparai', name: 'Valparai', pickup: 'Pollachi / Coimbatore', drop: 'Valparai', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 3499, keywords: ['valparai'] },
  { slug: 'udumalapetai', name: 'Udumalapetai', pickup: 'Pollachi / Coimbatore', drop: 'Udumalapetai', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 1599, keywords: ['udumalapetai', 'udumalpet', 'udumalaipettai'] },
  { slug: 'thirumoorthy-dam', name: 'Thirumoorthy Dam', pickup: 'Pollachi / Coimbatore', drop: 'Thirumoorthy Dam', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 2499, keywords: ['thirumoorthy', 'thirumoorthy dam', 'thirumoorthi'] },
  { slug: 'munnar', name: 'Munnar', pickup: 'Pollachi / Coimbatore', drop: 'Munnar', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 4299, keywords: ['munnar'] },
  { slug: 'palani', name: 'Palani', pickup: 'Pollachi / Coimbatore', drop: 'Palani', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 2899, keywords: ['palani'] },
  { slug: 'kodaikanal', name: 'Kodaikanal', pickup: 'Pollachi / Coimbatore', drop: 'Kodaikanal', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 4799, keywords: ['kodaikanal'] },
  { slug: 'tiruppur', name: 'Tiruppur', pickup: 'Pollachi / Coimbatore', drop: 'Tiruppur', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 2599, keywords: ['tiruppur', 'tirupur'] },
  { slug: 'erode', name: 'Erode', pickup: 'Pollachi / Coimbatore', drop: 'Erode', bookingType: 'OUTSTATION_ONE_WAY', sedanFare: 4399, keywords: ['erode'] },
  { slug: 'airport-drop', name: 'Airport Drop', pickup: 'Pollachi / City Pickup', drop: 'Coimbatore Airport (Drop)', bookingType: 'AIRPORT', sedanFare: 1699, keywords: ['airport drop'] },
  { slug: 'airport-pickup', name: 'Airport Pickup', pickup: 'Coimbatore Airport (Pickup)', drop: 'Pollachi / City Drop', bookingType: 'AIRPORT', sedanFare: 1799, keywords: ['airport pickup'] },
];

const sedanRules = [
  { name: 'Local Sedan (Rs 12/km)', bookingType: 'LOCAL' },
  { name: 'Outstation One-Way Sedan (Rs 12/km)', bookingType: 'OUTSTATION_ONE_WAY' },
  { name: 'Outstation Round-Trip Sedan (Rs 12/km)', bookingType: 'OUTSTATION_ROUND_TRIP' },
  { name: 'Airport Sedan (Rs 12/km)', bookingType: 'AIRPORT' },
  { name: 'Hourly Sedan (Rs 12/km)', bookingType: 'HOURLY' },
];

const starterVehicles = [
  {
    registration: 'TN 38 AB 1234',
    category: 'SEDAN',
    makeModel: 'Maruti Swift Dzire',
    passengerCapacity: 4,
    luggageCapacity: 2,
    isActive: true,
    availability: 'AVAILABLE',
    maintenanceStatus: 'CLEAR',
  },
  {
    registration: 'TN 38 CD 2345',
    category: 'SEDAN',
    makeModel: 'Honda Amaze',
    passengerCapacity: 4,
    luggageCapacity: 2,
    isActive: true,
    availability: 'AVAILABLE',
    maintenanceStatus: 'CLEAR',
  },
  {
    registration: 'TN 38 EF 3456',
    category: 'SEDAN',
    makeModel: 'Toyota Etios',
    passengerCapacity: 4,
    luggageCapacity: 3,
    isActive: true,
    availability: 'AVAILABLE',
    maintenanceStatus: 'CLEAR',
  },
  {
    registration: 'TN 37 CD 5678',
    category: 'SUV',
    makeModel: 'Mahindra XUV700',
    passengerCapacity: 6,
    luggageCapacity: 4,
    isActive: true,
    availability: 'AVAILABLE',
    maintenanceStatus: 'CLEAR',
  },
];

async function main() {
  const dbUrl =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL?.trim();

  if (!dbUrl) {
    console.log('[ensure-catalog] DATABASE_URL not set; skipping catalog seed.');
    return;
  }

  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  try {
    const [tripCount, ruleCount, vehicleCount, existingAdminRole] = await Promise.all([
      prisma.standardTrip.count(),
      prisma.fareRule.count({ where: { category: 'SEDAN', isActive: true } }),
      prisma.vehicle.count({ where: { isActive: true } }),
      prisma.role.findUnique({ where: { name: 'ADMIN' } }),
    ]);

    const catalogReady =
      tripCount >= standardTrips.length &&
      ruleCount >= sedanRules.length &&
      vehicleCount > 0 &&
      Boolean(existingAdminRole);

    let role = existingAdminRole;
    if (!catalogReady) {
      role = await prisma.role.upsert({
        where: { name: 'ADMIN' },
        create: { name: 'ADMIN', description: 'Full platform administration' },
        update: { description: 'Full platform administration' },
      });

      const createdPerms = await Promise.all(
        permissions.map((key) => prisma.permission.upsert({ where: { key }, create: { key }, update: {} })),
      );
      await prisma.rolePermission.createMany({
        data: createdPerms.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
        skipDuplicates: true,
      });
    await prisma.rolePermission.createMany({
      data: createdPerms.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
      skipDuplicates: true,
    });

    await prisma.vehicle.updateMany({
      where: { category: 'PREMIUM' },
      data: { isActive: false, availability: 'UNAVAILABLE' },
    });

    for (const v of starterVehicles) {
      await prisma.vehicle.upsert({
        where: { registration: v.registration },
        create: v,
        update: { isActive: true, availability: 'AVAILABLE' },
      });
    }

    await prisma.fareRule.updateMany({
      where: { category: { in: ['SUV', 'PREMIUM'] } },
      data: { isActive: false },
    });

    for (const rule of sedanRules) {
      const existing = await prisma.fareRule.findFirst({
        where: { bookingType: rule.bookingType, category: 'SEDAN' },
      });
      const ruleData = {
        name: rule.name,
        bookingType: rule.bookingType,
        category: 'SEDAN',
        baseFare: 0,
        perKm: 12,
        perMinute: 0,
        hourlyRate: 0,
        waitingPerHour: 0,
        driverAllowance: 0,
        tollEstimate: 0,
        parkingEstimate: 0,
        discountPercent: 0,
        driverCommissionPercent: 20,
        taxPercent: 0,
        cancellationFee: 0,
        minimumFare: 0,
        isActive: true,
      };
      if (existing) {
        await prisma.fareRule.update({ where: { id: existing.id }, data: ruleData });
      } else {
        await prisma.fareRule.create({ data: ruleData });
      }
    }

    for (let i = 0; i < standardTrips.length; i++) {
      const trip = standardTrips[i];
      await prisma.standardTrip.upsert({
        where: { slug: trip.slug },
        create: {
          id: randomUUID(),
          slug: trip.slug,
          name: trip.name,
          pickup: trip.pickup,
          drop: trip.drop,
          bookingType: trip.bookingType,
          category: 'SEDAN',
          sedanFare: trip.sedanFare,
          keywords: trip.keywords,
          isActive: true,
          sortOrder: i + 1,
        },
        update: {
          name: trip.name,
          pickup: trip.pickup,
          drop: trip.drop,
          bookingType: trip.bookingType,
          category: 'SEDAN',
          sedanFare: trip.sedanFare,
          keywords: trip.keywords,
          isActive: true,
          sortOrder: i + 1,
        },
      });
    }

    console.log(`[ensure-catalog] Seeded ${standardTrips.length} standard trips, ${sedanRules.length} Sedan Rs 12/km rules, ${starterVehicles.length} vehicles, and ADMIN permissions.`);
    } else {
      console.log(`[ensure-catalog] Catalog already initialized (${tripCount} trips, ${ruleCount} sedan rules, ${vehicleCount} vehicles).`);
    }

    const adminPhone = process.env.SEED_ADMIN_PHONE?.trim();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
    if (adminPhone && adminPassword && role) {
      const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Platform Administrator';
      const existingAdmin = await prisma.user.findUnique({ where: { phone: adminPhone } });
      const adminHash = existingAdmin?.passwordHash ? null : await argon2.hash(adminPassword);
      const adminUser = await prisma.user.upsert({
        where: { phone: adminPhone },
        create: {
          phone: adminPhone,
          email: 'admin@kathirtravels.in',
          displayName: adminName,
          passwordHash: adminHash ?? (await argon2.hash(adminPassword)),
          city: 'Coimbatore',
          role: 'ADMIN',
        },
        update: {
          displayName: adminName,
          role: 'ADMIN',
          isActive: true,
          email: existingAdmin?.email ?? 'admin@kathirtravels.in',
          ...(existingAdmin?.passwordHash ? {} : { passwordHash: adminHash }),
        },
      });
      await prisma.userRoleBinding.upsert({
        where: { userId_roleId: { userId: adminUser.id, roleId: role.id } },
        create: { userId: adminUser.id, roleId: role.id },
        update: {},
      });
      console.log(`[ensure-catalog] Ensured ADMIN user ${adminUser.id} and role binding.`);
    }

    if (process.env.SEED_DEMO_ACCOUNTS === 'true') {
      const sedan = await prisma.vehicle.findUnique({ where: { registration: 'TN 38 AB 1234' } });
      const sedan2 = await prisma.vehicle.findUnique({ where: { registration: 'TN 38 CD 2345' } });
      const suv = await prisma.vehicle.findUnique({ where: { registration: 'TN 37 CD 5678' } });
      const starterDrivers = [
        { phone: '+919876543212', email: 'driver@kathirtravels.in', displayName: 'Arun Kumar', driverCode: 'DRV-1042', licenseNumber: 'TN38-20190012345', vehicleId: sedan?.id },
        { phone: '+919876543213', email: 'driver2@kathirtravels.in', displayName: 'Karthik Raja', driverCode: 'DRV-1043', licenseNumber: 'TN38-20200054321', vehicleId: sedan2?.id },
        { phone: '+919876543214', email: 'driver3@kathirtravels.in', displayName: 'Senthil Nathan', driverCode: 'DRV-1044', licenseNumber: 'TN37-20180067890', vehicleId: suv?.id },
      ];
      const driverPassword = process.env.SEED_DRIVER_PASSWORD?.trim() || 'Driver@123';
      let driverHash = null;
      for (const drv of starterDrivers) {
        const existing = await prisma.user.findUnique({ where: { phone: drv.phone } });
        if (!existing) {
          if (!driverHash) driverHash = await argon2.hash(driverPassword);
          const driverUser = await prisma.user.create({
            data: {
              phone: drv.phone,
              email: drv.email,
              displayName: drv.displayName,
              passwordHash: driverHash,
              city: 'Coimbatore',
              role: 'DRIVER',
            },
          });
          await prisma.driver.create({
            data: {
              userId: driverUser.id,
              driverCode: drv.driverCode,
              licenseNumber: drv.licenseNumber,
              licenseVerifiedAt: new Date(),
              approval: 'APPROVED',
              isOnline: true,
              vehicleId: drv.vehicleId,
            },
          });
        }
      }
      console.log('[ensure-catalog] Ensured starter demo driver accounts.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('[ensure-catalog] Failed:', error);
  process.exitCode = 1;
});
