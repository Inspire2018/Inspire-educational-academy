import { PrismaClient, Role, AuditAction, DayType } from '@prisma/client';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { env } from '../src/config/env';

const pool = new pg.Pool({ connectionString: env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🏫 Seeding Inspire Educational Academy V1...');

  const hashedPassword = await bcrypt.hash('password123', 12);

  // ── Settings ─────────────────────────────────────────
  console.log('Creating Settings...');
  const settingsData = [
    { key: 'InstituteName', value: 'Inspire Educational Academy', group: 'General', description: 'Name of the institute' },
    { key: 'InstituteEmail', value: 'inspireeducationalacademy.mvs@gmail.com', group: 'General', description: 'Contact email' },
    { key: 'InstitutePhone', value: '+91 80 4123 5678', group: 'General', description: 'Contact phone' },
    { key: 'ThemeColor', value: '#4f46e5', group: 'UI', description: 'Primary theme color' },
  ];

  for (const s of settingsData) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: s,
      create: s,
    });
  }

  // ── Academic Year ────────────────────────────────────
  console.log('Creating Academic Year...');
  const ay = await prisma.academicYear.upsert({
    where: { name: '2026-2027' },
    update: {},
    create: {
      name: '2026-2027',
      startDate: new Date('2026-04-01T00:00:00.000Z'),
      endDate: new Date('2027-03-31T23:59:59.999Z'),
      isActive: true,
    }
  });

  const adminHashedPassword = await bcrypt.hash('Inspire@2018', 12);

  // ── Primary Admin ────────────────────────────────────
  console.log('Creating Primary Admin...');
  const admin = await prisma.user.upsert({
    where: { username: 'admin@inspire123' },
    update: {
      password: adminHashedPassword,
      email: 'inspireeducationalacademy.mvs@gmail.com'
    },
    create: {
      username: 'admin@inspire123',
      email: 'inspireeducationalacademy.mvs@gmail.com',
      password: adminHashedPassword,
      role: Role.ADMIN,
    }
  });

  // ── Important National Holidays & School Events ─────
  console.log('Creating Important National Holidays & Events...');
  const calendarEvents = [
    {
      date: new Date('2026-08-15T00:00:00.000Z'),
      dayType: DayType.HOLIDAY,
      title: 'Independence Day',
      description: '79th National Independence Day Celebration',
    },
    {
      date: new Date('2026-09-05T00:00:00.000Z'),
      dayType: DayType.EVENT_DAY,
      title: 'Teachers\' Day',
      description: 'Dr. S. Radhakrishnan Birthday & Teachers Honor',
    },
    {
      date: new Date('2026-10-02T00:00:00.000Z'),
      dayType: DayType.HOLIDAY,
      title: 'Gandhi Jayanti',
      description: 'Mahatma Gandhi Jayanti National Holiday',
    },
    {
      date: new Date('2026-11-14T00:00:00.000Z'),
      dayType: DayType.EVENT_DAY,
      title: 'Children\'s Day & Annual Sports Meet',
      description: 'Annual Sports Event & Cultural Celebrations',
    },
    {
      date: new Date('2026-12-25T00:00:00.000Z'),
      dayType: DayType.HOLIDAY,
      title: 'Christmas Day',
      description: 'Christmas Festival Holiday',
    },
    {
      date: new Date('2027-01-01T00:00:00.000Z'),
      dayType: DayType.HOLIDAY,
      title: 'New Year\'s Day',
      description: 'New Year Holiday',
    },
    {
      date: new Date('2027-01-26T00:00:00.000Z'),
      dayType: DayType.HOLIDAY,
      title: 'Republic Day',
      description: '78th Republic Day Flag Hoisting & Parade',
    },
  ];

  for (const event of calendarEvents) {
    await prisma.academicCalendar.upsert({
      where: { date: event.date },
      create: {
        date: event.date,
        dayType: event.dayType,
        title: event.title,
        description: event.description,
        academicYearId: ay.id,
        createdById: admin.id,
      },
      update: {
        dayType: event.dayType,
        title: event.title,
        description: event.description,
      }
    });
  }

  // ── Audit Log ────────────────────────────────────────
  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      entity: 'User',
      entityId: admin.id,
      action: AuditAction.CREATE,
      newValue: { username: 'admin@inspire123', role: 'ADMIN' },
      ipAddress: '127.0.0.1',
    }
  });

  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║   INSPIRE EDUCATIONAL ACADEMY - V1 READY    ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log('║                                              ║');
  console.log('║   Admin Username : admin@inspire123          ║');
  console.log('║   Admin Password : Inspire@2018               ║');
  console.log('║                                              ║');
  console.log('║   Academic Year  : 2026-2027                 ║');
  console.log('║   Holidays Seeded: 7 National Days/Events    ║');
  console.log('║                                              ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');
  console.log('✅ Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    pool.end();
  });
