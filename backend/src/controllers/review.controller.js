const service = require('../services/review.service');
const { success } = require('../utils/response');

const listReviews = async (req, res) => success(res, 200, 'Reviews loaded.', { reviews: await service.listReviews(req.params.movieId) });
const createReview = async (req, res) => success(res, 201, 'Review created.', { review: await service.createReview(req.user.id, req.params.movieId, req.body) });
const updateReview = async (req, res) => success(res, 200, 'Review updated.', { review: await service.updateReview(req.user.id, req.params.reviewId, req.body) });
const deleteReview = async (req, res) => { await service.deleteReview(req.user.id, req.params.reviewId); return success(res, 200, 'Review deleted.', {}); };
const listRatings = async (req, res) => success(res, 200, 'Ratings loaded.', await service.listRatings(req.params.movieId));
const rate = async (req, res) => success(res, 201, 'Rating saved.', { rating: await service.rate(req.user.id, req.params.movieId, req.body.rating) });
const updateRating = async (req, res) => success(res, 200, 'Rating updated.', { rating: await service.updateRating(req.user.id, req.params.movieId, req.body.rating) });
const listMyRatings = async (req, res) => success(res, 200, 'Your ratings loaded.', { ratings: await service.listMyRatings(req.user.id) });

module.exports = { listReviews, createReview, updateReview, deleteReview, listRatings, rate, updateRating, listMyRatings };
