const service = require('../services/resale.service');
const { success } = require('../utils/response');

const listAvailable = async (req, res) => success(res, 200, 'Available resale tickets loaded.', { listings: await service.listAvailable() });
const get = async (req, res) => success(res, 200, 'Resale listing loaded.', { listing: await service.get(req.params.id) });
const create = async (req, res) => success(res, 201, 'Ticket listed for resale.', { listing: await service.create(req.user.id, req.body.ticket_id, req.body.resale_price) });
const updatePrice = async (req, res) => success(res, 200, 'Resale price updated.', { listing: await service.updatePrice(req.user.id, req.params.id, req.body.resale_price) });
const cancel = async (req, res) => success(res, 200, 'Resale listing cancelled.', { listing: await service.cancel(req.user.id, req.params.id) });
const listMine = async (req, res) => success(res, 200, 'Your resale listings loaded.', { listings: await service.listMine(req.user.id) });
const purchase = async (req, res) => success(res, 201, 'Resale purchase request created. Submit payment proof for admin review.', { transaction: await service.purchase(req.user.id, req.params.id) });
const submitReceipt = async (req, res) => success(res, 200, 'Payment receipt submitted for admin review.', { transaction: await service.submitReceipt(req.user.id, req.params.id, req.body.receiptData) });
const listTransactions = async (req, res) => success(res, 200, 'Resale transactions loaded.', { transactions: await service.listTransactions(req.user.id) });

const adminList = async (req, res) => success(res, 200, 'Resale overview loaded.', await service.listAdmin());
const adminTransactions = async (req, res) => success(res, 200, 'Resale transactions loaded.', { transactions: await service.listAdminTransactions() });
const adminConfirmPayment = async (req, res) => success(res, 200, 'Buyer payment verified.', { transaction: await service.adminConfirmPayment(req.params.id) });
const adminRejectPayment = async (req, res) => success(res, 200, 'Buyer payment rejected.', { transaction: await service.adminRejectPayment(req.params.id, req.body.reason) });
const adminConfirmPayout = async (req, res) => success(res, 200, 'Seller payout recorded and ticket transferred.', { transaction: await service.adminConfirmPayout(req.params.id) });
const adminCancelListing = async (req, res) => success(res, 200, 'Resale listing cancelled.', { listing: await service.adminCancel(req.user.id, req.params.id) });

module.exports = { listAvailable, get, create, updatePrice, cancel, listMine, purchase, submitReceipt, listTransactions, adminList, adminTransactions, adminConfirmPayment, adminRejectPayment, adminConfirmPayout, adminCancelListing };
