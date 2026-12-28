const service = require('../services/seat.service');
const { success } = require('../utils/response');

const list = async (req, res) => success(res, 200, 'Seats loaded.', { seats: await service.list(req.params.showtimeId) });
const updateAvailability = async (req, res) => success(res, 200, 'Seat availability updated.', { seat: await service.setAvailability(req.params.showtimeId, req.params.seatId, req.body.is_available) });

module.exports = { list, updateAvailability };
