const service = require('../services/resale.service');
const { success } = require('../utils/response');

const listAvailable = async (req, res) => success(res, 200, 'Available resale tickets loaded.', { listings: await service.listAvailable() });
const get = async (req, res) => success(res, 200, 'Resale listing loaded.', { listing: await service.get(req.params.id) });
const create = async (req, res) => success(res, 201, 'Ticket listed for resale.', { listing: await service.create(req.user.id, req.body.ticket_id, req.body.resale_price) });
const cancel = async (req, res) => success(res, 200, 'Resale listing cancelled.', { listing: await service.cancel(req.user.id, req.params.id) });
const listMine = async (req, res) => success(res, 200, 'Your resale listings loaded.', { listings: await service.listMine(req.user.id) });
const purchase = async (req, res) => success(res, 201, 'Resale purchased using the demo simulated payment flow; no real payment was processed.', await service.purchase(req.user.id, req.params.id, req.body.phone));
const listTransactions = async (req, res) => success(res, 200, 'Resale transactions loaded.', { transactions: await service.listTransactions(req.user.id) });

module.exports = { listAvailable, get, create, cancel, listMine, purchase, listTransactions };
