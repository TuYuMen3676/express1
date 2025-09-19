const express = require('express');
const videoController = require('../controller/videoController');
const videoUpload = require('../middleware/videoUpload');
const { verifyToken } = require('../middleware/auth');
const multerError = require('../middleware/multerError');
const videoLikeCtrl = require('../controller/videoLikeController');
const videoFavCtrl = require('../controller/videoFavController');
const hotCtrl = require('../controller/hotController'); // 路径按实际来

const router = express.Router();

// 正常处理
router
    .get('/favorites', verifyToken(true), videoFavCtrl.listFavorites)
    .post('/upload', verifyToken(true), videoUpload.single('video'), videoController.uploadVideo)
    .get('/list', verifyToken(false), videoController.listVideos)
    .get('/hot', hotCtrl.getHot)   // 公开，无需登录
    .post('/:id/like', verifyToken(true), videoLikeCtrl.like)
    .post('/:id/dislike', verifyToken(true), videoLikeCtrl.dislike)
    .post('/:id/favorite', verifyToken(true), videoFavCtrl.toggleFavorite)   // 收藏/取消
    .get('/:id', verifyToken(false), videoController.getVideo)
// ★ 专门接住 /upload 路由里抛出的任何错误（包括 multer）
router.use('/upload', multerError);

module.exports = router;