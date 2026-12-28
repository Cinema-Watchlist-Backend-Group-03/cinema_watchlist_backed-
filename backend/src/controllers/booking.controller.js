const service = require('../services/booking.service');
const { success } = require('../utils/response');

const create = async (req, res) => success(res, 201, 'Booking confirmed using the demo simulated payment flow; no real payment was processed.', { booking: await service.create(req.body, req.user.id) });
const listMine = async (req, res) => success(res, 200, 'Booking history loaded.', { bookings: await service.listMine(req.user.id) });
const getMine = async (req, res) => success(res, 200, 'Booking loaded.', { booking: await service.getMine(req.params.id, req.user.id) });
const cancel = async (req, res) => success(res, 200, 'Booking cancelled.', { booking: await service.cancel(req.params.id, req.user.id) });

module.exports = { create, listMine, getMine, cancel };
