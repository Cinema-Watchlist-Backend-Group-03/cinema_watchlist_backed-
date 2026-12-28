const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const controller = require('../controllers/booking.controller');

const router = express.Router();
router.use(authenticate);
router.post('/', controller.create);
router.get('/mine', controller.listMine);
router.get('/:id', controller.getMine);
router.patch('/:id/cancel', controller.cancel);

module.exports = router;
