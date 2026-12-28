const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const controller = require('../controllers/comment.controller');

const router = express.Router();
router.get('/movies/:movieId/comments', controller.list);
router.post('/movies/:movieId/comments', authenticate, controller.create);
router.patch('/comments/:commentId', authenticate, controller.update);
router.delete('/comments/:commentId', authenticate, controller.remove);

module.exports = router;
