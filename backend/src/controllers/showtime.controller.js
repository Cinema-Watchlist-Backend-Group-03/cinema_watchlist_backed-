const service = require('../services/showtime.service');
const { success } = require('../utils/response');

const list = async (req, res) => success(res, 200, 'Showtimes loaded.', { showtimes: await service.list(req.query) });
const get = async (req, res) => success(res, 200, 'Showtime loaded.', { showtime: await service.get(req.params.id) });
const create = async (req, res) => success(res, 201, 'Showtime created.', { showtime: await service.create(req.body) });
const update = async (req, res) => success(res, 200, 'Showtime updated.', { showtime: await service.update(req.params.id, req.body) });
const remove = async (req, res) => { await service.remove(req.params.id); return success(res, 200, 'Showtime deleted.', {}); };

module.exports = { list, get, create, update, remove };
