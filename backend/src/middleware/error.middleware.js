function errorMiddleware(error, req, res, next) {
    if (res.headersSent) return next(error);

    const statusCode = Number(error.statusCode) || 500;
    const message = statusCode >= 500 ? 'Internal server error.' : error.message;

    if (statusCode >= 500) console.error(error);
    return res.status(statusCode).json({ success: false, message });
}

module.exports = errorMiddleware;
