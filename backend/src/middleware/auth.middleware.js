const jwt = require('jsonwebtoken');
const env = require('../config/env');

const authenticateToken = (req, res, next) => {
    const authorization = req.headers.authorization || '';
    const [scheme, token, extra] = authorization.split(' ');

    if (scheme !== 'Bearer' || !token || extra) {
        return res.status(401).json({ success: false, message: 'A Bearer token is required.' });
    }

    try {
        req.user = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
        return next();
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }
};

module.exports = authenticateToken;
