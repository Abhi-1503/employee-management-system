require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Employee = require('../models/Employee');

async function seed() {
  await connectDB();

  await Employee.deleteMany({});

  const admin = await Employee.create({
    employeeId: 'EMP001',
    name: 'Alex Morgan',
    email: 'admin@ems.com',
    phone: '+1-555-0100',
    password: 'Admin@123',
    department: 'Executive',
    designation: 'CEO',
    salary: 250000,
    joiningDate: '2020-01-15',
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
  });

  const hr = await Employee.create({
    employeeId: 'EMP002',
    name: 'Priya Sharma',
    email: 'hr@ems.com',
    phone: '+1-555-0101',
    password: 'Hr@12345',
    department: 'Human Resources',
    designation: 'HR Manager',
    salary: 90000,
    joiningDate: '2021-03-01',
    role: 'HR_MANAGER',
    status: 'ACTIVE',
    reportingManager: admin._id,
  });

  const engManager = await Employee.create({
    employeeId: 'EMP003',
    name: 'Daniel Lee',
    email: 'dlee@ems.com',
    phone: '+1-555-0102',
    password: 'Employee@123',
    department: 'Engineering',
    designation: 'Engineering Manager',
    salary: 130000,
    joiningDate: '2021-06-15',
    role: 'EMPLOYEE',
    status: 'ACTIVE',
    reportingManager: admin._id,
  });

  await Employee.create([
    {
      employeeId: 'EMP004',
      name: 'Sara Chen',
      email: 'schen@ems.com',
      phone: '+1-555-0103',
      password: 'Employee@123',
      department: 'Engineering',
      designation: 'Software Engineer',
      salary: 105000,
      joiningDate: '2022-01-10',
      role: 'EMPLOYEE',
      status: 'ACTIVE',
      reportingManager: engManager._id,
    },
    {
      employeeId: 'EMP005',
      name: 'Marcus Webb',
      email: 'mwebb@ems.com',
      phone: '+1-555-0104',
      password: 'Employee@123',
      department: 'Engineering',
      designation: 'QA Engineer',
      salary: 85000,
      joiningDate: '2022-08-20',
      role: 'EMPLOYEE',
      status: 'INACTIVE',
      reportingManager: engManager._id,
    },
    {
      employeeId: 'EMP006',
      name: 'Olivia Brooks',
      email: 'obrooks@ems.com',
      phone: '+1-555-0105',
      password: 'Employee@123',
      department: 'Marketing',
      designation: 'Marketing Specialist',
      salary: 78000,
      joiningDate: '2023-02-05',
      role: 'EMPLOYEE',
      status: 'ACTIVE',
      reportingManager: hr._id,
    },
  ]);

  console.log('Seed complete. Login with admin@ems.com / Admin@123');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
