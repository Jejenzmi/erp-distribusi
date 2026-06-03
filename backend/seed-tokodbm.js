/**
 * Seed produk dari tokodbm.com ke database ERP Distribution
 * Run: node seed-tokodbm.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const PRODUCTS_RAW = [
  // Bayi & Balita — Botol Bayi
  { name: "BOTOL PP SP ROUND 120 ML GURITA",           code: "DBM-BTL-001", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 23300,  unit: "PCS" },
  { name: "STANDART SHAPED 60 ML PINK",                code: "DBM-BTL-002", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 27700,  unit: "PCS" },
  { name: "STANDART SHAPED 60 ML BLUE",                code: "DBM-BTL-003", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 27700,  unit: "PCS" },
  { name: "PP WIDE NECK BOTTLE 140 ML PINK",           code: "DBM-BTL-004", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 47500,  unit: "PCS" },
  { name: "SHAPED BOTTLE 2 OZ",                        code: "DBM-BTL-005", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 31700,  unit: "PCS" },
  { name: "ROUND BOTTLE W/ REG. NIPPLE 8 PLANE Blue",  code: "DBM-BTL-006", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 28400,  unit: "PCS" },
  { name: "BOTOL DELUXE BINATANG 4 OZ",                code: "DBM-BTL-007", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 34300,  unit: "PCS" },
  { name: "SUPER DELUXE W/HANDLE 8 OZ",                code: "DBM-BTL-008", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 41600,  unit: "PCS" },
  { name: "WEANING BOTTLE W SPOON 5 OZ PINK",          code: "DBM-BTL-009", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 27700,  unit: "PCS" },
  { name: "ROUND BOTTLE W/ REG. NIPPLE 4 ROBOT Pink",  code: "DBM-BTL-010", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 27100,  unit: "PCS" },
  { name: "BOTOL STANDART ROUND 4 OZ",                 code: "DBM-BTL-011", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 27700,  unit: "PCS" },
  { name: "SUPER DLX W/ HANDLE 4 OZ",                  code: "DBM-BTL-012", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 40300,  unit: "PCS" },
  { name: "BOTOL STANDART ROUND 8 OZ",                 code: "DBM-BTL-013", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 29000,  unit: "PCS" },
  { name: "PP HQ BOTTLE 250 ML PINK",                  code: "DBM-BTL-014", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 40300,  unit: "PCS" },
  { name: "WEANING BOTTLE W SPOON 9 OZ PINK",          code: "DBM-BTL-015", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 29000,  unit: "PCS" },
  { name: "WEANING BOTTLE W SPOON 9 OZ BLUE",          code: "DBM-BTL-016", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 29000,  unit: "PCS" },
  { name: "PP HQ BOTTLE 140 ML",                       code: "DBM-BTL-017", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 38900,  unit: "PCS" },
  { name: "Huki Btl PP BP Character A 120ml Spongebob",code: "DBM-BTL-018", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "Huki",         price: 35900,  unit: "BTL" },
  { name: "Botol PP SP Round 120ml SO Spongebob",      code: "DBM-BTL-019", cat: "Botol Bayi",          family: "Bayi & Balita",    brand: "",             price: 22700,  unit: "BTL" },

  // Bayi & Balita — Dot & Empeng
  { name: "DOT SILICONE S / 288",                      code: "DBM-DOT-001", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 12600,  unit: "PCS" },
  { name: "DOT SILICONE M / 288",                      code: "DBM-DOT-002", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 12600,  unit: "PCS" },
  { name: "DOT SILICONE L / 288",                      code: "DBM-DOT-003", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 12600,  unit: "PCS" },
  { name: "REG. SILICONE NIPPLE ISI 1 - S",            code: "DBM-DOT-004", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 11400,  unit: "PCS" },
  { name: "REG. SILICONE NIPPLE ISI 1 - M",            code: "DBM-DOT-005", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 11400,  unit: "PCS" },
  { name: "REG. SILICONE NIPPLE ISI 1 - L",            code: "DBM-DOT-006", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 11400,  unit: "PCS" },
  { name: "EMPENG HUKI SILICONE",                      code: "DBM-DOT-007", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "Huki",         price: 20400,  unit: "PCS" },
  { name: "EMPENG DELUXE BLISTER",                     code: "DBM-DOT-008", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 33600,  unit: "PCS" },
  { name: "DOT SILICONE ORTHO 3'S (S)",                code: "DBM-DOT-009", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 30900,  unit: "PCS" },
  { name: "DOT SILICONE ORTHO 3'S (M)",                code: "DBM-DOT-010", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 30900,  unit: "PCS" },
  { name: "DOT SILICONE ORTHO 3'S (L)",                code: "DBM-DOT-011", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 30900,  unit: "PCS" },
  { name: "DOT SILICONE ORTHO BOX 2'S (S)",            code: "DBM-DOT-012", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 23900,  unit: "PCS" },
  { name: "DOT SILICONE ORTHO BOX 2'S (L)",            code: "DBM-DOT-013", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 23900,  unit: "PCS" },
  { name: "DOT SILICONE REG JAR 18'S (S)",             code: "DBM-DOT-014", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 108100, unit: "PCS" },
  { name: "DOT SILICONE REG JAR 18'S (M)",             code: "DBM-DOT-015", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 108100, unit: "PCS" },
  { name: "DOT SILICONE REG JAR 18'S (L)",             code: "DBM-DOT-016", cat: "Dot & Empeng",        family: "Bayi & Balita",    brand: "",             price: 108100, unit: "PCS" },

  // Bayi & Balita — Cotton Buds
  { name: "COTTON BUD ZAK 50'S",                       code: "DBM-CB-001",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 3000,   unit: "PCS" },
  { name: "COTTON BUD POT EF 50 S",                    code: "DBM-CB-002",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 5300,   unit: "PCS" },
  { name: "COTTON BUD ZAK EF 100 S",                   code: "DBM-CB-003",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 5700,   unit: "PCS" },
  { name: "COTTON BUD ZAK EF 100'S",                   code: "DBM-CB-004",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 5800,   unit: "PCS" },
  { name: "COTTON BUD ZAK 100'S",                      code: "DBM-CB-005",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 5200,   unit: "PCS" },
  { name: "COTTON BUD ZAK 100 S",                      code: "DBM-CB-006",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 5000,   unit: "PCS" },
  { name: "COTTON BUD ZAK EF 150 S",                   code: "DBM-CB-007",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 7700,   unit: "PCS" },
  { name: "COTTON BUD POT 80 S",                       code: "DBM-CB-008",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 7300,   unit: "PCS" },
  { name: "COTTON BUD POT 100 S",                      code: "DBM-CB-009",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 8200,   unit: "PCS" },
  { name: "COTTON BUD BOX 100 S",                      code: "DBM-CB-010",  cat: "Cotton Buds",         family: "Bayi & Balita",    brand: "",             price: 10400,  unit: "PCS" },

  // Bayi & Balita — Baby Care
  { name: "LIQUID CLEANSER TRAVEL PACK 100 ML",        code: "DBM-BC-001",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 4500,   unit: "PCS" },
  { name: "LIQUID CLEANSER POUCH 200 ML",              code: "DBM-BC-002",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 9000,   unit: "PCS" },
  { name: "LIQUID CLEANSER POUCH 450 ML",              code: "DBM-BC-003",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 23040,  unit: "PCS" },
  { name: "LIQUID CLEANSER BOTTLE 700 ML",             code: "DBM-BC-004",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 51600,  unit: "PCS" },
  { name: "BOTTLE AND NIPPLE BRUSH",                   code: "DBM-BC-005",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 33000,  unit: "PCS" },
  { name: "ROTARY BOTTLE & NIPPLE BRUSH W/SPONGE",     code: "DBM-BC-006",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 33000,  unit: "PCS" },
  { name: "INFANT TOOTHBRUSH",                         code: "DBM-BC-007",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 19800,  unit: "PCS" },
  { name: "KINDEREN BABY BALSAM TUBE 12 G",            code: "DBM-BC-008",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 28500,  unit: "PCS" },
  { name: "KINDEREN DIAPER RASH TUBE 20 G",            code: "DBM-BC-009",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 52300,  unit: "PCS" },
  { name: "MINYAK KAYU PUTIH HUKI 30 ML",              code: "DBM-BC-010",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "Huki",         price: 13500,  unit: "PCS" },
  { name: "Training With Straw 240 ML",                code: "DBM-BC-011",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 76300,  unit: "PCS" },
  { name: "Spoon and Fork Set",                        code: "DBM-BC-012",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 38300,  unit: "PCS" },
  { name: "Bowl Suction",                              code: "DBM-BC-013",  cat: "Baby Care",           family: "Bayi & Balita",    brand: "",             price: 53300,  unit: "PCS" },

  // Bumbu & Penyedap — Bumbu Nasi Goreng
  { name: "KOKITA BUMBU NASI GORENG MILD 250 GR",      code: "DBM-BNG-001", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 26460,  unit: "PCS" },
  { name: "BUMBU NASI GORENG E MILD 250",              code: "DBM-BNG-002", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "",             price: 26460,  unit: "PCS" },
  { name: "BUMBU NASI GORENG PEDAS 250 GR",            code: "DBM-BNG-003", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "",             price: 27720,  unit: "PCS" },
  { name: "BUMBU NASI GORENG SEDAP 250 GR",            code: "DBM-BNG-004", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "",             price: 25200,  unit: "PCS" },
  { name: "KOKITA BUMBU NASI GORENG E.MILD 60GR",      code: "DBM-BNG-005", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 7200,   unit: "SACHET" },
  { name: "KOKITA BUMBU NASI GORENG MILD 60 GR",       code: "DBM-BNG-006", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 7200,   unit: "SACHET" },
  { name: "KOKITA BUMBU NASI GORENG SEDAP 60 GR",      code: "DBM-BNG-007", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 7200,   unit: "PCS" },
  { name: "BUMBU NASI GORENG PEDAS 60 GR",             code: "DBM-BNG-008", cat: "Bumbu Nasi Goreng",   family: "Bumbu & Penyedap", brand: "",             price: 7300,   unit: "SACHET" },

  // Bumbu & Penyedap — Bumbu Inti
  { name: "KOKITA BUMBU INTI A 350 GR",                code: "DBM-BI-001",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 37620,  unit: "PCS" },
  { name: "KOKITA BUMBU INTI B 350 GR",                code: "DBM-BI-002",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 37620,  unit: "PCS" },
  { name: "KOKITA BUMBU INTI C 350 GR",                code: "DBM-BI-003",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 37620,  unit: "PCS" },
  { name: "KOKITA BUMBU INTI D 350 GR",                code: "DBM-BI-004",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 37620,  unit: "PCS" },
  { name: "KOKITA BUMBU INTI A 50 GR",                 code: "DBM-BI-005",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 7000,   unit: "PCS" },
  { name: "KOKITA BUMBU INTI B 50 GR",                 code: "DBM-BI-006",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 7000,   unit: "PCS" },
  { name: "KOKITA BUMBU INTI C 50 GR",                 code: "DBM-BI-007",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 7000,   unit: "PCS" },
  { name: "KOKITA BUMBU INTI D 50 GR",                 code: "DBM-BI-008",  cat: "Bumbu Inti",          family: "Bumbu & Penyedap", brand: "Kokita",       price: 7000,   unit: "PCS" },

  // Bumbu & Penyedap — Bumbu Masak
  { name: "BUMBU NASI KUNING 350 GR",                  code: "DBM-BM-001",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "Kokita",       price: 33000,  unit: "BTL" },
  { name: "BUMBU NASI KUNING 60 GR",                   code: "DBM-BM-002",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "Kokita",       price: 6840,   unit: "SACHET" },
  { name: "BUMBU RENDANG 350 GR",                      code: "DBM-BM-003",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "Kokita",       price: 39600,  unit: "BTL" },
  { name: "BUMBU RENDANG PADANG 250 GR",               code: "DBM-BM-004",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "",             price: 28200,  unit: "PCS" },
  { name: "BUMBU RENDANG PADANG 60 GR",                code: "DBM-BM-005",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "",             price: 6840,   unit: "SACHET" },
  { name: "BUMBU MIE GORENG 350 GR",                   code: "DBM-BM-006",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "Kokita",       price: 38400,  unit: "PCS" },
  { name: "BUMBU AYAM GORENG 350 GR",                  code: "DBM-BM-007",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "Kokita",       price: 23300,  unit: "PCS" },
  { name: "BUMBU AYAM GORENG 60 GR",                   code: "DBM-BM-008",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "Kokita",       price: 6240,   unit: "PCS" },
  { name: "BUMBU SOTO AYAM 350 GR",                    code: "DBM-BM-009",  cat: "Bumbu Masak",         family: "Bumbu & Penyedap", brand: "Kokita",       price: 30000,  unit: "PCS" },

  // Kecap, Sambal & Saos
  { name: "KECAP MANIS KOKITA 140 ML",                 code: "DBM-KSS-001", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 8580,   unit: "PCS" },
  { name: "KECAP SAMBAL HOT 225 GR",                   code: "DBM-KSS-002", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 25200,  unit: "PCS" },
  { name: "KECAP SAMBAL HOT 400 GR",                   code: "DBM-KSS-003", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 33390,  unit: "PCS" },
  { name: "SAMBAL BAJAK MILD 250 GR",                  code: "DBM-KSS-004", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 25200,  unit: "PCS" },
  { name: "SAMBAL BAJAK PEDAS 250 GR",                 code: "DBM-KSS-005", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 26400,  unit: "PCS" },
  { name: "SAMBAL BALADO 350 GR",                      code: "DBM-KSS-006", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 29000,  unit: "PCS" },
  { name: "SAMBAL BALADO 60 GR",                       code: "DBM-KSS-007", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 6400,   unit: "PCS" },
  { name: "SAMBAL CABE PEDAS 400 GR",                  code: "DBM-KSS-008", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 5900,   unit: "PCS" },
  { name: "SAMBAL GILA 200 GR",                        code: "DBM-KSS-009", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 45700,  unit: "PCS" },
  { name: "SAMBAL RAWIT BAWANG 200 GR",                code: "DBM-KSS-010", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 27600,  unit: "PCS" },
  { name: "SAMBAL TERASI 200 GR",                      code: "DBM-KSS-011", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 19800,  unit: "PCS" },
  { name: "SAMBAL TERASI 15 GR X 10",                  code: "DBM-KSS-012", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 16200,  unit: "PCS" },
  { name: "SAMBAL BANGKOK 400 GR",                     code: "DBM-KSS-013", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 26400,  unit: "PCS" },
  { name: "SAUS CABE 400 GR",                          code: "DBM-KSS-014", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 13800,  unit: "PCS" },
  { name: "SAOS TOMAT 400 GR",                         code: "DBM-KSS-015", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 11900,  unit: "PCS" },
  { name: "TAUCO MANIS 250 GR",                        code: "DBM-KSS-016", cat: "Kecap Sambal Saos",   family: "Bumbu & Penyedap", brand: "Kokita",       price: 21000,  unit: "PCS" },

  // Family Choice
  { name: "BUMBU KARI FAM CHOICE",                     code: "DBM-FC-001",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },
  { name: "BUMBU AYAM GORENG FAM CHOICE",              code: "DBM-FC-002",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },
  { name: "BUMBU OPOR AYAM FAM CHOICE",                code: "DBM-FC-003",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },
  { name: "BUMBU SOTO AYAM FAM CHOICE",                code: "DBM-FC-004",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },
  { name: "BUMBU RENDANG PADANG FAM CHOICE",           code: "DBM-FC-005",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },
  { name: "BUMBU NASI KUNING FAM CHOICE",              code: "DBM-FC-006",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },
  { name: "BUMBU SOP BUNTUT FAM CHOICE",               code: "DBM-FC-007",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },
  { name: "BUMBU NASI GORENG FAM CHOICE",              code: "DBM-FC-008",  cat: "Family Choice",       family: "Bumbu & Penyedap", brand: "Family Choice",price: 29000,  unit: "PCS" },

  // Tauco
  { name: "KOKITA TAUCO 250 GR",                       code: "DBM-TC-001",  cat: "Tauco",               family: "Bumbu & Penyedap", brand: "Kokita",       price: 13600,  unit: "PCS" },
  { name: "KOKITA TAUCO 400 GR",                       code: "DBM-TC-002",  cat: "Tauco",               family: "Bumbu & Penyedap", brand: "Kokita",       price: 17600,  unit: "PCS" },
  { name: "TAUCO ASIN 350 GR",                         code: "DBM-TC-003",  cat: "Tauco",               family: "Bumbu & Penyedap", brand: "Kokita",       price: 19200,  unit: "PCS" },
  { name: "TAUCO MANIS 400 GR",                        code: "DBM-TC-004",  cat: "Tauco",               family: "Bumbu & Penyedap", brand: "Kokita",       price: 17600,  unit: "PCS" },

  // Minyak Goreng
  { name: "NATUREL CANOLA 1 L",                        code: "DBM-MNY-001", cat: "Minyak Goreng",       family: "Bumbu & Penyedap", brand: "Naturel",      price: 32500,  unit: "PCS" },
  { name: "NATUREL CANOLA 2 L",                        code: "DBM-MNY-002", cat: "Minyak Goreng",       family: "Bumbu & Penyedap", brand: "Naturel",      price: 59500,  unit: "PCS" },
  { name: "NATUREL PREMIUM 1 L",                       code: "DBM-MNY-003", cat: "Minyak Goreng",       family: "Bumbu & Penyedap", brand: "Naturel",      price: 37000,  unit: "PCS" },
  { name: "NATUREL PREMIUM 2 L",                       code: "DBM-MNY-004", cat: "Minyak Goreng",       family: "Bumbu & Penyedap", brand: "Naturel",      price: 67500,  unit: "PCS" },
  { name: "NATUREL SUNFLOWER 1 L",                     code: "DBM-MNY-005", cat: "Minyak Goreng",       family: "Bumbu & Penyedap", brand: "Naturel",      price: 35500,  unit: "PCS" },
  { name: "NATUREL SUNFLOWER 2 L",                     code: "DBM-MNY-006", cat: "Minyak Goreng",       family: "Bumbu & Penyedap", brand: "Naturel",      price: 64000,  unit: "PCS" },

  // Kecantikan — Shampoo
  { name: "MYLEA INTENSIVE HAIR SHAMPOO 200 ML",       code: "DBM-SHM-001", cat: "Shampoo Conditioner",  family: "Kecantikan",      brand: "Mylea",        price: 54000,  unit: "PCS" },
  { name: "MYLEA H.SHAMPOO ANTI DANDRUFF 200ML",       code: "DBM-SHM-002", cat: "Shampoo Conditioner",  family: "Kecantikan",      brand: "Mylea",        price: 54000,  unit: "PCS" },
  { name: "MYLEA ANTI DANDRUFF SHM 100 ML",            code: "DBM-SHM-003", cat: "Shampoo Conditioner",  family: "Kecantikan",      brand: "Mylea",        price: 33000,  unit: "PCS" },
  { name: "NR ARNIKA SHAMPOO 200 ML",                  code: "DBM-SHM-004", cat: "Shampoo Conditioner",  family: "Kecantikan",      brand: "NR",           price: 57000,  unit: "PCS" },
  { name: "NR PROTEIN SHAMPO 200 ML",                  code: "DBM-SHM-005", cat: "Shampoo Conditioner",  family: "Kecantikan",      brand: "NR",           price: 49200,  unit: "PCS" },
  { name: "NR EI SHAMPOO 200 ML",                      code: "DBM-SHM-006", cat: "Shampoo Conditioner",  family: "Kecantikan",      brand: "NR",           price: 44100,  unit: "PCS" },
  { name: "NR CITRONE SHAMPOO 200 ML",                 code: "DBM-SHM-007", cat: "Shampoo Conditioner",  family: "Kecantikan",      brand: "NR",           price: 44100,  unit: "PCS" },

  // Kecantikan — Perawatan Rambut
  { name: "MYLEA INTENSIVE HAIR TONIC 200 ML",         code: "DBM-HR-001",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "Mylea",        price: 57600,  unit: "PCS" },
  { name: "MYLEA GINSENG HAIR TONIC 200 ML",           code: "DBM-HR-002",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "Mylea",        price: 57600,  unit: "PCS" },
  { name: "MYLEA ANTI DANDRUFF H.TONIC 100 ML",        code: "DBM-HR-003",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "Mylea",        price: 34800,  unit: "PCS" },
  { name: "MYLEA ANTI DANDRUFF H.TONIC 200 ML",        code: "DBM-HR-004",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "Mylea",        price: 57600,  unit: "PCS" },
  { name: "Mylea Intensive Daily Instant Hair Mask 150ML", code: "DBM-HR-005", cat: "Perawatan Rambut", family: "Kecantikan",       brand: "Mylea",        price: 39000,  unit: "PCS" },
  { name: "NR HAIR TONIC 200 ML",                      code: "DBM-HR-006",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "NR",           price: 79800,  unit: "PCS" },
  { name: "NR REAKTIVE TONIC 200 ML",                  code: "DBM-HR-007",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "NR",           price: 86640,  unit: "PCS" },
  { name: "NR DAM CARE 500 GR",                        code: "DBM-HR-008",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "NR",           price: 104400, unit: "PCS" },
  { name: "Hair Sense CS. 1.0 Natural Black",           code: "DBM-HR-009",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "Hair Sense",   price: 31950,  unit: "PCS" },
  { name: "Hair Sense CS. 1.1 Bluish Black",            code: "DBM-HR-010",  cat: "Perawatan Rambut",    family: "Kecantikan",       brand: "Hair Sense",   price: 31950,  unit: "PCS" },

  // Kecantikan — Perawatan Wajah & Kulit
  { name: "HEEL-SOFT CREAM TUBE 50 G",                 code: "DBM-PK-001",  cat: "Perawatan Kulit",     family: "Kecantikan",       brand: "Ikapharmindo", price: 44100,  unit: "PCS" },
  { name: "WHITE-NENG TUBE 10 G",                      code: "DBM-PK-002",  cat: "Perawatan Wajah",     family: "Kecantikan",       brand: "Ikapharmindo", price: 35600,  unit: "PCS" },
  { name: "VERILE FACIAL WASH TUBE 40 ML",             code: "DBM-PK-003",  cat: "Perawatan Wajah",     family: "Kecantikan",       brand: "Ikapharmindo", price: 16900,  unit: "PCS" },
  { name: "VERILE ACNE GEL TUBE 10 G",                 code: "DBM-PK-004",  cat: "Perawatan Wajah",     family: "Kecantikan",       brand: "Ikapharmindo", price: 17500,  unit: "PCS" },
  { name: "PROBIO-C SPRAY 50 ML",                      code: "DBM-PK-005",  cat: "Perawatan Kulit",     family: "Kecantikan",       brand: "Ikapharmindo", price: 68600,  unit: "PCS" },
  { name: "PROBIO-C 10 ML",                            code: "DBM-PK-006",  cat: "Perawatan Kulit",     family: "Kecantikan",       brand: "Ikapharmindo", price: 66000,  unit: "PCS" },
  { name: "BELUNA DAILY FEMININE CARE",                code: "DBM-PK-007",  cat: "Perawatan Kewanitaan",family: "Kecantikan",        brand: "",             price: 23100,  unit: "PCS" },

  // Kesehatan — Antiseptik
  { name: "RIVANOL 0,1% 100 ML",                       code: "DBM-ANT-001", cat: "Antiseptik",          family: "Kesehatan",        brand: "Ikapharmindo", price: 7100,   unit: "PCS" },
  { name: "RIVANOL 0,1% 200 ML",                       code: "DBM-ANT-002", cat: "Antiseptik",          family: "Kesehatan",        brand: "Ikapharmindo", price: 11900,  unit: "PCS" },
  { name: "Alkohol 70% 100 mL",                        code: "DBM-ANT-003", cat: "Antiseptik",          family: "Kesehatan",        brand: "",             price: 19008,  unit: "PCS" },
  { name: "Alkohol 70% cool 100 mL",                   code: "DBM-ANT-004", cat: "Antiseptik",          family: "Kesehatan",        brand: "",             price: 14520,  unit: "PCS" },
  { name: "Alkohol 70% fresh 100 mL",                  code: "DBM-ANT-005", cat: "Antiseptik",          family: "Kesehatan",        brand: "",             price: 14520,  unit: "PCS" },
  { name: "Alkohol 70% 500 mL",                        code: "DBM-ANT-006", cat: "Antiseptik",          family: "Kesehatan",        brand: "",             price: 71280,  unit: "PCS" },
  { name: "Saniz Hand Sanitizer 60ml",                 code: "DBM-ANT-007", cat: "Antiseptik",          family: "Kesehatan",        brand: "Saniz",        price: 11900,  unit: "PCS" },
  { name: "Saniz Hand Sanitizer 500ml",                code: "DBM-ANT-008", cat: "Antiseptik",          family: "Kesehatan",        brand: "Saniz",        price: 72600,  unit: "PCS" },
  { name: "Octedine Gel 10 Gr",                        code: "DBM-ANT-009", cat: "Antiseptik",          family: "Kesehatan",        brand: "Ikapharmindo", price: 39600,  unit: "PCS" },
  { name: "Octedine Spray 50 ML",                      code: "DBM-ANT-010", cat: "Antiseptik",          family: "Kesehatan",        brand: "Ikapharmindo", price: 55450,  unit: "PCS" },
  { name: "Octedine 200 mL",                           code: "DBM-ANT-011", cat: "Antiseptik",          family: "Kesehatan",        brand: "Ikapharmindo", price: 132000, unit: "PCS" },

  // Kesehatan — Minyak Gosok
  { name: "GANDAPURA 30 ML",                           code: "DBM-MG-001",  cat: "Minyak Gosok",        family: "Kesehatan",        brand: "Ikapharmindo", price: 11900,  unit: "PCS" },
  { name: "GANDAPURA 60 ML",                           code: "DBM-MG-002",  cat: "Minyak Gosok",        family: "Kesehatan",        brand: "Ikapharmindo", price: 17850,  unit: "PCS" },
  { name: "GANDAPURA 100 ML",                          code: "DBM-MG-003",  cat: "Minyak Gosok",        family: "Kesehatan",        brand: "Ikapharmindo", price: 26400,  unit: "PCS" },
  { name: "MINYAK KAYU PUTIH DAUN 60 ML",              code: "DBM-MG-004",  cat: "Minyak Gosok",        family: "Kesehatan",        brand: "Ikapharmindo", price: 29700,  unit: "PCS" },
  { name: "MINYAK KAYU PUTIH RO 10ML",                code: "DBM-MG-005",  cat: "Minyak Gosok",        family: "Kesehatan",        brand: "Ikapharmindo", price: 11700,  unit: "PCS" },
  { name: "MINYAK ANGIN A.THERAPY RO 5 ML",            code: "DBM-MG-006",  cat: "Minyak Gosok",        family: "Kesehatan",        brand: "Ikapharmindo", price: 9800,   unit: "PCS" },
  { name: "MINYAK ANGIN A.THERAPY RO 10 ML",           code: "DBM-MG-007",  cat: "Minyak Gosok",        family: "Kesehatan",        brand: "Ikapharmindo", price: 16300,  unit: "PCS" },

  // Kesehatan — Perawatan Kesehatan
  { name: "SALICYL TALK 80 GR",                        code: "DBM-PH-001",  cat: "Perawatan Kesehatan", family: "Kesehatan",        brand: "Ikapharmindo", price: 14300,  unit: "PCS" },
  { name: "SALICYL TALK MENTOL 80 GR",                 code: "DBM-PH-002",  cat: "Perawatan Kesehatan", family: "Kesehatan",        brand: "Ikapharmindo", price: 16650,  unit: "PCS" },
  { name: "VITAL EAR OIL",                             code: "DBM-PH-003",  cat: "Perawatan Kesehatan", family: "Kesehatan",        brand: "Ikapharmindo", price: 20100,  unit: "PCS" },
  { name: "IKASARIAWAN 120 ML",                        code: "DBM-PH-004",  cat: "Perawatan Kesehatan", family: "Kesehatan",        brand: "Ikapharmindo", price: 15500,  unit: "PCS" },

  // Kesehatan — Suplemen
  { name: "BIOLYSIN EMULSION",                         code: "DBM-SUP-001", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 23100,  unit: "PCS" },
  { name: "BIOLYSIN DRAGEE",                           code: "DBM-SUP-002", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 46200,  unit: "PCS" },
  { name: "BIOLYSIN KIDS ORANGE",                      code: "DBM-SUP-003", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 15200,  unit: "PCS" },
  { name: "BIOLYSIN KIDS STRAWBERRY",                  code: "DBM-SUP-004", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 15200,  unit: "PCS" },
  { name: "BIOLYSIN KIDS BLACKCURRANT",                code: "DBM-SUP-005", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 15200,  unit: "PCS" },
  { name: "BIOLYSIN KIDS SACHET",                      code: "DBM-SUP-006", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 21800,  unit: "PCS" },
  { name: "STARVIT SIRUP HERBAL",                      code: "DBM-SUP-007", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 31700,  unit: "PCS" },
  { name: "FISHQUA SOFTGEL @30",                       code: "DBM-SUP-008", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 89800,  unit: "PCS" },
  { name: "FRUIT 18 JR @30",                           code: "DBM-SUP-009", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 130700, unit: "PCS" },
  { name: "FRUIT 18 JR @60",                           code: "DBM-SUP-010", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 217800, unit: "PCS" },
  { name: "VEGEBLEND 21 JR @30",                       code: "DBM-SUP-011", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 130700, unit: "PCS" },
  { name: "VEGEBLEND 21 JR @60",                       code: "DBM-SUP-012", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 217800, unit: "PCS" },
  { name: "OMEPROS SOFT CAPSULE @30",                  code: "DBM-SUP-013", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 151800, unit: "PCS" },
  { name: "OMEPROS SOFT CAPSULE @60",                  code: "DBM-SUP-014", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 277200, unit: "PCS" },
  { name: "JOINT HERBAL CAPLET @30",                   code: "DBM-SUP-015", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 81800,  unit: "PCS" },
  { name: "PROSTAKUR",                                 code: "DBM-SUP-016", cat: "Suplemen Kesehatan",  family: "Kesehatan",        brand: "Ikapharmindo", price: 141000, unit: "PCS" },

  // Kesehatan — Obat OTC
  { name: "OBH IKA 100 ml",                            code: "DBM-OTC-001", cat: "Obat OTC",            family: "Kesehatan",        brand: "Ikapharmindo", price: 14520,  unit: "PCS" },
  { name: "OBH IKA 200 ml",                            code: "DBM-OTC-002", cat: "Obat OTC",            family: "Kesehatan",        brand: "Ikapharmindo", price: 23100,  unit: "PCS" },
  { name: "OBHdryl 100 ml",                            code: "DBM-OTC-003", cat: "Obat OTC",            family: "Kesehatan",        brand: "Ikapharmindo", price: 15444,  unit: "PCS" },
];

const FAMILIES = [
  { code: "FAM-BBB", name: "Bayi & Balita" },
  { code: "FAM-BMP", name: "Bumbu & Penyedap" },
  { code: "FAM-KCT", name: "Kecantikan" },
  { code: "FAM-KSH", name: "Kesehatan" },
  { code: "FAM-MKN", name: "Makanan" },
  { code: "FAM-MNM", name: "Minuman" },
];

const CATEGORIES_DEF = [
  { code: "CAT-BTL", name: "Botol Bayi",          family: "Bayi & Balita" },
  { code: "CAT-DOT", name: "Dot & Empeng",         family: "Bayi & Balita" },
  { code: "CAT-CB",  name: "Cotton Buds",          family: "Bayi & Balita" },
  { code: "CAT-BC",  name: "Baby Care",            family: "Bayi & Balita" },
  { code: "CAT-BNG", name: "Bumbu Nasi Goreng",    family: "Bumbu & Penyedap" },
  { code: "CAT-BI",  name: "Bumbu Inti",           family: "Bumbu & Penyedap" },
  { code: "CAT-BM",  name: "Bumbu Masak",          family: "Bumbu & Penyedap" },
  { code: "CAT-KSS", name: "Kecap Sambal Saos",    family: "Bumbu & Penyedap" },
  { code: "CAT-FC",  name: "Family Choice",         family: "Bumbu & Penyedap" },
  { code: "CAT-TC",  name: "Tauco",                family: "Bumbu & Penyedap" },
  { code: "CAT-MNY", name: "Minyak Goreng",        family: "Bumbu & Penyedap" },
  { code: "CAT-SHM", name: "Shampoo Conditioner",  family: "Kecantikan" },
  { code: "CAT-HR",  name: "Perawatan Rambut",     family: "Kecantikan" },
  { code: "CAT-PW",  name: "Perawatan Wajah",      family: "Kecantikan" },
  { code: "CAT-PK",  name: "Perawatan Kulit",      family: "Kecantikan" },
  { code: "CAT-PKW", name: "Perawatan Kewanitaan", family: "Kecantikan" },
  { code: "CAT-ANT", name: "Antiseptik",           family: "Kesehatan" },
  { code: "CAT-MG",  name: "Minyak Gosok",         family: "Kesehatan" },
  { code: "CAT-PH",  name: "Perawatan Kesehatan",  family: "Kesehatan" },
  { code: "CAT-SUP", name: "Suplemen Kesehatan",   family: "Kesehatan" },
  { code: "CAT-OTC", name: "Obat OTC",             family: "Kesehatan" },
];

const BRANDS_DEF = [
  { code: "BRD-HUK", name: "Huki",          description: "Produk bayi Huki" },
  { code: "BRD-KOK", name: "Kokita",        description: "Bumbu masak Kokita" },
  { code: "BRD-NR",  name: "NR",            description: "Perawatan rambut NR" },
  { code: "BRD-MYL", name: "Mylea",         description: "Perawatan rambut Mylea" },
  { code: "BRD-HS",  name: "Hair Sense",    description: "Pewarna rambut Hair Sense" },
  { code: "BRD-SNZ", name: "Saniz",         description: "Hand sanitizer Saniz" },
  { code: "BRD-IKA", name: "Ikapharmindo",  description: "Produk farmasi Ikapharmindo" },
  { code: "BRD-NAT", name: "Naturel",       description: "Minyak goreng Naturel" },
  { code: "BRD-FC",  name: "Family Choice", description: "Bumbu Family Choice" },
];

const UOM_DEF = [
  { code: "PCS",    name: "Pieces",    type: "PIECE",  isBaseUnit: true  },
  { code: "BTL",    name: "Botol",     type: "PIECE",  isBaseUnit: false },
  { code: "FLS",    name: "Flakon",    type: "PIECE",  isBaseUnit: false },
  { code: "SACHET", name: "Sachet",    type: "PIECE",  isBaseUnit: false },
  { code: "DUS",    name: "Dus",       type: "PIECE",  isBaseUnit: false },
  { code: "KTN",    name: "Karton",    type: "PIECE",  isBaseUnit: false },
  { code: "KG",     name: "Kilogram",  type: "WEIGHT", isBaseUnit: false },
  { code: "GR",     name: "Gram",      type: "WEIGHT", isBaseUnit: false },
  { code: "LTR",    name: "Liter",     type: "VOLUME", isBaseUnit: false },
  { code: "ML",     name: "Mililiter", type: "VOLUME", isBaseUnit: false },
];

async function main() {
  console.log('🚀 Seeding produk tokodbm.com...\n');

  // 1. UoM
  console.log('📏 Unit of Measure...');
  const uomMap = {};
  for (const u of UOM_DEF) {
    const uom = await prisma.unitOfMeasure.upsert({
      where: { code: u.code },
      update: { name: u.name },
      create: { code: u.code, name: u.name, type: u.type, isBaseUnit: u.isBaseUnit },
    });
    uomMap[u.code] = uom.id;
    process.stdout.write('.');
  }
  console.log(' ✅');

  // 2. Brands
  console.log('🏷️  Brand...');
  const brandMap = {};
  for (const b of BRANDS_DEF) {
    const brand = await prisma.brand.upsert({
      where: { code: b.code },
      update: { name: b.name },
      create: { code: b.code, name: b.name, description: b.description, isActive: true },
    });
    brandMap[b.name] = brand.id;
    process.stdout.write('.');
  }
  console.log(' ✅');

  // 3. Product Families
  console.log('📁 Product Family...');
  const familyMap = {};
  for (const f of FAMILIES) {
    const family = await prisma.productFamily.upsert({
      where: { code: f.code },
      update: { name: f.name },
      create: { code: f.code, name: f.name, isActive: true },
    });
    familyMap[f.name] = family.id;
    process.stdout.write('.');
  }
  console.log(' ✅');

  // 4. Product Categories
  console.log('📂 Product Category...');
  const catMap = {};
  for (const c of CATEGORIES_DEF) {
    const familyId = familyMap[c.family];
    if (!familyId) { console.log(`  ⚠️  Family tidak ada: ${c.family}`); continue; }
    const cat = await prisma.productCategory.upsert({
      where: { code: c.code },
      update: { name: c.name },
      create: { code: c.code, name: c.name, familyId, isActive: true },
    });
    catMap[c.name] = cat.id;
    process.stdout.write('.');
  }
  console.log(' ✅');

  // 5. Products
  console.log('\n📦 Produk...');
  let created = 0, skipped = 0;
  const pcsUomId = uomMap['PCS'];

  for (const p of PRODUCTS_RAW) {
    const catId = catMap[p.cat];
    const uomId = uomMap[p.unit] || pcsUomId;
    const brandId = p.brand ? brandMap[p.brand] : null;

    if (!catId) {
      console.log(`\n  ⚠️  Kategori tidak ditemukan: "${p.cat}" (${p.name})`);
      skipped++;
      continue;
    }

    try {
      await prisma.product.upsert({
        where: { code: p.code },
        update: {
          name: p.name,
          standardCost: p.price,
          listPrice: Math.round(p.price * 1.15),
          baseUoMId: uomId,
          brandId: brandId,
          categoryId: catId,
          status: 'ACTIVE',
        },
        create: {
          code: p.code,
          name: p.name,
          standardCost: p.price,
          listPrice: Math.round(p.price * 1.15),
          baseUoMId: uomId,
          brandId: brandId,
          categoryId: catId,
          status: 'ACTIVE',
          taxRate: 0.11,
          minStockAlert: 10,
          isBatchTracked: false,
          isSerialTracked: false,
          isExpiryTracked: false,
        },
      });
      created++;
      process.stdout.write('.');
    } catch (e) {
      console.log(`\n  ❌ Error: ${p.name} — ${e.message}`);
      skipped++;
    }
  }

  console.log(`\n\n✅ Selesai!`);
  console.log(`   Produk berhasil : ${created}`);
  console.log(`   Dilewati/error  : ${skipped}`);
  console.log(`   Total           : ${PRODUCTS_RAW.length}`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
