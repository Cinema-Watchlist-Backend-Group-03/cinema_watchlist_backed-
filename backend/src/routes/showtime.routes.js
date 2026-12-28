const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const controller = require('../controllers/showtime.controller');

const router = express.Router();
router.get('/', controller.list);
router.get('/:id', controller.get);
router.post('/', authenticate, authorizeRoles('admin', 'cinema_owner'), controller.create);
router.patch('/:id', authenticate, authorizeRoles('admin', 'cinema_owner'), controller.update);
router.delete('/:id', authenticate, authorizeRoles('admin', 'cinema_owner'), controller.remove);

module.exports = router;
