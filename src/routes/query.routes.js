const express = require('express')
const { handleSearch, handleChat, handleReadme } = require('../controllers/query.controller')

const router = express.Router()

router.post('/search', handleSearch)
router.post('/chat', handleChat)
router.post('/readme', handleReadme)

module.exports = router