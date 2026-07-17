const { body, query, validationResult } = require('express-validator');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

const employeeCreateRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('phone').matches(/^[0-9+\-\s()]{7,20}$/).withMessage('A valid phone number is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('department').trim().notEmpty().withMessage('Department is required'),
  body('designation').trim().notEmpty().withMessage('Designation is required'),
  body('salary').isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
  body('joiningDate').isISO8601().withMessage('Joining date must be a valid date'),
  body('role').optional().isIn(['SUPER_ADMIN', 'HR_MANAGER', 'EMPLOYEE']).withMessage('Invalid role'),
  body('status').optional().isIn(['ACTIVE', 'INACTIVE']).withMessage('Invalid status'),
];

const employeeUpdateRules = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().matches(/^[0-9+\-\s()]{7,20}$/),
  body('password').optional().isLength({ min: 6 }),
  body('department').optional().trim().notEmpty(),
  body('designation').optional().trim().notEmpty(),
  body('salary').optional().isFloat({ min: 0 }),
  body('joiningDate').optional().isISO8601(),
  body('role').optional().isIn(['SUPER_ADMIN', 'HR_MANAGER', 'EMPLOYEE']),
  body('status').optional().isIn(['ACTIVE', 'INACTIVE']),
];

const listQueryRules = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('sortBy').optional().isIn(['joiningDate', 'name', 'salary', 'createdAt']),
  query('sortOrder').optional().isIn(['asc', 'desc']),
  query('role').optional({ checkFalsy: true }).isIn(['SUPER_ADMIN', 'HR_MANAGER', 'EMPLOYEE']),
  query('status').optional({ checkFalsy: true }).isIn(['ACTIVE', 'INACTIVE']),
  query('designation').optional().trim().isLength({ max: 100 }),
  query('minSalary').optional({ checkFalsy: true }).isFloat({ min: 0 }),
  query('maxSalary').optional({ checkFalsy: true }).isFloat({ min: 0 }),
  query('joiningFrom').optional({ checkFalsy: true }).isISO8601(),
  query('joiningTo').optional({ checkFalsy: true }).isISO8601(),
];

module.exports = {
  handleValidation,
  employeeCreateRules,
  employeeUpdateRules,
  listQueryRules,
};
