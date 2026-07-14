const express = require('express')
const cors = require('cors')
const path = require('path')

const app = express()

// Global Middleware
app.use(cors())
app.use(express.json())

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../public')))

const repoRoutes = require('./routes/repo.routes')
const queryRoutes = require('./routes/query.routes')

app.use('/repo', repoRoutes)
app.use('/query', queryRoutes)

module.exports = app