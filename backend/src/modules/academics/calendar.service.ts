import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { DayType } from '@prisma/client';

function parseUTCDate(dateInput: string | Date): Date {
  const dateStr = typeof dateInput === 'string' ? dateInput.slice(0, 10) : dateInput.toISOString().slice(0, 10);
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export class CalendarService {
  static async getCalendarEntries(year?: number, month?: number) {
    let startDate: Date;
    let endDate: Date;

    if (year && month) {
      const startStr = `${year}-${String(month).padStart(2, '0')}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const endStr = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      startDate = new Date(`${startStr}T00:00:00.000Z`);
      endDate = new Date(`${endStr}T23:59:59.999Z`);
    } else {
      const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
      startDate = activeYear ? parseUTCDate(activeYear.startDate) : new Date(`${new Date().getFullYear()}-01-01T00:00:00.000Z`);
      endDate = activeYear ? parseUTCDate(activeYear.endDate) : new Date(`${new Date().getFullYear()}-12-31T23:59:59.999Z`);
    }

    return prisma.academicCalendar.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        }
      },
      include: {
        createdBy: {
          select: { username: true, role: true }
        }
      },
      orderBy: { date: 'asc' }
    });
  }

  static async getCalendarDate(dateStr: string) {
    const targetDate = parseUTCDate(dateStr);

    const entry = await prisma.academicCalendar.findUnique({
      where: { date: targetDate }
    });

    return entry || {
      date: targetDate,
      dayType: DayType.INSTRUCTIONAL,
      title: 'Instructional Day',
      description: null
    };
  }

  static async upsertCalendarDate(data: {
    date: string;
    dayType: DayType;
    title?: string;
    description?: string;
  }, adminUserId: string) {
    const { date, dayType, title, description } = data;
    const targetDate = parseUTCDate(date);

    let activeAcademicYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    if (!activeAcademicYear) {
      activeAcademicYear = await prisma.academicYear.findFirst({ orderBy: { startDate: 'desc' } });
    }
    if (!activeAcademicYear) {
      throw new AppError(400, 'VALIDATION_001', 'No active academic year found to associate calendar entries.');
    }

    return prisma.academicCalendar.upsert({
      where: { date: targetDate },
      create: {
        date: targetDate,
        dayType,
        title: title || (dayType === 'HOLIDAY' ? 'Holiday' : dayType === 'EXAM_DAY' ? 'Examination Day' : dayType === 'EVENT_DAY' ? 'Event Day' : 'Instructional Day'),
        description: description || null,
        academicYearId: activeAcademicYear.id,
        createdById: adminUserId
      },
      update: {
        dayType,
        title: title || (dayType === 'HOLIDAY' ? 'Holiday' : dayType === 'EXAM_DAY' ? 'Examination Day' : dayType === 'EVENT_DAY' ? 'Event Day' : 'Instructional Day'),
        description: description || null,
        createdById: adminUserId
      }
    });
  }

  static async getAcademicYears() {
    return prisma.academicYear.findMany({
      orderBy: { startDate: 'desc' }
    });
  }

  static async createAcademicYear(data: { name: string; startDate: string; endDate: string; isActive?: boolean }) {
    if (data.isActive) {
      await prisma.academicYear.updateMany({ data: { isActive: false } });
    }
    return prisma.academicYear.create({
      data: {
        name: data.name,
        startDate: new Date(`${data.startDate}T00:00:00.000Z`),
        endDate: new Date(`${data.endDate}T23:59:59.999Z`),
        isActive: data.isActive ?? false
      }
    });
  }

  static async activateAcademicYear(id: string) {
    await prisma.academicYear.updateMany({ data: { isActive: false } });
    return prisma.academicYear.update({
      where: { id },
      data: { isActive: true }
    });
  }

  static async updateAcademicYear(id: string, data: { name?: string; startDate?: string; endDate?: string; isActive?: boolean }) {
    if (data.isActive) {
      await prisma.academicYear.updateMany({ data: { isActive: false } });
    }
    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.startDate) updateData.startDate = new Date(`${data.startDate.slice(0, 10)}T00:00:00.000Z`);
    if (data.endDate) updateData.endDate = new Date(`${data.endDate.slice(0, 10)}T23:59:59.999Z`);
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.academicYear.update({
      where: { id },
      data: updateData
    });
  }
}
