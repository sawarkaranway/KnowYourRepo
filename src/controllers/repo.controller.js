const { cloneRepo, processRepo } = require('../services/repo.service')

async function handleCloneRepo(req, res) {
  try {
    const { url } = req.body

    if (!url) {
      return res.status(400).json({ error: 'Repository URL is required' })
    }

    const repoPath = await cloneRepo(url)
    res.json({
      message: 'Repository cloned successfully',
      path: repoPath
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

async function handleProcessRepo(req, res) {
  try {
    const { url } = req.body

    if (!url) {
      return res.status(400).json({ error: 'Repository URL is required' })
    }

    const repoPath = await cloneRepo(url)
    const result = await processRepo(repoPath)

    res.json({
      message: 'Repository processed successfully',
      ...result
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

module.exports = {
  handleCloneRepo,
  handleProcessRepo
}
