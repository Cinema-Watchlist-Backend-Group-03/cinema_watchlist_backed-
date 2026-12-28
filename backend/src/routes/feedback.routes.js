const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const controller = require('../controllers/feedback.controller');

const router = express.Router();
router.post('/', authenticate, controller.create);
router.get('/mine', authenticate, controller.listMine);
router.get('/', authenticate, authorizeRoles('admin'), controller.listAll);
router.get('/:id', authenticate, authorizeRoles('admin'), controller.get);
router.delete('/:id', authenticate, authorizeRoles('admin'), controller.remove);

module.exports = router;
