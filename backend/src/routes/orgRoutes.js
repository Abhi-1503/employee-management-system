const express = require('express');
const { getOrgTree } = require('../controllers/employeeController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/tree', protect, getOrgTree);

module.exports = router;
