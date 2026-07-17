const express = require('express');
const multer = require('multer');
const {
  listEmployees,
  exportEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getReportees,
  updateManager,
  getDashboardStats,
  importCsv,
} = require('../controllers/employeeController');
const { protect } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');
const {
  handleValidation,
  employeeCreateRules,
  employeeUpdateRules,
  listQueryRules,
} = require('../utils/validators');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
const router = express.Router();

router.use(protect);

// Dashboard stats - Super Admin & HR only
router.get('/stats/dashboard', requireRole('SUPER_ADMIN', 'HR_MANAGER'), getDashboardStats);

// CSV import - Super Admin & HR only
router.post('/import', requireRole('SUPER_ADMIN', 'HR_MANAGER'), upload.single('file'), importCsv);

// List employees - Super Admin & HR only (employees use /:id for their own profile)
router.get('/', requireRole('SUPER_ADMIN', 'HR_MANAGER'), listQueryRules, handleValidation, listEmployees);

// CSV export of the current filtered list - Super Admin & HR only
router.get('/export', requireRole('SUPER_ADMIN', 'HR_MANAGER'), listQueryRules, handleValidation, exportEmployees);

router.post('/', requireRole('SUPER_ADMIN', 'HR_MANAGER'), employeeCreateRules, handleValidation, createEmployee);

router.get('/:id', getEmployee);
router.put('/:id', employeeUpdateRules, handleValidation, updateEmployee);
router.delete('/:id', requireRole('SUPER_ADMIN'), deleteEmployee);

router.get('/:id/reportees', getReportees);
router.patch('/:id/manager', requireRole('SUPER_ADMIN', 'HR_MANAGER'), updateManager);

module.exports = router;
