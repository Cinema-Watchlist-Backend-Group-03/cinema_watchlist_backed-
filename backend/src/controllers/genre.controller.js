const service = require('../services/genre.service');
const { success } = require('../utils/response');

const list = async (req, res) => success(res, 200, 'Genres loaded.', { genres: await service.list() });
const create = async (req, res) => success(res, 201, 'Genre created.', { genre: await service.create(req.body.name) });
const update = async (req, res) => success(res, 200, 'Genre updated.', { genre: await service.update(req.params.id, req.body.name) });
const remove = async (req, res) => { await service.remove(req.params.id); return success(res, 200, 'Genre deleted.', {}); };

module.exports = { list, create, update, remove };
