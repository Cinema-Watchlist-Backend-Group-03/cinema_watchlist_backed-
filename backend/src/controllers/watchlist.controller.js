const service = require('../services/watchlist.service');
const { success } = require('../utils/response');

const list = async (req, res) => success(res, 200, 'Watchlist loaded.', { items: await service.list(req.user.id) });
const add = async (req, res) => success(res, 201, 'Movie added to watchlist.', { item: await service.add(req.user.id, req.params.movieId) });
const remove = async (req, res) => { await service.remove(req.user.id, req.params.movieId); return success(res, 200, 'Movie removed from watchlist.', {}); };

module.exports = { list, add, remove };
