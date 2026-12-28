const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');
const controller = require('../controllers/user.controller');
const { createUserValidator, updateUserValidator } = require('../validators/user.validator');

const router = express.Router();
router.use(authenticate);
router.get('/me', controller.getMe);
router.patch('/me', updateUserValidator, validate, controller.updateMe);
router.get('/', authorizeRoles('admin'), controller.list);
router.post('/', authorizeRoles('admin'), createUserValidator, validate, controller.create);
router.get('/:id', authorizeRoles('admin'), controller.getById);
router.patch('/:id', authorizeRoles('admin'), updateUserValidator, validate, controller.update);
router.delete('/:id', authorizeRoles('admin'), controller.remove);

module.exports = router;
