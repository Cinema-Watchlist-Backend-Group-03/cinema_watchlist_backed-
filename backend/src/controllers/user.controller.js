const service = require('../services/user.service');
const { success } = require('../utils/response');

const list = async (req, res) => success(res, 200, 'Users loaded.', await service.list(req.query));
const getMe = async (req, res) => success(res, 200, 'Current user loaded.', { user: await service.getById(req.user.id) });
const updateMe = async (req, res) => success(res, 200, 'Profile updated.', { user: await service.updateMine(req.user.id, req.body) });
const getById = async (req, res) => success(res, 200, 'User loaded.', { user: await service.getById(req.params.id) });
const create = async (req, res) => success(res, 201, 'User created.', { user: await service.create(req.body) });
const update = async (req, res) => success(res, 200, 'User updated.', { user: await service.update(req.params.id, req.body) });
const remove = async (req, res) => { await service.remove(req.params.id, req.user.id); return success(res, 200, 'User deleted.', {}); };

module.exports = { list, getMe, updateMe, getById, create, update, remove };
