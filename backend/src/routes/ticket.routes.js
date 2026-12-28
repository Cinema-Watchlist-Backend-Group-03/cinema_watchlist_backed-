const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const controller = require('../controllers/ticket.controller');

const router = express.Router();
router.get('/mine', authenticate, controller.listMine);
router.get('/:id', authenticate, controller.getMine);
router.patch('/:id/status', authenticate, authorizeRoles('admin', 'cinema_owner'), controller.setStatus);

module.exports = router;
