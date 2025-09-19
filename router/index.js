const express = require('express')
const router = express.Router()
router.use('/user', require('./user'))//引入user子路由
router.use('/video', require('./video'))//引入video子路由
router.use('/follow', require('./follow'))//引入follow子路由
router.use('/comment', require('./comment'))//引入comment子路由
module.exports = router