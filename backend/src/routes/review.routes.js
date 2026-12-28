const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const controller = require('../controllers/review.controller');

const router = express.Router();
router.get('/movies/:movieId/reviews', controller.listReviews);
router.post('/movies/:movieId/reviews', authenticate, controller.createReview);
router.patch('/reviews/:reviewId', authenticate, controller.updateReview);
router.delete('/reviews/:reviewId', authenticate, controller.deleteReview);
router.get('/movies/:movieId/ratings', controller.listRatings);
router.post('/movies/:movieId/ratings', authenticate, controller.rate);
router.put('/movies/:movieId/ratings', authenticate, controller.updateRating);
router.get('/ratings/mine', authenticate, controller.listMyRatings);

module.exports = router;
