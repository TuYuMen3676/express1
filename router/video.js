const express = require('express');
const videoController = require('../controller/videoController');
const videoLikeCtrl = require('../controller/videoLikeController');
const videoFavCtrl = require('../controller/videoFavController');
const historyCtrl = require('../controller/historyController');
const hotCtrl = require('../controller/hotController');
const searchvideo = require('../controller/searchController');
const forwardCtrl = require('../controller/forwardController');
const videoUpload = require('../middleware/videoUpload');
const { verifyToken } = require('../middleware/auth');
const multerError = require('../middleware/multerError');
const validator = require('../middleware/validator');
const { userAction } = require('../middleware/rateLimit');
const { videoCheck } = require('../utils/videoHelper');
const { ipUpload } = require('../middleware/rateLimit');

const router = express.Router();

router.use((req, res, next) => {
    console.log('>>> 进入 /video 子路由：', req.method, req.url);
    next();
});

// 正常处理
router
    //收藏列表
    .get('/fav  orites', verifyToken(true), videoFavCtrl.listFavorites)
    //上传视频
    .post('/upload', verifyToken(true), ipUpload, videoUpload.single('video'), videoCheck, videoController.uploadVideo)
    //视频列表
    .get('/list', validator.validate(validator.schemas.videoList, 'query'), verifyToken(false), videoController.listVideos)
    // 公开，无需登录
    .get('/hot', hotCtrl.getHot)
    //点赞
    .post('/:id/like', verifyToken(true), videoLikeCtrl.like)
    //喜欢，不喜欢
    .post('/:id/dislike', verifyToken(true), videoLikeCtrl.dislike)
    // 收藏/取消
    .post('/:id/favorite', verifyToken(true), videoFavCtrl.toggleFavorite)
    // 历史记录
    .get('/history', verifyToken(true), historyCtrl.listHistory)
    // 基础查询(未有全文索引)
    .get('/search', searchvideo.searchVideos)
    // 转发
    .post('/:id/forward', verifyToken(true), userAction, forwardCtrl.forwardVideo)
    // 我的转发列表
    .get('/forwards', verifyToken(true), forwardCtrl.listForwards)
    //视频详情
    .get('/:id', verifyToken(false), videoController.getVideo)

// ★ 专门接住 /upload 路由里抛出的任何错误（包括 multer）
router.use('/upload', multerError);

module.exports = router;