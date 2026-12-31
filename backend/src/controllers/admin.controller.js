const service = require('../services/admin-summary.service');
const notifications = require('../services/admin-notification.service');
const { success } = require('../utils/response');

const summary = async (req, res) => success(res, 200, 'Admin dashboard summary loaded.', { summary: await service.getAdminSummary() });
const listNotifications = async (req, res) => success(res, 200, 'Admin notifications loaded.', await notifications.listForAdmin(req.user.id, req.query.limit));
const markNotificationRead = async (req, res) => success(res, 200, 'Notification marked as read.', { notification: await notifications.markRead(req.user.id, req.params.notificationId) });
const markAllNotificationsRead = async (req, res) => success(res, 200, 'Notifications marked as read.', await notifications.markAllRead(req.user.id));

module.exports = { summary, listNotifications, markNotificationRead, markAllNotificationsRead };
