const express = require('express')
const { handleCloneRepo, handleProcessRepo } = require('../controllers/repo.controller')

const router = express.Router()

router.post('/clone', handleCloneRepo)
router.post('/process', handleProcessRepo)

module.exports = router