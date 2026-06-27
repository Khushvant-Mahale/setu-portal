import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

type Args = {
  name?: string;
  phone?: string;
  email?: string;
  password?: string;
};

function parseArgs(argv: string[]): Args {
  const result: Args = {};

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (!arg.startsWith('--')) {
      continue;
    }

    const [flag, inlineValue] = arg.split('=', 2);
    const value = inlineValue ?? argv[index + 1];

    if (value && !value.startsWith('--') && inlineValue === undefined) {
      index += 1;
    }

    switch (flag) {
      case '--name':
        result.name = value;
        break;
      case '--phone':
        result.phone = value;
        break;
      case '--email':
        result.email = value;
        break;
      case '--password':
        result.password = value;
        break;
      default:
        break;
    }
  }

  return result;
}

function generateSystemEmail(phone: string) {
  return `m${phone}@setu.local`;
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');

  if (digits.length < 10) {
    return undefined;
  }

  return digits.slice(-10);
}

function getStrongPasswordMessage() {
  return 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.';
}

function validateStrongPassword(password: string) {
  if (!password || password.length < 8) {
    return getStrongPasswordMessage();
  }

  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return getStrongPasswordMessage();
  }

  return null;
}

async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

function requireValue(value: string | undefined, message: string) {
  if (!value) {
    throw new Error(message);
  }

  return value;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const name = requireValue(args.name?.trim(), 'Missing required flag: --name');
  const normalizedPhone = normalizePhone(requireValue(args.phone, 'Missing required flag: --phone'));
  const email = args.email?.trim().toLowerCase() || (normalizedPhone ? generateSystemEmail(normalizedPhone) : '');
  const password = requireValue(args.password, 'Missing required flag: --password');

  if (!normalizedPhone) {
    throw new Error('Enter a valid 10-digit mobile number.');
  }

  if (!email) {
    throw new Error('Missing email address.');
  }

  const passwordValidationError = validateStrongPassword(password);
  if (passwordValidationError) {
    throw new Error(passwordValidationError);
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { phone: normalizedPhone }],
    },
    select: {
      id: true,
      email: true,
      phone: true,
    },
  });

  if (existingUser) {
    throw new Error(existingUser.phone === normalizedPhone ? 'An account with this mobile number already exists.' : 'An account with this email already exists.');
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: normalizedPhone,
      role: Role.ADMIN,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  console.log(
    JSON.stringify(
      {
        message: 'Admin user created successfully.',
        user,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unable to create admin user.';
    console.error(message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });