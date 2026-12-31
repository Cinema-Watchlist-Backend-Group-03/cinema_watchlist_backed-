const { prisma } = require('../config/database');
const { httpError } = require('../utils/errors');

const notificationSelect = {
    id: true,
    title: true,
    message: true,
    type: true,
    is_read: true,
    created_at: true,
};

async function notifyAdmins({ title, message, type }) {
    const administrators = await prisma.users.findMany({ where: { role: 'admin' }, select: { id: true } });
    if (!administrators.length) return;
    await prisma.notifications.createMany({
        data: administrators.map(({ id }) => ({ user_id: id, title, message, type, is_read: false })),
    });
}

function notificationId(value) {
    if (!/^\d+$/.test(String(value || ''))) throw httpError(400, 'notification_id must be a positive integer.');
    return BigInt(value);
}

function publicNotification(notification) {
    return {
        id: String(notification.id),
        title: notification.title,
        message: notification.message,
        type: notification.type,
        isRead: Boolean(notification.is_read),
        createdAt: notification.created_at?.toISOString() || null,
    };
}

async function listForAdmin(adminId, requestedLimit = 20) {
    const parsedLimit = Number(requestedLimit);
    const limit = Number.isSafeInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 50) : 20;
    const userId = Number(adminId);
    const [notifications, unreadCount] = await Promise.all([
        prisma.notifications.findMany({
            where: { user_id: userId },
            select: notificationSelect,
            orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
            take: limit,
        }),
        prisma.notifications.count({ where: { user_id: userId, is_read: false } }),
    ]);
    return { notifications: notifications.map(publicNotification), unreadCount };
}

async function markRead(adminId, id) {
    const safeId = notificationId(id);
    const result = await prisma.notifications.updateMany({
        where: { id: safeId, user_id: Number(adminId) },
        data: { is_read: true },
    });
    if (!result.count) throw httpError(404, 'Notification not found.');
    const notification = await prisma.notifications.findFirst({
        where: { id: safeId, user_id: Number(adminId) },
        select: notificationSelect,
    });
    return publicNotification(notification);
}

async function markAllRead(adminId) {
    const result = await prisma.notifications.updateMany({
        where: { user_id: Number(adminId), is_read: false },
        data: { is_read: true },
    });
    return { updatedCount: result.count };
}

module.exports = { notifyAdmins, listForAdmin, markRead, markAllRead };
