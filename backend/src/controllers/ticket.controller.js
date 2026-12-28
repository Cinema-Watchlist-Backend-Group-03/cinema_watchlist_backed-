const service = require('../services/ticket.service');
const { success } = require('../utils/response');

const listMine = async (req, res) => success(res, 200, 'Tickets loaded.', { tickets: await service.listMine(req.user.id) });
const getMine = async (req, res) => success(res, 200, 'Ticket loaded.', { ticket: await service.getMine(req.params.id, req.user.id) });
const setStatus = async (req, res) => success(res, 200, 'Ticket status updated.', { ticket: await service.setStatus(req.params.id, req.body.ticket_status) });

module.exports = { listMine, getMine, setStatus };
