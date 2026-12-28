const service = require('../services/feedback.service');
const { success } = require('../utils/response');

const create = async (req, res) => success(res, 201, 'Feedback submitted.', { feedback: await service.create(req.user.id, req.body) });
const listMine = async (req, res) => success(res, 200, 'Your feedback loaded.', { feedback: await service.listMine(req.user.id) });
const listAll = async (req, res) => success(res, 200, 'Feedback loaded.', { feedback: await service.listAll() });
const get = async (req, res) => success(res, 200, 'Feedback loaded.', { feedback: await service.get(req.params.id) });
const remove = async (req, res) => { await service.remove(req.params.id); return success(res, 200, 'Feedback deleted.', {}); };

module.exports = { create, listMine, listAll, get, remove };
