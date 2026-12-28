const express = require('express');
const authenticate = require('../middleware/auth.middleware');
const controller = require('../controllers/watchlist.controller');

const router = express.Router();
router.use(authenticate);
router.get('/', controller.list);
router.post('/:movieId', controller.add);
router.delete('/:movieId', controller.remove);

module.exports = router;
