require('dotenv').config();
const mongoose = require('mongoose');

const User = require('./models/User');
const Student = require('./models/Student');
const Employee = require('./models/Employee');
const Department = require('./models/Department');
const Course = require('./models/Course');
const Class = require('./models/Class');
const Subject = require('./models/Subject');
const Timetable = require('./models/Timetable');
const Notification = require('./models/Notification');
const AcademicYear = require('./models/AcademicYear');

const DB_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/erp_system';
const DEMO_PASSWORD = 'password123';

const seed = async () => {
    try {
        await mongoose.connect(DB_URI, {
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        });
        console.log('✅ Connected to MongoDB...\n');

        // Clear all collections
        await Promise.all([
            User.deleteMany(), Student.deleteMany(), Employee.deleteMany(),
            Department.deleteMany(), Course.deleteMany(), Class.deleteMany(),
            Subject.deleteMany(), Timetable.deleteMany(), Notification.deleteMany(),
            AcademicYear.deleteMany()
        ]);
        console.log('🗑️  Cleared existing data...');

        const year = new Date().getFullYear();

        // ── 1. Academic Year ────────────────────────────────────────────────
        const academicYear = await AcademicYear.create({
            name: `${year}-${year + 1}`,
            startDate: new Date(`${year}-06-01`),
            endDate: new Date(`${year + 1}-05-31`),
            isCurrent: true
        });
        console.log('📅 Academic year created...');

        // ── 2. Super Admin ──────────────────────────────────────────────────
        const adminUser = await User.create({
            name: 'Super Administrator',
            email: 'admin@edusys.edu',
            password: DEMO_PASSWORD,
            role: 'Super Admin',
            uniqueId: 'ADMIN-001',
            isActive: true
        });
        console.log('👤 Super Admin created...');

        // ── 3. Departments ──────────────────────────────────────────────────
        const [csDept, itDept, mechDept] = await Department.insertMany([
            { name: 'Computer Science', code: 'CS', description: 'Computer Science & Engineering' },
            { name: 'Information Technology', code: 'IT', description: 'Information Technology' },
            { name: 'Mechanical Engineering', code: 'MECH', description: 'Mechanical Engineering' },
        ]);
        console.log('🏢 Departments created...');

        // ── 4. Courses (Programs) ───────────────────────────────────────────
        const [btechCS, btechIT, btechMech, bca] = await Course.insertMany([
            { name: 'Bachelor of Technology - CS', code: 'BTECH-CS', department: csDept._id, duration: 4, totalSemesters: 8, description: 'B.Tech in Computer Science & Engineering', eligibility: '10+2 with Physics, Maths' },
            { name: 'Bachelor of Technology - IT', code: 'BTECH-IT', department: itDept._id, duration: 4, totalSemesters: 8, description: 'B.Tech in Information Technology', eligibility: '10+2 with Physics, Maths' },
            { name: 'Bachelor of Technology - Mech', code: 'BTECH-MECH', department: mechDept._id, duration: 4, totalSemesters: 8, description: 'B.Tech in Mechanical Engineering', eligibility: '10+2 with Physics, Maths' },
            { name: 'Bachelor of Computer Applications', code: 'BCA', department: csDept._id, duration: 3, totalSemesters: 6, description: 'BCA', eligibility: '10+2 any stream' },
        ]);
        console.log('📚 Courses created...');

        // ── 5. Classes ──────────────────────────────────────────────────────
        const [csY1, csY2, csY3, itY1, itY2, mechY1] = await Class.insertMany([
            { name: 'CS Year 1', department: csDept._id, semester: '1', batchYear: `${year}` },
            { name: 'CS Year 2', department: csDept._id, semester: '3', batchYear: `${year - 1}` },
            { name: 'CS Year 3', department: csDept._id, semester: '5', batchYear: `${year - 2}` },
            { name: 'IT Year 1', department: itDept._id, semester: '1', batchYear: `${year}` },
            { name: 'IT Year 2', department: itDept._id, semester: '3', batchYear: `${year - 1}` },
            { name: 'Mech Year 1', department: mechDept._id, semester: '1', batchYear: `${year}` },
        ]);
        console.log('🏫 Classes created...');

        // ── 6. Faculty & Employees ──────────────────────────────────────────
        const f1 = await User.create({ name: 'Prof. Sarah Jenkins', email: 'sarah.jenkins@edusys.edu', password: DEMO_PASSWORD, role: 'Faculty', uniqueId: `EMP-${year}-0001`, isActive: true });
        const f2 = await User.create({ name: 'Dr. Rajesh Kumar', email: 'rajesh.kumar@edusys.edu', password: DEMO_PASSWORD, role: 'Faculty', uniqueId: `EMP-${year}-0002`, isActive: true });
        const f3 = await User.create({ name: 'Prof. Meena Sharma', email: 'meena.sharma@edusys.edu', password: DEMO_PASSWORD, role: 'Faculty', uniqueId: `EMP-${year}-0003`, isActive: true });
        const e1 = await User.create({ name: 'John Office', email: 'john.office@edusys.edu', password: DEMO_PASSWORD, role: 'Employee', uniqueId: `EMP-${year}-0004`, isActive: true });

        // ── 7. Subjects ─────────────────────────────────────────────────────
        //    Create subjects BEFORE employees so we can assign them to faculty
        const subjects = await Subject.insertMany([
            { name: 'Data Structures', code: 'CS101', department: csDept._id, class: csY1._id, faculty: f1._id },
            { name: 'Algorithms', code: 'CS201', department: csDept._id, class: csY2._id, faculty: f1._id },
            { name: 'Operating Systems', code: 'CS301', department: csDept._id, class: csY2._id, faculty: f1._id },
            { name: 'Database Management', code: 'IT101', department: itDept._id, class: itY1._id, faculty: f2._id },
            { name: 'Web Development', code: 'IT201', department: itDept._id, class: itY1._id, faculty: f2._id },
            { name: 'Network Security', code: 'IT301', department: itDept._id, class: itY2._id, faculty: f2._id },
            { name: 'Thermodynamics', code: 'ME101', department: mechDept._id, class: mechY1._id, faculty: f3._id },
            { name: 'Fluid Mechanics', code: 'ME201', department: mechDept._id, class: mechY1._id, faculty: f3._id },
        ]);
        console.log('📖 Subjects created...');

        // ── 8. Employee profiles (WITH class & subject assignments) ──────────
        //    This is CRITICAL: faculty must have classes[] and subjects[] populated
        //    for the attendance authorization check to pass.
        const f1Subjects = subjects.filter(s => s.faculty.toString() === f1._id.toString()).map(s => s._id);
        const f1Classes = [...new Set(subjects.filter(s => s.faculty.toString() === f1._id.toString()).map(s => s.class.toString()))].map(id => new mongoose.Types.ObjectId(id));

        const f2Subjects = subjects.filter(s => s.faculty.toString() === f2._id.toString()).map(s => s._id);
        const f2Classes = [...new Set(subjects.filter(s => s.faculty.toString() === f2._id.toString()).map(s => s.class.toString()))].map(id => new mongoose.Types.ObjectId(id));

        const f3Subjects = subjects.filter(s => s.faculty.toString() === f3._id.toString()).map(s => s._id);
        const f3Classes = [...new Set(subjects.filter(s => s.faculty.toString() === f3._id.toString()).map(s => s.class.toString()))].map(id => new mongoose.Types.ObjectId(id));

        await Employee.insertMany([
            { user: f1._id, employeeCode: `EMP-${year}-0001`, department: csDept._id, designation: 'Associate Professor', contact: '9876543210', subjects: f1Subjects, classes: f1Classes, createdBy: adminUser._id },
            { user: f2._id, employeeCode: `EMP-${year}-0002`, department: itDept._id, designation: 'Assistant Professor', contact: '9876543211', subjects: f2Subjects, classes: f2Classes, createdBy: adminUser._id },
            { user: f3._id, employeeCode: `EMP-${year}-0003`, department: mechDept._id, designation: 'Professor', contact: '9876543212', subjects: f3Subjects, classes: f3Classes, createdBy: adminUser._id },
            { user: e1._id, employeeCode: `EMP-${year}-0004`, department: csDept._id, designation: 'Administrative Staff', contact: '9876543213', createdBy: adminUser._id },
        ]);
        console.log('👨‍🏫 Faculty & Employees created (with class/subject assignments)...');

        // ── 9. Timetable ────────────────────────────────────────────────────
        const timetableEntries = [
            { class: csY1._id, subject: subjects[0]._id, faculty: f1._id, dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00', room: 'CS-101', academicYear: academicYear.name },
            { class: csY1._id, subject: subjects[0]._id, faculty: f1._id, dayOfWeek: 'Wednesday', startTime: '09:00', endTime: '10:00', room: 'CS-101', academicYear: academicYear.name },
            { class: csY1._id, subject: subjects[0]._id, faculty: f1._id, dayOfWeek: 'Friday', startTime: '09:00', endTime: '10:00', room: 'CS-101', academicYear: academicYear.name },
            { class: csY2._id, subject: subjects[1]._id, faculty: f1._id, dayOfWeek: 'Tuesday', startTime: '11:00', endTime: '12:00', room: 'CS-201', academicYear: academicYear.name },
            { class: csY2._id, subject: subjects[2]._id, faculty: f1._id, dayOfWeek: 'Thursday', startTime: '11:00', endTime: '12:00', room: 'CS-202', academicYear: academicYear.name },
            { class: itY1._id, subject: subjects[3]._id, faculty: f2._id, dayOfWeek: 'Monday', startTime: '10:00', endTime: '11:00', room: 'IT-101', academicYear: academicYear.name },
            { class: itY1._id, subject: subjects[4]._id, faculty: f2._id, dayOfWeek: 'Wednesday', startTime: '10:00', endTime: '11:00', room: 'IT-102', academicYear: academicYear.name },
            { class: mechY1._id, subject: subjects[6]._id, faculty: f3._id, dayOfWeek: 'Tuesday', startTime: '09:00', endTime: '10:00', room: 'ME-101', academicYear: academicYear.name },
            { class: mechY1._id, subject: subjects[7]._id, faculty: f3._id, dayOfWeek: 'Thursday', startTime: '09:00', endTime: '10:00', room: 'ME-102', academicYear: academicYear.name },
        ];
        await Timetable.insertMany(timetableEntries);
        console.log('📋 Timetables created...');

        // ── 10. Students (with Course ObjectId refs) ─────────────────────────
        const studentsData = [
            { name: 'Alice Johnson', email: 'alice@student.edu', gr: `GR-${year}-0001`, dept: csDept._id, cls: csY1._id, course: btechCS._id, batch: `${year}` },
            { name: 'Bob Smith', email: 'bob@student.edu', gr: `GR-${year}-0002`, dept: csDept._id, cls: csY1._id, course: btechCS._id, batch: `${year}` },
            { name: 'Carol White', email: 'carol@student.edu', gr: `GR-${year}-0003`, dept: csDept._id, cls: csY2._id, course: btechCS._id, batch: `${year - 1}` },
            { name: 'David Brown', email: 'david@student.edu', gr: `GR-${year}-0004`, dept: itDept._id, cls: itY1._id, course: btechIT._id, batch: `${year}` },
            { name: 'Eve Davis', email: 'eve@student.edu', gr: `GR-${year}-0005`, dept: itDept._id, cls: itY1._id, course: btechIT._id, batch: `${year}` },
            { name: 'Frank Miller', email: 'frank@student.edu', gr: `GR-${year}-0006`, dept: mechDept._id, cls: mechY1._id, course: btechMech._id, batch: `${year}` },
            { name: 'Grace Wilson', email: 'grace@student.edu', gr: `GR-${year}-0007`, dept: csDept._id, cls: csY3._id, course: btechCS._id, batch: `${year - 2}` },
        ];

        for (const s of studentsData) {
            const u = await User.create({ name: s.name, email: s.email, password: DEMO_PASSWORD, role: 'Student', uniqueId: s.gr, isActive: true });
            await Student.create({
                user: u._id,
                grNumber: s.gr,
                department: s.dept,
                class: s.cls,
                course: s.course,
                batch: s.batch,
                semester: '1',
                contact: `9870${Math.floor(100000 + Math.random() * 900000)}`,
                createdBy: adminUser._id,
                status: 'Active'
            });
        }
        console.log('🎓 Students created...');

        // ── 11. Notifications ───────────────────────────────────────────────
        await Notification.insertMany([
            { title: 'Welcome to EduSys ERP', message: 'Welcome to the new semester! Please check your timetable and attendance records.', type: 'info', targetRoles: ['All'], createdBy: adminUser._id },
            { title: 'Attendance Policy Reminder', message: 'Students must maintain a minimum of 75% attendance to appear in examinations.', type: 'warning', targetRoles: ['Student'], createdBy: adminUser._id },
            { title: 'Faculty Meeting', message: 'All faculty members are requested to attend the department meeting on Friday at 3:00 PM.', type: 'alert', targetRoles: ['Faculty'], createdBy: adminUser._id },
            { title: 'System Maintenance', message: 'The ERP system will be down for maintenance on Sunday from 2:00 AM to 4:00 AM.', type: 'warning', targetRoles: ['All'], createdBy: adminUser._id },
        ]);
        console.log('🔔 Notifications created...');

        // ── Print credentials ───────────────────────────────────────────────
        console.log('\n====================================================');
        console.log('            DEMO LOGIN CREDENTIALS');
        console.log('====================================================');
        console.log('Password for ALL accounts: password123');
        console.log('----------------------------------------------------');
        console.log(`Super Admin  : admin@edusys.edu  (or ADMIN-001)`);
        console.log(`Faculty 1    : EMP-${year}-0001  (Prof. Sarah Jenkins)`);
        console.log(`Faculty 2    : EMP-${year}-0002  (Dr. Rajesh Kumar)`);
        console.log(`Faculty 3    : EMP-${year}-0003  (Prof. Meena Sharma)`);
        console.log(`Employee     : EMP-${year}-0004  (John Office)`);
        console.log(`Student 1    : GR-${year}-0001   (Alice Johnson)`);
        console.log(`Student 2    : GR-${year}-0002   (Bob Smith)`);
        console.log(`Student 3    : GR-${year}-0003   (Carol White)`);
        console.log(`Student 4    : GR-${year}-0004   (David Brown)`);
        console.log(`Student 5    : GR-${year}-0005   (Eve Davis)`);
        console.log(`Student 6    : GR-${year}-0006   (Frank Miller)`);
        console.log(`Student 7    : GR-${year}-0007   (Grace Wilson)`);
        console.log('====================================================\n');

        await mongoose.connection.close();
        console.log('✅ MongoDB connection closed. Seeding complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error.message);
        console.error(error.stack);
        await mongoose.connection.close().catch(() => {});
        process.exit(1);
    }
};

seed();
