import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type CsvRecord = Record<string, string>;

const DATA_DIR = path.join(process.cwd(), 'data', 'master');
const DISTRICTS_FILE = path.join(DATA_DIR, 'maharashtra-districts.csv');
const TALUKAS_FILE = path.join(DATA_DIR, 'maharashtra-talukas.csv');
const VILLAGES_FILE = path.join(DATA_DIR, 'maharashtra-villages.csv');

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"' && inQuotes && nextChar === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
}

function readCsv(filePath: string) {
  if (!existsSync(filePath)) {
    throw new Error(`Missing master data file: ${filePath}`);
  }

  const content = readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [] as CsvRecord[];
  }

  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return headers.reduce<CsvRecord>((record, header, index) => {
      record[header] = values[index] ?? '';
      return record;
    }, {});
  });
}

function normalizeCode(value: string | undefined) {
  const trimmed = value?.trim() ?? '';
  return trimmed || null;
}

function normalizeText(value: string | undefined) {
  return value?.trim() ?? '';
}

function normalizeOptionalText(value: string | undefined) {
  const trimmed = value?.trim() ?? '';
  return trimmed || null;
}

function parseBoolean(value: string | undefined) {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  if (['true', '1', 'yes', 'y', 'urban'].includes(normalized)) {
    return true;
  }

  if (['false', '0', 'no', 'n', 'rural'].includes(normalized)) {
    return false;
  }

  return null;
}

async function upsertDistrict(row: CsvRecord) {
  const lgdCode = normalizeCode(row.districtCode);
  const nameEn = normalizeText(row.districtNameEn);
  const nameMr = normalizeOptionalText(row.districtNameMr);

  if (!nameEn) {
    throw new Error(`District row is missing districtNameEn: ${JSON.stringify(row)}`);
  }

  const existing = lgdCode
    ? await prisma.masterDistrict.findUnique({ where: { lgdCode } })
    : await prisma.masterDistrict.findFirst({ where: { nameEn: { equals: nameEn, mode: 'insensitive' } } });

  if (existing) {
    await prisma.masterDistrict.update({
      where: {
        id: existing.id,
      },
      data: {
        lgdCode,
        nameEn,
        nameMr,
        isActive: true,
      },
    });
    return existing.id;
  }

  const created = await prisma.masterDistrict.create({
    data: {
      lgdCode,
      nameEn,
      nameMr,
      isActive: true,
    },
  });

  return created.id;
}

async function main() {
  const districtRows = readCsv(DISTRICTS_FILE);
  const talukaRows = readCsv(TALUKAS_FILE);
  const villageRows = readCsv(VILLAGES_FILE);

  const districtIdByCode = new Map<string, string>();
  const talukaIdByCode = new Map<string, string>();

  for (const row of districtRows) {
    const districtId = await upsertDistrict(row);
    const districtCode = normalizeCode(row.districtCode);

    if (districtCode) {
      districtIdByCode.set(districtCode, districtId);
    }
  }

  for (const row of talukaRows) {
    const lgdCode = normalizeCode(row.talukaCode);
    const nameEn = normalizeText(row.talukaNameEn);
    const nameMr = normalizeOptionalText(row.talukaNameMr);
    const districtCode = normalizeCode(row.districtCode);
    const districtId = districtCode ? districtIdByCode.get(districtCode) : null;

    if (!nameEn) {
      throw new Error(`Taluka row is missing talukaNameEn: ${JSON.stringify(row)}`);
    }

    if (!districtId) {
      throw new Error(`Taluka "${nameEn}" references missing districtCode "${districtCode ?? ''}". Import districts first.`);
    }

    const existing = lgdCode
      ? await prisma.masterTaluka.findUnique({ where: { lgdCode } })
      : await prisma.masterTaluka.findFirst({
          where: {
            districtId,
            nameEn: {
              equals: nameEn,
              mode: 'insensitive',
            },
          },
        });

    const taluka = existing
      ? await prisma.masterTaluka.update({
          where: {
            id: existing.id,
          },
          data: {
            lgdCode,
            districtId,
            nameEn,
            nameMr,
            isActive: true,
          },
        })
      : await prisma.masterTaluka.create({
          data: {
            lgdCode,
            districtId,
            nameEn,
            nameMr,
            isActive: true,
          },
        });

    if (lgdCode) {
      talukaIdByCode.set(lgdCode, taluka.id);
    }

  }

  for (const row of villageRows) {
    const lgdCode = normalizeCode(row.villageCode);
    const nameEn = normalizeText(row.villageNameEn);
    const nameMr = normalizeOptionalText(row.villageNameMr);
    const districtCode = normalizeCode(row.districtCode);
    const talukaCode = normalizeCode(row.talukaCode);
    const pincode = normalizeOptionalText(row.pincode);
    const isUrban = parseBoolean(row.isUrban);
    const districtId = districtCode ? districtIdByCode.get(districtCode) : null;
    const talukaId = talukaCode ? talukaIdByCode.get(talukaCode) : null;

    if (!nameEn) {
      throw new Error(`Village row is missing villageNameEn: ${JSON.stringify(row)}`);
    }

    if (!districtId) {
      throw new Error(`Village "${nameEn}" references missing districtCode "${districtCode ?? ''}".`);
    }

    if (!talukaId) {
      throw new Error(`Village "${nameEn}" references missing talukaCode "${talukaCode ?? ''}".`);
    }

    const existing = lgdCode
      ? await prisma.masterVillage.findUnique({ where: { lgdCode } })
      : await prisma.masterVillage.findFirst({
          where: {
            districtId,
            talukaId,
            nameEn: {
              equals: nameEn,
              mode: 'insensitive',
            },
          },
        });

    if (existing) {
      await prisma.masterVillage.update({
        where: {
          id: existing.id,
        },
        data: {
          lgdCode,
          districtId,
          talukaId,
          nameEn,
          nameMr,
          pincode,
          isUrban,
          isActive: true,
        },
      });
    } else {
      await prisma.masterVillage.create({
        data: {
          lgdCode,
          districtId,
          talukaId,
          nameEn,
          nameMr,
          pincode,
          isUrban,
          isActive: true,
        },
      });
    }
  }

  await prisma.masterDataImportLog.create({
    data: {
      source: 'data/master',
      districtCount: districtRows.length,
      talukaCount: talukaRows.length,
      villageCount: villageRows.length,
    },
  });

  console.log(`Maharashtra master data import completed.`);
  console.log(`District rows processed: ${districtRows.length}`);
  console.log(`Taluka rows processed: ${talukaRows.length}`);
  console.log(`Village rows processed: ${villageRows.length}`);
}

main()
  .catch((error) => {
    console.error('Master data import failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
