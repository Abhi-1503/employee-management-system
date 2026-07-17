const { parse } = require('csv-parse/sync');
const Employee = require('../models/Employee');

const EXPORT_COLUMNS = ['employeeId', 'name', 'email', 'phone', 'department', 'designation', 'salary', 'joiningDate', 'role', 'status'];

function csvEscape(value) {
  const str = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function toCsv(rows) {
  const header = EXPORT_COLUMNS.join(',');
  const lines = rows.map((row) =>
    EXPORT_COLUMNS.map((col) => csvEscape(col === 'joiningDate' ? row.joiningDate?.toISOString().slice(0, 10) : row[col])).join(','),
  );
  return [header, ...lines].join('\n');
}

const EMPLOYEE_SELF_EDIT_FIELDS = ['name', 'phone', 'profileImage', 'password'];

function buildEmployeeFilter(query) {
  const { search, department, role, status, designation, minSalary, maxSalary, joiningFrom, joiningTo } = query;

  const filter = { isDeleted: { $ne: true } };

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  if (department) filter.department = department;
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (designation) filter.designation = { $regex: designation, $options: 'i' };
  if (minSalary || maxSalary) {
    filter.salary = {};
    if (minSalary) filter.salary.$gte = Number(minSalary);
    if (maxSalary) filter.salary.$lte = Number(maxSalary);
  }
  if (joiningFrom || joiningTo) {
    filter.joiningDate = {};
    if (joiningFrom) filter.joiningDate.$gte = new Date(joiningFrom);
    if (joiningTo) filter.joiningDate.$lte = new Date(joiningTo);
  }

  return filter;
}

// GET /api/employees
async function listEmployees(req, res, next) {
  try {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const filter = buildEmployeeFilter(req.query);

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const sortField = ['joiningDate', 'name', 'salary', 'createdAt'].includes(sortBy) ? sortBy : 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const [items, total] = await Promise.all([
      Employee.find(filter)
        .populate('reportingManager', 'name employeeId designation')
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(limitNum),
      Employee.countDocuments(filter),
    ]);

    res.json({
      data: items,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/employees/export - CSV of all employees matching the current filters (no pagination)
async function exportEmployees(req, res, next) {
  try {
    const filter = buildEmployeeFilter(req.query);
    const { sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const sortField = ['joiningDate', 'name', 'salary', 'createdAt'].includes(sortBy) ? sortBy : 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const items = await Employee.find(filter).sort({ [sortField]: sortDir });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="employees-${Date.now()}.csv"`);
    res.send(toCsv(items));
  } catch (err) {
    next(err);
  }
}

// GET /api/employees/:id
async function getEmployee(req, res, next) {
  try {
    const isSelf = req.user._id.toString() === req.params.id;
    if (req.user.role === 'EMPLOYEE' && !isSelf) {
      return res.status(403).json({ message: 'You can only view your own profile' });
    }

    const employee = await Employee.findOne({ _id: req.params.id, isDeleted: { $ne: true } }).populate(
      'reportingManager',
      'name employeeId designation'
    );

    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    res.json({ data: employee });
  } catch (err) {
    next(err);
  }
}

// POST /api/employees
async function createEmployee(req, res, next) {
  try {
    if (req.body.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Only a Super Admin can assign the Super Admin role' });
    }

    if (req.body.reportingManager) {
      const manager = await Employee.findOne({ _id: req.body.reportingManager, isDeleted: { $ne: true } });
      if (!manager) return res.status(400).json({ message: 'Reporting manager not found' });
    }

    const employee = await Employee.create(req.body);
    res.status(201).json({ data: employee });
  } catch (err) {
    next(err);
  }
}

// PUT /api/employees/:id
async function updateEmployee(req, res, next) {
  try {
    const isSelf = req.user._id.toString() === req.params.id;
    const isPrivileged = ['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role);

    if (!isSelf && !isPrivileged) {
      return res.status(403).json({ message: 'You do not have permission to edit this employee' });
    }

    let updates = req.body;

    // Employees editing their own profile may only touch a limited field set
    if (req.user.role === 'EMPLOYEE' && isSelf) {
      updates = Object.fromEntries(
        Object.entries(req.body).filter(([key]) => EMPLOYEE_SELF_EDIT_FIELDS.includes(key))
      );
    }

    // HR cannot promote/demote to or from Super Admin
    if (req.user.role === 'HR_MANAGER' && updates.role === 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'HR Managers cannot assign the Super Admin role' });
    }

    const target = await Employee.findOne({ _id: req.params.id, isDeleted: { $ne: true } }).select('+password');
    if (!target) return res.status(404).json({ message: 'Employee not found' });

    if (req.user.role === 'HR_MANAGER' && target.role === 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'HR Managers cannot modify a Super Admin' });
    }

    if (updates.reportingManager) {
      if (updates.reportingManager === req.params.id) {
        return res.status(400).json({ message: 'An employee cannot report to themselves' });
      }
      const manager = await Employee.findOne({ _id: updates.reportingManager, isDeleted: { $ne: true } });
      if (!manager) return res.status(400).json({ message: 'Reporting manager not found' });
    }

    Object.assign(target, updates);
    await target.save();

    res.json({ data: target.toJSON() });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/employees/:id (soft delete)
async function deleteEmployee(req, res, next) {
  try {
    if (req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Only a Super Admin can delete employees' });
    }
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee || employee.isDeleted) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    employee.isDeleted = true;
    employee.status = 'INACTIVE';
    await employee.save();

    // Detach direct reports so the tree stays consistent
    await Employee.updateMany({ reportingManager: employee._id }, { $set: { reportingManager: null } });

    res.json({ message: 'Employee deleted (soft delete) successfully' });
  } catch (err) {
    next(err);
  }
}

// GET /api/organization/tree
async function getOrgTree(req, res, next) {
  try {
    const employees = await Employee.find({ isDeleted: { $ne: true } })
      .select('name employeeId designation department role status reportingManager')
      .lean();

    const byId = new Map(employees.map((e) => [e._id.toString(), { ...e, children: [] }]));
    const roots = [];

    byId.forEach((emp) => {
      if (emp.reportingManager && byId.has(emp.reportingManager.toString())) {
        byId.get(emp.reportingManager.toString()).children.push(emp);
      } else {
        roots.push(emp);
      }
    });

    res.json({ data: roots });
  } catch (err) {
    next(err);
  }
}

// GET /api/employees/:id/reportees
async function getReportees(req, res, next) {
  try {
    const reportees = await Employee.find({
      reportingManager: req.params.id,
      isDeleted: { $ne: true },
    }).select('name employeeId designation department status');

    res.json({ data: reportees });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/employees/:id/manager
async function updateManager(req, res, next) {
  try {
    const { reportingManager } = req.body;
    const targetId = req.params.id;

    if (reportingManager === targetId) {
      return res.status(400).json({ message: 'An employee cannot report to themselves' });
    }

    if (reportingManager) {
      // Walk up the chain from the proposed manager to ensure targetId never appears (no cycles)
      let current = await Employee.findById(reportingManager).select('reportingManager');
      const visited = new Set();
      while (current) {
        if (current._id.toString() === targetId) {
          return res.status(400).json({ message: 'This assignment would create a circular reporting structure' });
        }
        if (visited.has(current._id.toString())) break;
        visited.add(current._id.toString());
        if (!current.reportingManager) break;
        current = await Employee.findById(current.reportingManager).select('reportingManager');
      }
    }

    const employee = await Employee.findOneAndUpdate(
      { _id: targetId, isDeleted: { $ne: true } },
      { reportingManager: reportingManager || null },
      { new: true, runValidators: true }
    ).populate('reportingManager', 'name employeeId designation');

    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    res.json({ data: employee });
  } catch (err) {
    next(err);
  }
}

// GET /api/employees/stats/dashboard
async function getDashboardStats(req, res, next) {
  try {
    const filter = { isDeleted: { $ne: true } };
    const [total, active, inactive, departments, departmentBreakdown] = await Promise.all([
      Employee.countDocuments(filter),
      Employee.countDocuments({ ...filter, status: 'ACTIVE' }),
      Employee.countDocuments({ ...filter, status: 'INACTIVE' }),
      Employee.distinct('department', filter),
      Employee.aggregate([
        { $match: filter },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $project: { _id: 0, department: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ]),
    ]);

    res.json({
      data: {
        totalEmployees: total,
        activeEmployees: active,
        inactiveEmployees: inactive,
        departmentCount: departments.length,
        departments,
        departmentBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/employees/import (CSV)
async function importCsv(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ message: 'No CSV file uploaded' });

    const records = parse(req.file.buffer.toString('utf-8'), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const results = { created: 0, failed: [] };

    for (const [index, row] of records.entries()) {
      try {
        await Employee.create({
          employeeId: row.employeeId,
          name: row.name,
          email: row.email,
          phone: row.phone,
          password: row.password || 'Welcome@123',
          department: row.department,
          designation: row.designation,
          salary: Number(row.salary),
          joiningDate: row.joiningDate,
          role: row.role || 'EMPLOYEE',
          status: row.status || 'ACTIVE',
        });
        results.created += 1;
      } catch (rowErr) {
        results.failed.push({ row: index + 1, email: row.email, error: rowErr.message });
      }
    }

    res.json({ message: 'CSV import complete', ...results });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listEmployees,
  exportEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getOrgTree,
  getReportees,
  updateManager,
  getDashboardStats,
  importCsv,
};
