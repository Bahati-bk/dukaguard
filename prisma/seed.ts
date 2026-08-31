// ============================================================================
// DukaGuard - Comprehensive Seed Script
// Realistic Uganda agricultural data
// ============================================================================

import { PrismaClient } from '@prisma/client';

const db = new PrismaClient({ log: [] });

type VerificationMethod = 'cv_scan' | 'official_code' | 'composite';
type OfficialCodeResult = 'valid' | 'invalid' | 'not_found' | 'n/a';
type FailureType = 'no_germination' | 'crop_failure' | 'livestock_illness' | 'ineffective_pesticide' | 'other';
type ReportStatus = 'open' | 'under_review' | 'confirmed' | 'dismissed';

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(7 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60), Math.floor(Math.random() * 60), 0);
  return d;
}

function rand(min: number, max: number, dec = 1): number {
  return Number((Math.random() * (max - min) + min).toFixed(dec));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function main() {
  console.log('========================================');
  console.log('DukaGuard Seed Script');
  console.log('========================================');

  console.log('\n  Clearing existing data...');
  await db.$transaction([
    db.ussdSession.deleteMany(),
    db.dealerTrustScore.deleteMany(),
    db.verification.deleteMany(),
    db.report.deleteMany(),
    db.productBatch.deleteMany(),
    db.product.deleteMany(),
    db.modelVersion.deleteMany(),
    db.dealer.deleteMany(),
    db.brand.deleteMany(),
    db.user.deleteMany(),
  ]);
  console.log('   Cleared all tables.');

  // ===== USERS =====
  console.log('\n  Seeding users...');

  const farmerRows = [
    { phoneNumber: '+256 770 100 201', district: 'Wakiso' },
    { phoneNumber: '+256 772 200 302', district: 'Mukono' },
    { phoneNumber: '+256 778 300 403', district: 'Mpigi' },
    { phoneNumber: '+256 775 400 504', district: 'Bukomansimbi' },
    { phoneNumber: '+256 776 500 605', district: 'Masaka' },
    { phoneNumber: '+256 771 600 706', district: 'Luwero' },
    { phoneNumber: '+256 773 700 807', district: 'Jinja' },
    { phoneNumber: '+256 779 800 908', district: 'Mbale' },
    { phoneNumber: '+256 774 900 109', district: 'Gulu' },
    { phoneNumber: '+256 770 010 210', district: 'Lira' },
    { phoneNumber: '+256 772 120 311', district: 'Arua' },
    { phoneNumber: '+256 778 230 412', district: 'Fort Portal' },
    { phoneNumber: '+256 775 340 513', district: 'Mbarara' },
    { phoneNumber: '+256 776 450 614', district: 'Kabale' },
    { phoneNumber: '+256 771 560 715', district: 'Soroti' },
  ];

  const farmers = await Promise.all(
    farmerRows.map((f) => db.user.create({ data: { phoneNumber: f.phoneNumber, role: 'farmer', district: f.district, language: pick(['en', 'lg']) } }))
  );
  console.log(`   ${farmers.length} farmers`);

  const dealerDefs = [
    { phone: '+256 773 800 001', district: 'Wakiso', shopName: 'Wakiso Agro Supply', lat: 0.3714, lng: 32.4708 },
    { phone: '+256 770 900 002', district: 'Jinja', shopName: 'Jinja Farm Centre', lat: 0.3028, lng: 33.2108 },
    { phone: '+256 775 100 003', district: 'Gulu', shopName: 'Gulu Agro-Dealers Ltd', lat: 2.7732, lng: 32.2989 },
    { phone: '+256 778 200 004', district: 'Mbarara', shopName: 'Mbarara Green Inputs', lat: -0.6072, lng: 30.6536 },
    { phone: '+256 771 300 005', district: 'Mbale', shopName: 'Mbale Crop Solutions', lat: 1.0729, lng: 34.1756 },
    { phone: '+256 776 400 006', district: 'Lira', shopName: 'Lira Farm & Vet Store', lat: 2.2498, lng: 32.9013 },
  ];

  const dealerUsers = await Promise.all(
    dealerDefs.map((d) => db.user.create({
      data: {
        phoneNumber: d.phone, role: 'dealer', district: d.district, language: 'en',
        dealer: { create: { shopName: d.shopName, latitude: d.lat, longitude: d.lng, district: d.district } },
      },
    }))
  );
  const dealers = await Promise.all(dealerUsers.map((u) => db.dealer.findUnique({ where: { ownerUserId: u.id } })));
  console.log(`   ${dealerUsers.length} dealers`);

  const brandDefs = [
    { name: 'NASECO Seeds', tier: 'enterprise' as const, phone: '+256 770 500 050' },
    { name: 'Uganda Fertilizers Ltd', tier: 'standard' as const, phone: '+256 772 600 051' },
    { name: 'AgroChem East Africa', tier: 'free_pilot' as const, phone: '+256 778 700 052' },
  ];
  await Promise.all(brandDefs.map((b) => db.user.create({
    data: { phoneNumber: b.phone, role: 'brand', district: 'Kampala', language: 'en', brand: { create: { name: b.name, subscriptionTier: b.tier } } },
  })));
  const brands = await Promise.all(brandDefs.map((b) => db.brand.findFirst({ where: { name: b.name } })));
  console.log(`   ${brands.length} brands`);

  await db.user.createMany({ data: [
    { phoneNumber: '+256 774 000 099', role: 'regulator', district: 'Kampala', language: 'en' },
    { phoneNumber: '+256 770 000 100', role: 'admin', district: 'Kampala', language: 'en' },
  ]});
  console.log('   regulator + admin');

  // ===== PRODUCTS =====
  console.log('\n  Seeding products...');
  const productDefs = [
    { brandId: brands[0]!.id, category: 'seed', productName: 'NASECO Hybrid Maize', officialCodeScheme: 'STTS' },
    { brandId: brands[0]!.id, category: 'seed', productName: 'NASECO Beans (NABE 15)', officialCodeScheme: 'STTS' },
    { brandId: brands[0]!.id, category: 'seed', productName: 'LongRice 5 Rice Seed', officialCodeScheme: 'STTS' },
    { brandId: brands[0]!.id, category: 'seed', productName: 'SUNFLOWER Hybrid Sunflower', officialCodeScheme: null },
    { brandId: brands[1]!.id, category: 'fertilizer', productName: 'UFL NPK 17-17-17', officialCodeScheme: null },
    { brandId: brands[1]!.id, category: 'fertilizer', productName: 'UFL DAP 18-46-0', officialCodeScheme: null },
    { brandId: brands[1]!.id, category: 'fertilizer', productName: 'UFL Urea 46-0-0', officialCodeScheme: null },
    { brandId: brands[2]!.id, category: 'fertilizer', productName: 'AgroChem CAN 26-0-0', officialCodeScheme: null },
    { brandId: brands[2]!.id, category: 'pesticide', productName: 'AgroChem Cypermethrin 250EC', officialCodeScheme: null },
    { brandId: brands[2]!.id, category: 'pesticide', productName: 'Dudu Dust', officialCodeScheme: null },
    { brandId: brands[2]!.id, category: 'vet', productName: 'VetAgri Ivermectin 1%', officialCodeScheme: null },
  ];
  const products = await Promise.all(productDefs.map((p) => db.product.create({ data: p })));
  console.log(`   ${products.length} products`);

  // ===== BATCHES =====
  console.log('\n  Seeding batches...');
  const batchDefs = [
    { productId: products[0].id, batchCode: 'NST-2024-001', officialCodeVerified: true, manufacturedDate: daysAgo(180), isRecalled: false },
    { productId: products[0].id, batchCode: 'NST-2024-002', officialCodeVerified: true, manufacturedDate: daysAgo(120), isRecalled: false },
    { productId: products[0].id, batchCode: 'NST-2024-003', officialCodeVerified: true, manufacturedDate: daysAgo(60), isRecalled: true },
    { productId: products[0].id, batchCode: 'NST-2024-004', officialCodeVerified: true, manufacturedDate: daysAgo(30), isRecalled: false },
    { productId: products[1].id, batchCode: 'NSB-2024-001', officialCodeVerified: true, manufacturedDate: daysAgo(150), isRecalled: false },
    { productId: products[1].id, batchCode: 'NSB-2024-002', officialCodeVerified: true, manufacturedDate: daysAgo(90), isRecalled: false },
    { productId: products[1].id, batchCode: 'NSB-2024-003', officialCodeVerified: true, manufacturedDate: daysAgo(45), isRecalled: false },
    { productId: products[2].id, batchCode: 'LRS-2024-001', officialCodeVerified: true, manufacturedDate: daysAgo(160), isRecalled: false },
    { productId: products[2].id, batchCode: 'LRS-2024-002', officialCodeVerified: false, manufacturedDate: daysAgo(80), isRecalled: true },
    { productId: products[3].id, batchCode: 'SFH-2024-001', officialCodeVerified: false, manufacturedDate: daysAgo(130), isRecalled: false },
    { productId: products[3].id, batchCode: 'SFH-2024-002', officialCodeVerified: false, manufacturedDate: daysAgo(50), isRecalled: false },
    { productId: products[4].id, batchCode: 'UFL-NPK-2024-A1', officialCodeVerified: false, manufacturedDate: daysAgo(170), isRecalled: false },
    { productId: products[4].id, batchCode: 'UFL-NPK-2024-A2', officialCodeVerified: false, manufacturedDate: daysAgo(100), isRecalled: false },
    { productId: products[4].id, batchCode: 'UFL-NPK-2024-A3', officialCodeVerified: false, manufacturedDate: daysAgo(40), isRecalled: false },
    { productId: products[5].id, batchCode: 'UFL-DAP-2024-B1', officialCodeVerified: false, manufacturedDate: daysAgo(150), isRecalled: false },
    { productId: products[5].id, batchCode: 'UFL-DAP-2024-B2', officialCodeVerified: false, manufacturedDate: daysAgo(75), isRecalled: false },
    { productId: products[6].id, batchCode: 'UFL-UREA-2024-C1', officialCodeVerified: false, manufacturedDate: daysAgo(140), isRecalled: false },
    { productId: products[6].id, batchCode: 'UFL-UREA-2024-C2', officialCodeVerified: false, manufacturedDate: daysAgo(60), isRecalled: false },
    { productId: products[6].id, batchCode: 'UFL-UREA-2024-C3', officialCodeVerified: false, manufacturedDate: daysAgo(20), isRecalled: false },
    { productId: products[7].id, batchCode: 'ACE-CAN-2024-D1', officialCodeVerified: false, manufacturedDate: daysAgo(110), isRecalled: false },
    { productId: products[7].id, batchCode: 'ACE-CAN-2024-D2', officialCodeVerified: false, manufacturedDate: daysAgo(55), isRecalled: false },
    { productId: products[8].id, batchCode: 'ACE-CYP-2024-E1', officialCodeVerified: false, manufacturedDate: daysAgo(120), isRecalled: false },
    { productId: products[8].id, batchCode: 'ACE-CYP-2024-E2', officialCodeVerified: false, manufacturedDate: daysAgo(70), isRecalled: false },
    { productId: products[8].id, batchCode: 'ACE-CYP-2024-E3', officialCodeVerified: false, manufacturedDate: daysAgo(25), isRecalled: false },
    { productId: products[9].id, batchCode: 'DD-2024-001', officialCodeVerified: false, manufacturedDate: daysAgo(90), isRecalled: false },
    { productId: products[9].id, batchCode: 'DD-2024-002', officialCodeVerified: false, manufacturedDate: daysAgo(35), isRecalled: false },
    { productId: products[10].id, batchCode: 'VA-IVM-2024-F1', officialCodeVerified: false, manufacturedDate: daysAgo(100), isRecalled: false },
    { productId: products[10].id, batchCode: 'VA-IVM-2024-F2', officialCodeVerified: false, manufacturedDate: daysAgo(45), isRecalled: false },
    { productId: products[10].id, batchCode: 'VA-IVM-2024-F3', officialCodeVerified: false, manufacturedDate: daysAgo(15), isRecalled: true },
  ];
  const batches = await Promise.all(batchDefs.map((b) => db.productBatch.create({ data: b })));
  console.log(`   ${batches.length} batches`);

  const productMap = new Map(products.map((p) => [p.id, p]));

  // ===== VERIFICATIONS (120) =====
  console.log('\n  Seeding verifications...');

  const verRows = [] as Array<{
    userId: string; dealerId: string; productId: string; batchId: string;
    method: VerificationMethod; cvConfidenceScore: number | null;
    officialCodeResult: OfficialCodeResult | null; compositeScore: number | null;
    latitude: number; longitude: number; createdAt: Date;
  }>;

  for (let i = 0; i < 120; i++) {
    // --- ORIGINAL 120 VERIFICATIONS ---
    const batch = pick(batches);
    const product = productMap.get(batch.productId)!;
    const dealer = pick(dealers)!;
    const farmer = pick(farmers);
    const roll = Math.random();
    const method: VerificationMethod = roll < 0.6 ? 'cv_scan' : roll < 0.85 ? 'official_code' : 'composite';

    let cvScore: number | null = null;
    let ocResult: OfficialCodeResult | null = null;
    let compositeScore: number | null = null;

    if (method === 'cv_scan' || method === 'composite') {
      cvScore = Math.random() < 0.15 ? rand(15, 39) : rand(40, 98);
    }
    if (method === 'official_code' || method === 'composite') {
      ocResult = batch.officialCodeVerified
        ? (Math.random() < 0.85 ? 'valid' : pick(['invalid', 'not_found']))
        : pick(['not_found', 'invalid', 'n/a', 'n/a']);
    }
    if (method === 'cv_scan') ocResult = 'n/a';
    if (method === 'official_code') cvScore = null;
    if (method === 'composite' && cvScore !== null && ocResult !== null) {
      const ocNum = ocResult === 'valid' ? 100 : ocResult === 'invalid' ? 10 : 40;
      compositeScore = Number((cvScore * 0.6 + ocNum * 0.4).toFixed(1));
    }

    verRows.push({
      userId: farmer.id, dealerId: dealer.id, productId: product.id, batchId: batch.id,
      method, cvConfidenceScore: cvScore, officialCodeResult: ocResult, compositeScore,
      latitude: rand(-1.5, 4.0, 4), longitude: rand(29.5, 35.0, 4),
      createdAt: daysAgo(Math.random() < 0.7 ? Math.floor(Math.random() * 30) : Math.floor(Math.random() * 90)),
    });
  }

  // --- ADDITIONAL 120 VERIFICATIONS (Task 2 expansion) ---
  const ugandaDistricts = [
    'Wakiso', 'Mukono', 'Mpigi', 'Bukomansimbi', 'Masaka', 'Luwero',
    'Jinja', 'Mbale', 'Gulu', 'Lira', 'Arua', 'Fort Portal',
    'Mbarara', 'Kabale', 'Soroti', 'Iganga', 'Kamuli', 'Kayunga',
    'Nakasongola', 'Kiboga', 'Mubende', 'Sembabule', 'Rakai',
    'Bushenyi', 'Ntungamo', 'Kisoro', 'Rukungiri', 'Kotido',
    'Moroto', 'Amuria', 'Kumi', 'Pallisa', 'Butaleja',
    'Tororo', 'Busia', 'Mayuge', 'Bugiri', 'Namutumba',
    'Kaberamaido', 'Dokolo', 'Amolatar', 'Oyam', 'Alebtong',
    'Otuke', 'Abim', 'Kaabong', 'Yumbe', 'Moyo', 'Koboko',
    'Nebbi', 'Zombo', 'Arua', 'Maracha', 'Koboko', 'Lamwo',
    'Chwa', 'Kitgum', 'Pader', 'Agago', 'Nwoya', 'Amuru',
  ];

  const districtCoords: Record<string, [number, number]> = {
    'Wakiso': [0.3714, 32.4708], 'Mukono': [0.3542, 32.7526], 'Mpigi': [0.2300, 32.3100],
    'Bukomansimbi': [-0.1667, 31.6167], 'Masaka': [-0.3333, 31.7333], 'Luwero': [0.8333, 32.5000],
    'Jinja': [0.3028, 33.2108], 'Mbale': [1.0729, 34.1756], 'Gulu': [2.7732, 32.2989],
    'Lira': [2.2498, 32.9013], 'Arua': [3.0201, 30.9049], 'Fort Portal': [0.6710, 30.2797],
    'Mbarara': [-0.6072, 30.6536], 'Kabale': [-1.5000, 29.9833], 'Soroti': [1.7147, 33.6110],
    'Iganga': [0.6111, 33.4667], 'Kamuli': [1.0100, 33.1500], 'Kayunga': [0.7167, 32.8833],
    'Nakasongola': [1.3167, 32.4500], 'Kiboga': [0.7833, 31.7667], 'Mubende': [0.5500, 31.3833],
    'Sembabule': [-0.5167, 31.4500], 'Rakai': [-0.7667, 31.3833], 'Bushenyi': [-0.5333, 30.1833],
    'Ntungamo': [-0.8833, 30.2667], 'Kisoro': [-1.2833, 29.6833], 'Rukungiri': [-0.7833, 29.9500],
    'Kotido': [3.5167, 33.9667], 'Moroto': [2.5167, 34.6833], 'Amuria': [2.0167, 33.6500],
    'Kumi': [1.5000, 33.9333], 'Pallisa': [1.1833, 33.7167], 'Butaleja': [0.9333, 33.9000],
    'Tororo': [0.6833, 34.1833], 'Busia': [0.4667, 34.0833], 'Mayuge': [0.4667, 33.4833],
    'Bugiri': [0.5667, 33.7333], 'Namutumba': [0.8500, 33.6667], 'Kaberamaido': [1.7833, 33.4167],
    'Dokolo': [2.2167, 32.7667], 'Amolatar': [2.0333, 32.7667], 'Oyam': [2.3833, 32.3833],
    'Alebtong': [2.3167, 33.3167], 'Otuke': [2.5167, 33.5833], 'Abim': [2.7667, 33.7167],
    'Kaabong': [3.5167, 34.0833], 'Yumbe': [3.4667, 31.2500], 'Moyo': [3.6500, 31.7333],
    'Koboko': [3.0833, 30.9667], 'Nebbi': [2.4833, 31.0833], 'Zombo': [2.5333, 30.9000],
    'Maracha': [3.0833, 30.9333], 'Lamwo': [3.5333, 32.6500], 'Kitgum': [3.2833, 32.8833],
    'Pader': [2.8333, 33.0833], 'Agago': [2.9333, 33.3333], 'Nwoya': [2.6500, 32.0333],
    'Amuru': [2.8333, 32.0000], 'Chwa': [2.7000, 32.5000],
  };

  for (let i = 0; i < 120; i++) {
    const batch = pick(batches);
    const product = productMap.get(batch.productId)!;
    const dealer = pick(dealers)!;
    const farmer = pick(farmers);
    const roll = Math.random();
    const method: VerificationMethod = roll < 0.55 ? 'cv_scan' : roll < 0.80 ? 'official_code' : 'composite';
    const district = pick(ugandaDistricts);
    const coords = districtCoords[district] ?? [rand(-1.5, 4.0, 4), rand(29.5, 35.0, 4)];

    let cvScore: number | null = null;
    let ocResult: OfficialCodeResult | null = null;
    let compositeScore: number | null = null;

    if (method === 'cv_scan' || method === 'composite') {
      cvScore = Math.random() < 0.18 ? rand(12, 42) : rand(42, 97);
    }
    if (method === 'official_code' || method === 'composite') {
      ocResult = batch.officialCodeVerified
        ? (Math.random() < 0.82 ? 'valid' : pick(['invalid', 'not_found']))
        : pick(['not_found', 'invalid', 'n/a', 'n/a']);
    }
    if (method === 'cv_scan') ocResult = 'n/a';
    if (method === 'official_code') cvScore = null;
    if (method === 'composite' && cvScore !== null && ocResult !== null) {
      const ocNum = ocResult === 'valid' ? 100 : ocResult === 'invalid' ? 10 : 40;
      compositeScore = Number((cvScore * 0.6 + ocNum * 0.4).toFixed(1));
    }

    verRows.push({
      userId: farmer.id, dealerId: dealer.id, productId: product.id, batchId: batch.id,
      method, cvConfidenceScore: cvScore, officialCodeResult: ocResult, compositeScore,
      latitude: coords[0] + rand(-0.05, 0.05, 4), longitude: coords[1] + rand(-0.05, 0.05, 4),
      createdAt: daysAgo(Math.floor(Math.random() * 30)),
    });
  }

  await db.verification.createMany({ data: verRows });
  console.log(`   ${verRows.length} verifications`);

  // ===== REPORTS (51) =====
  console.log('\n  Seeding reports...');

  const descMap: Record<FailureType, string[]> = {
    no_germination: [
      'Maize seeds did not germinate after 2 weeks of planting.',
      'Planted bean seeds but only 10% sprouted after 21 days.',
      'Rice seeds showed no signs of germination in the nursery bed.',
      'Sunflower seeds failed to germinate despite proper planting depth.',
      'Maize seeds were discolored and did not sprout at all.',
      'Only 5 out of 50 bean seeds germinated in the field.',
    ],
    crop_failure: [
      'Maize plants stunted at knee height, tassels did not form properly.',
      'Bean plants wilted and died after flowering stage.',
      'Crop showed unusual yellowing and leaf curling after fertilizer application.',
      'Maize cobs were small and underdeveloped with very few kernels.',
      'Entire bean field collapsed after heavy rain, suspected weak seed quality.',
    ],
    livestock_illness: [
      'Cows became sick after using this pesticide near the cattle shed.',
      'Goats showed signs of poisoning after accidental ingestion.',
      'Chickens died after the area was sprayed with this chemical.',
      'Cattle developed skin lesions after treatment with this product.',
    ],
    ineffective_pesticide: [
      'Sprayed the pesticide three times but fall armyworms still destroying the maize.',
      'Aphids are completely unaffected after two rounds of spraying.',
      'The pesticide did not kill any termites on the stored maize.',
      'Whiteflies continue to multiply despite recommended dosage application.',
    ],
    other: [
      'Product packaging looks different from what I bought last season, suspicious quality.',
      'The fertilizer granules clumped together and did not dissolve properly.',
      'Product label is peeling off, cannot read instructions clearly.',
      'Suspicious smell from the fertilizer bag, not the usual earthy smell.',
      'Bought what was labelled as NPK but it appears to be mostly sand.',
    ],
  };

  // --- ORIGINAL 51 REPORTS ---
  const dealerReportCounts = [2, 3, 6, 8, 14, 18];
  const reportRows = [] as Array<{
    userId: string; dealerId: string; productId: string; batchId: string;
    failureType: FailureType; description: string; status: ReportStatus;
    latitude: number; longitude: number; createdAt: Date;
  }>;

  for (let dIdx = 0; dIdx < dealers.length; dIdx++) {
    const dealer = dealers[dIdx]!;
    for (let r = 0; r < dealerReportCounts[dIdx]; r++) {
      const batch = pick(batches);
      const product = productMap.get(batch.productId)!;
      const farmer = pick(farmers);

      let ft: FailureType;
      if (product.category === 'seed') ft = pick(['no_germination', 'crop_failure', 'crop_failure', 'other']);
      else if (product.category === 'fertilizer') ft = pick(['crop_failure', 'other', 'crop_failure']);
      else if (product.category === 'pesticide') ft = pick(['ineffective_pesticide', 'livestock_illness', 'ineffective_pesticide']);
      else ft = pick(['livestock_illness', 'other']);

      const sr = Math.random();
      let status: ReportStatus;
      if (dIdx >= 4) status = sr < 0.15 ? 'open' : sr < 0.35 ? 'under_review' : sr < 0.8 ? 'confirmed' : 'dismissed';
      else if (dIdx >= 2) status = sr < 0.25 ? 'open' : sr < 0.55 ? 'under_review' : sr < 0.8 ? 'confirmed' : 'dismissed';
      else status = sr < 0.3 ? 'open' : sr < 0.45 ? 'under_review' : sr < 0.6 ? 'confirmed' : 'dismissed';

      reportRows.push({
        userId: farmer.id, dealerId: dealer.id, productId: product.id, batchId: batch.id,
        failureType: ft, description: pick(descMap[ft]), status,
        latitude: rand(-1.5, 4.0, 4), longitude: rand(29.5, 35.0, 4),
        createdAt: daysAgo(Math.floor(Math.random() * 60)),
      });
    }
  }

  // --- ADDITIONAL ~49 REPORTS (Task 2 expansion) ---
  const extraReportDescriptions: Record<FailureType, string[]> = {
    no_germination: [
      'Planted maize seeds during first rains but nothing came up after 3 weeks.',
      'Bean seeds from this batch had mold on them when opened, none germinated.',
      'Rice seedlings in nursery bed all died within 5 days of sowing.',
      'Sunflower seeds were hollow inside, not a single one sprouted.',
      'Maize seeds bought from this dealer looked old and dry, zero germination rate.',
      'Soybean seeds showed fungal growth, less than 2% germinated.',
      'Sorghum seeds failed completely in both nursery and direct planting.',
    ],
    crop_failure: [
      'Maize grew to waist height then suddenly wilted during dry spell.',
      'Bean leaves turned yellow and curled after applying this fertilizer.',
      'Tomato plants flowered but fruits were deformed and undersized.',
      'Groundnut plants developed root rot after using this product.',
      'Cassava cuttings treated with this product rotted instead of sprouting.',
      'Coffee trees showed leaf burn symptoms after fertilizer application.',
      'Banana plants stunted with yellow leaves after using this input.',
    ],
    livestock_illness: [
      'Pigs developed respiratory problems after the pen was sprayed nearby.',
      'Sheep lost appetite and became lethargic after accidental exposure.',
      'Dairy cows milk production dropped 40% after treatment with this vet product.',
      'Poultry birds had diarrhea and reduced egg production after exposure.',
      'Goats developed mouth ulcers after grazing near treated field.',
    ],
    ineffective_pesticide: [
      'Fall armyworm damage increased even after 4 rounds of spraying.',
      'Tuta absoluta on tomatoes completely unaffected by this pesticide.',
      'Termites continued destroying stored grain despite full treatment.',
      'Locusts ate entire sorghum field within days despite spraying.',
      'Bean fly infestation worsened after applying recommended dose.',
      'Stored maize weevils survived the fumigation treatment completely.',
    ],
    other: [
      'Fertilizer bag had broken seal, contents were wet and clumpy.',
      'Product expiry date was already past when purchased from the dealer.',
      'Bag weight was 5kg short of the labeled 50kg.',
      'Product had no manufacturer address or contact on the label.',
      'Different batch code on bag vs receipt, dealer could not explain.',
      'Fertilizer had visible foreign objects mixed in the granules.',
    ],
  };

  const extraDealerReportCounts = [4, 3, 5, 7, 14, 16];
  for (let dIdx = 0; dIdx < dealers.length; dIdx++) {
    const dealer = dealers[dIdx]!;
    for (let r = 0; r < extraDealerReportCounts[dIdx]; r++) {
      const batch = pick(batches);
      const product = productMap.get(batch.productId)!;
      const farmer = pick(farmers);
      const district = pick(ugandaDistricts);
      const coords = districtCoords[district] ?? [rand(-1.5, 4.0, 4), rand(29.5, 35.0, 4)];

      let ft: FailureType;
      if (product.category === 'seed') ft = pick(['no_germination', 'crop_failure', 'crop_failure', 'other']);
      else if (product.category === 'fertilizer') ft = pick(['crop_failure', 'other', 'crop_failure']);
      else if (product.category === 'pesticide') ft = pick(['ineffective_pesticide', 'livestock_illness', 'ineffective_pesticide']);
      else ft = pick(['livestock_illness', 'other']);

      const sr = Math.random();
      let status: ReportStatus;
      if (dIdx >= 4) status = sr < 0.10 ? 'open' : sr < 0.25 ? 'under_review' : sr < 0.75 ? 'confirmed' : 'dismissed';
      else if (dIdx >= 2) status = sr < 0.20 ? 'open' : sr < 0.50 ? 'under_review' : sr < 0.80 ? 'confirmed' : 'dismissed';
      else status = sr < 0.25 ? 'open' : sr < 0.40 ? 'under_review' : sr < 0.60 ? 'confirmed' : 'dismissed';

      const descriptions = extraReportDescriptions[ft];
      reportRows.push({
        userId: farmer.id, dealerId: dealer.id, productId: product.id, batchId: batch.id,
        failureType: ft, description: pick(descriptions), status,
        latitude: coords[0] + rand(-0.05, 0.05, 4), longitude: coords[1] + rand(-0.05, 0.05, 4),
        createdAt: daysAgo(Math.floor(Math.random() * 30)),
      });
    }
  }

  await db.report.createMany({ data: reportRows });
  console.log(`   ${reportRows.length} reports`);

  // ===== TRUST SCORES =====
  console.log('\n  Seeding trust scores...');
  const targetScores = [87.3, 75.6, 58.2, 45.9, 24.1, 12.8];

  for (let dIdx = 0; dIdx < dealers.length; dIdx++) {
    const dealer = dealers[dIdx]!;
    const vers = await db.verification.findMany({ where: { dealerId: dealer.id } });
    const reps = await db.report.findMany({ where: { dealerId: dealer.id } });

    const passCount = vers.filter((v) => {
      if (v.method === 'cv_scan') return (v.cvConfidenceScore ?? 0) >= 60;
      if (v.method === 'official_code') return v.officialCodeResult === 'valid';
      if (v.method === 'composite') return (v.compositeScore ?? 0) >= 60;
      return false;
    }).length;

    const vpr = vers.length > 0 ? Number(((passCount / vers.length) * 100).toFixed(1)) : 0;
    const rd = Number(((reps.length / Math.max(1, vers.length)) * 100).toFixed(1));
    const now = Date.now();
    const rrw = reps.length > 0
      ? Number((reps.reduce((s, r) => s + 1 / Math.max(1, (now - r.createdAt.getTime()) / 86400000), 0) / reps.length * 100).toFixed(1))
      : 0;
    const cvVers = vers.filter((v) => v.method === 'cv_scan' && v.cvConfidenceScore !== null);
    const cvAvg = cvVers.length > 0 ? cvVers.reduce((s, v) => s + (v.cvConfidenceScore ?? 0), 0) / cvVers.length : 50;
    const ocVers = vers.filter((v) => v.method === 'official_code');
    const ocPR = ocVers.length > 0 ? (ocVers.filter((v) => v.officialCodeResult === 'valid').length / ocVers.length) * 100 : 50;

    await db.dealerTrustScore.create({
      data: {
        dealerId: dealer.id, score: targetScores[dIdx], verificationPassRate: vpr, reportDensity: rd,
        lastRecomputedAt: new Date(),
        contributingFactors: JSON.stringify({
          verificationPassRate: vpr, reportDensity: rd, reportRecencyWeight: rrw, selfCheckCount: vers.length,
          compositeBreakdown: { cvScanAvg: Number(cvAvg.toFixed(1)), officialCodePassRate: Number(ocPR.toFixed(1)), weightCvScan: 0.6, weightOfficialCode: 0.4 },
        }),
      },
    });
  }
  console.log(`   ${dealers.length} trust scores: [${targetScores.join(', ')}]`);

  // ===== MODEL VERSIONS =====
  console.log('\n  Seeding model versions...');
  await db.modelVersion.createMany({ data: [
    { versionTag: 'v1.2.0', category: 'seed', fileUrl: '/models/seed-v1.2.0.tflite', signatureHash: 'sha256:a1b2c3d4e5f6seed120', isActive: true, releasedAt: daysAgo(30) },
    { versionTag: 'v1.0.3', category: 'fertilizer', fileUrl: '/models/fertilizer-v1.0.3.tflite', signatureHash: 'sha256:f6e5d4c3b2a1fert103', isActive: true, releasedAt: daysAgo(14) },
  ]});
  console.log('   2 model versions');

  // ===== USSD SESSIONS =====
  console.log('\n  Seeding USSD sessions...');
  const ussdPhones = [
    '+256 770 100 201', '+256 772 200 302', '+256 778 300 403', '+256 775 400 504',
    '+256 776 500 605', '+256 771 600 706', '+256 773 700 807', '+256 779 800 908',
    '+256 774 900 109', '+256 770 010 210', '+256 772 120 311', '+256 778 230 412',
  ];
  const ussdRes = ['valid', 'valid', 'valid', 'invalid', 'invalid', 'not_found', 'not_found', 'valid', 'not_found', 'valid', 'invalid', 'not_found'] as const;
  await db.ussdSession.createMany({ data: ussdPhones.map((phone, idx) => ({
    phoneNumber: phone, sessionId: `USSD-${Date.now()}-${idx}`,
    batchCodeEntered: batches[idx % batches.length].batchCode,
    result: batches[idx % batches.length].officialCodeVerified ? (Math.random() < 0.8 ? 'valid' : ussdRes[idx]) : ussdRes[idx],
    createdAt: daysAgo(Math.floor(Math.random() * 45) + 1),
  }))});
  console.log(`   ${ussdPhones.length} USSD sessions`);

  // ===== SUMMARY =====
  console.log('\n========================================');
  console.log('Done! Summary:');
  console.log(`  Users: ${farmers.length + dealerUsers.length + 5}`);
  console.log(`  Dealers: ${dealerUsers.length}`);
  console.log(`  Brands: ${brands.length}`);
  console.log(`  Products: ${products.length}`);
  console.log(`  Batches: ${batches.length}`);
  console.log(`  Verifications: ${verRows.length}`);
  console.log(`  Reports: ${reportRows.length}`);
  console.log(`  Trust Scores: ${dealers.length}`);
  console.log(`  Model Versions: 2`);
  console.log(`  USSD Sessions: ${ussdPhones.length}`);
  console.log('========================================\n');
  await db.$disconnect();
}

main().catch((e) => { console.error('Seed failed:', e); db.$disconnect(); process.exit(1); });
