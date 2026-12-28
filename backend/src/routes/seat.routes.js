const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const controller = require('../controllers/seat.controller');

const router = express.Router();
router.get('/showtimes/:showtimeId/seats', controller.list);
router.patch('/showtimes/:showtimeId/seats/:seatId', authenticate, authorizeRoles('admin', 'cinema_owner'), controller.updateAvailability);

module.exports = router;
