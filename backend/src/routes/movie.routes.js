const express = require('express');
const controller = require('../controllers/movie.controller');
const authenticate = require('../middleware/auth.middleware');
const authorizeRoles = require('../middleware/role.middleware');

const router = express.Router();
router.get('/', controller.listMovies);
router.get('/:id', controller.getMovie);
router.post('/', authenticate, authorizeRoles('admin'), controller.createMovie);
router.patch('/:id', authenticate, authorizeRoles('admin'), controller.updateMovie);
router.delete('/:id', authenticate, authorizeRoles('admin'), controller.deleteMovie);

module.exports = router;
