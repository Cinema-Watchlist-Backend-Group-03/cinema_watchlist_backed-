const service = require('../services/movie.service');
const { success } = require('../utils/response');

const listMovies = async (req, res) => success(res, 200, 'Movies loaded.', await service.listMovies(req.query));
const getMovie = async (req, res) => success(res, 200, 'Movie loaded.', { movie: await service.getMovie(req.params.id) });
const createMovie = async (req, res) => success(res, 201, 'Movie created.', { movie: await service.createMovie(req.body) });
const updateMovie = async (req, res) => success(res, 200, 'Movie updated.', { movie: await service.updateMovie(req.params.id, req.body) });
const deleteMovie = async (req, res) => { await service.deleteMovie(req.params.id); return success(res, 200, 'Movie deleted.', {}); };

module.exports = { listMovies, getMovie, createMovie, updateMovie, deleteMovie };
