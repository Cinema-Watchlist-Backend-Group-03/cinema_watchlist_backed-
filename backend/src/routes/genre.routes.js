const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const controller = require('../controllers/genre.controller');

const router = express.Router();
router.get('/', controller.list);
router.post('/', authenticate, authorizeRoles('admin'), controller.create);
router.patch('/:id', authenticate, authorizeRoles('admin'), controller.update);
router.delete('/:id', authenticate, authorizeRoles('admin'), controller.remove);

module.exports = router;
