const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const controller = require('../controllers/resale.controller');

const router = express.Router();
router.get('/', controller.listAvailable);
router.get('/mine', authenticate, controller.listMine);
router.get('/transactions/mine', authenticate, controller.listTransactions);
router.post('/transactions/:id/payment-receipt', authenticate, controller.submitReceipt);
router.get('/:id', controller.get);
router.post('/', authenticate, controller.create);
router.post('/:id/purchase', authenticate, controller.purchase);
router.patch('/:id/price', authenticate, controller.updatePrice);
router.patch('/:id/cancel', authenticate, controller.cancel);

module.exports = router;
