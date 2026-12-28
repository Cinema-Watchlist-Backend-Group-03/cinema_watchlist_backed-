const { prisma } = require('../config/database');

function authorizeRoles(...allowedRoles) {
    return async (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Authentication is required.' });
        }

        try {
            const user = await prisma.users.findUnique({ where: { id: Number(req.user.id) }, select: { role: true } });
            if (!user) return res.status(401).json({ success: false, message: 'User account not found.' });
            req.user.role = user.role;
            if (!allowedRoles.includes(user.role)) {
                return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
            }
            return next();
        } catch (error) {
            return next(error);
        }
    };
}

module.exports = authorizeRoles;
