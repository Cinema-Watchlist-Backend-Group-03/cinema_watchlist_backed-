const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');
const controller = require('../controllers/admin.controller');
const resaleController = require('../controllers/resale.controller');

const router = express.Router();
router.use(authenticate, authorizeRoles('admin'));
router.get('/summary', controller.summary);
router.get('/notifications', controller.listNotifications);
router.patch('/notifications/read-all', controller.markAllNotificationsRead);
router.patch('/notifications/:notificationId/read', controller.markNotificationRead);
router.get('/resale', resaleController.adminList);
router.get('/resale/transactions', resaleController.adminTransactions);
router.post('/resale/transactions/:id/confirm-payment', resaleController.adminConfirmPayment);
router.post('/resale/transactions/:id/reject-payment', resaleController.adminRejectPayment);
router.post('/resale/transactions/:id/confirm-payout', resaleController.adminConfirmPayout);
router.post('/resale/listings/:id/cancel', resaleController.adminCancelListing);

module.exports = router;
