"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const adapter_pg_1 = require("@prisma/adapter-pg");
const pg_1 = __importDefault(require("pg"));
const env_1 = require("../src/config/env");
const pool = new pg_1.default.Pool({ connectionString: env_1.env.DATABASE_URL });
const adapter = new adapter_pg_1.PrismaPg(pool);
const prisma = new client_1.PrismaClient({ adapter });
async function main() {
    console.log('Clearing database...');
    await prisma.fee.deleteMany();
    await prisma.marks.deleteMany();
    await prisma.studentAttendance.deleteMany();
    await prisma.timetable.deleteMany();
    await prisma.studentEnrollment.deleteMany();
    await prisma.classTeacher.deleteMany();
    await prisma.teacherSubject.deleteMany();
    await prisma.classSubject.deleteMany();
    await prisma.section.deleteMany();
    await prisma.class.deleteMany();
    await prisma.subject.deleteMany();
    await prisma.studentProfile.deleteMany();
    await prisma.parentProfile.deleteMany();
    await prisma.teacherProfile.deleteMany();
    await prisma.academicYear.deleteMany();
    await prisma.school.deleteMany();
    await prisma.user.deleteMany();
    const hashedPassword = await bcrypt_1.default.hash('password123', 10);
    console.log('Creating School...');
    const school = await prisma.school.create({
        data: {
            name: 'Global International School',
            address: '123 Education Lane, Knowledge City',
            contactEmail: 'info@globalschool.edu',
            contactPhone: '+1-555-0198'
        }
    });
    console.log('Creating Academic Year...');
    const academicYear = await prisma.academicYear.create({
        data: {
            schoolId: school.id,
            year: '2023-2024',
            startDate: new Date('2023-04-01'),
            endDate: new Date('2024-03-31'),
            isActive: true
        }
    });
    console.log('Creating Admins...');
    await prisma.user.create({
        data: { email: 'superadmin@school.edu', password: hashedPassword, role: client_1.Role.SUPER_ADMIN, schoolId: school.id }
    });
    await prisma.user.create({
        data: { email: 'admin@school.edu', password: hashedPassword, role: client_1.Role.SCHOOL_ADMIN, schoolId: school.id }
    });
    console.log('Creating Classes & Sections...');
    const classes = [];
    const classNames = ['LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];
    for (let i = 0; i < classNames.length; i++) {
        const cls = await prisma.class.create({
            data: {
                schoolId: school.id,
                name: classNames[i],
                displayOrder: i + 1,
                sections: {
                    create: [{ name: 'A' }, { name: 'B' }]
                }
            },
            include: { sections: true }
        });
        classes.push(cls);
    }
    console.log('Creating Subjects...');
    const subjectsData = ['English', 'Mathematics', 'Science', 'Social Studies', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Physical Education', 'Art'];
    const subjects = [];
    for (let i = 0; i < subjectsData.length; i++) {
        const sub = await prisma.subject.create({
            data: { schoolId: school.id, name: subjectsData[i], code: `SUB_${i + 1}`, displayOrder: i + 1 }
        });
        subjects.push(sub);
    }
    console.log('Linking Subjects to Classes...');
    for (const cls of classes) {
        for (let i = 0; i < 5; i++) { // Assign 5 subjects to each class
            await prisma.classSubject.create({
                data: { classId: cls.id, subjectId: subjects[i].id }
            });
        }
    }
    const allClassSubjects = await prisma.classSubject.findMany();
    console.log('Creating 30 Teachers...');
    const teachers = [];
    for (let i = 1; i <= 30; i++) {
        const user = await prisma.user.create({
            data: {
                schoolId: school.id,
                email: `teacher${i}@school.edu`,
                password: hashedPassword,
                role: client_1.Role.TEACHER,
                teacherProfile: {
                    create: {
                        employeeId: `EMP${i.toString().padStart(3, '0')}`,
                        firstName: `TeacherFirst${i}`,
                        lastName: `TeacherLast${i}`,
                        qualification: 'M.Ed',
                        joiningDate: new Date('2020-01-15')
                    }
                }
            },
            include: { teacherProfile: true }
        });
        teachers.push(user.teacherProfile);
        // Assign random subjects to teacher
        if (allClassSubjects.length > 0) {
            await prisma.teacherSubject.create({
                data: {
                    teacherId: user.teacherProfile.id,
                    classSubjectId: allClassSubjects[Math.floor(Math.random() * allClassSubjects.length)].id
                }
            });
        }
    }
    console.log('Assigning Class Teachers...');
    let teacherIndex = 0;
    for (const cls of classes) {
        for (const sec of cls.sections) {
            if (teacherIndex < teachers.length) {
                await prisma.classTeacher.create({
                    data: { academicYearId: academicYear.id, sectionId: sec.id, teacherId: teachers[teacherIndex].id }
                });
                teacherIndex++;
            }
        }
    }
    console.log('Creating 700 Parents & 1000 Students...');
    // First create parents
    const parents = [];
    for (let i = 1; i <= 700; i++) {
        const user = await prisma.user.create({
            data: {
                schoolId: school.id,
                email: `parent${i}@school.edu`,
                password: hashedPassword,
                role: client_1.Role.PARENT,
                parentProfile: {
                    create: {
                        fatherName: `Father ${i}`,
                        motherName: `Mother ${i}`,
                        phonePrimary: `9876543${i.toString().padStart(3, '0')}`
                    }
                }
            },
            include: { parentProfile: true }
        });
        parents.push(user.parentProfile);
    }
    // Create Students
    let studentCounter = 1;
    const BATCH_SIZE = 50;
    for (const cls of classes) {
        for (const sec of cls.sections) {
            // roughly 35 students per section
            for (let i = 0; i < 35; i++) {
                if (studentCounter > 1000)
                    break;
                const parent = parents[Math.floor(Math.random() * parents.length)];
                const user = await prisma.user.create({
                    data: {
                        schoolId: school.id,
                        email: `student${studentCounter}@school.edu`,
                        password: hashedPassword,
                        role: client_1.Role.STUDENT,
                        studentProfile: {
                            create: {
                                parentId: parent.id,
                                admissionNumber: `ADM2023${studentCounter.toString().padStart(4, '0')}`,
                                firstName: `StudentFirst${studentCounter}`,
                                lastName: `StudentLast${studentCounter}`,
                                gender: studentCounter % 2 === 0 ? client_1.Gender.MALE : client_1.Gender.FEMALE,
                                dateOfBirth: new Date('2010-05-10'),
                                admissionDate: new Date('2023-04-01')
                            }
                        }
                    },
                    include: { studentProfile: true }
                });
                // Enroll Student
                await prisma.studentEnrollment.create({
                    data: {
                        studentId: user.studentProfile.id,
                        academicYearId: academicYear.id,
                        sectionId: sec.id,
                        rollNumber: (i + 1).toString()
                    }
                });
                studentCounter++;
            }
        }
    }
    console.log('Seed completed successfully!');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
    pool.end();
});
//# sourceMappingURL=seed.js.map