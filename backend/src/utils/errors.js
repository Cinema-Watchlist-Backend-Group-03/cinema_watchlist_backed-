function httpError(statusCode, message) {
    return Object.assign(new Error(message), { statusCode });
}

function parseId(value, field = 'id') {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) throw httpError(400, `${field} must be a positive integer.`);
    return id;
}

function handlePrismaError(error) {
    if (error.code === 'P2034') return httpError(409, 'This action conflicted with another request. Please retry.');
    if (error.code === 'P2002') return httpError(409, 'A record with these details already exists.');
    if (error.code === 'P2003') return httpError(400, 'A related record does not exist.');
    if (error.code === 'P2025') return httpError(404, 'Record not found.');
    return error;
}

module.exports = { httpError, parseId, handlePrismaError };
