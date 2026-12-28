const service = require('../services/comment.service');
const { success } = require('../utils/response');

const list = async (req, res) => success(res, 200, 'Comments loaded.', { comments: await service.list(req.params.movieId) });
const create = async (req, res) => success(res, 201, 'Comment created.', { comment: await service.create(req.user.id, req.params.movieId, req.body.comment_text) });
const update = async (req, res) => success(res, 200, 'Comment updated.', { comment: await service.update(req.user.id, req.params.commentId, req.body.comment_text) });
const remove = async (req, res) => { await service.remove(req.user.id, req.params.commentId); return success(res, 200, 'Comment deleted.', {}); };

module.exports = { list, create, update, remove };
