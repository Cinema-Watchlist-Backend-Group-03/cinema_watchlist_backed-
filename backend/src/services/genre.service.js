const { prisma } = require('../config/database');
const { httpError, parseId, handlePrismaError } = require('../utils/errors');

async function list() { return prisma.genres.findMany({ orderBy: { name: 'asc' } }); }
async function create(name) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) throw httpError(400, 'Genre name must be between 1 and 80 characters.');
    try { return await prisma.genres.create({ data: { name: name.trim() } }); }
    catch (error) { throw handlePrismaError(error); }
}
async function update(id, name) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) throw httpError(400, 'Genre name must be between 1 and 80 characters.');
    try { return await prisma.genres.update({ where: { id: parseId(id) }, data: { name: name.trim() } }); }
    catch (error) { throw handlePrismaError(error); }
}
async function remove(id) {
    try { await prisma.genres.delete({ where: { id: parseId(id) } }); }
    catch (error) { throw handlePrismaError(error); }
}

module.exports = { list, create, update, remove };
