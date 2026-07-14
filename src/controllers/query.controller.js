const { searchRelevantChunks, chatWithRepo, generateRepoReadme } = require('../services/query.service')

async function handleSearch(req, res) {
  try {
    const { question, limit } = req.body

    if (!question) {
      return res.status(400).json({ error: 'Question or search query is required' })
    }

    const results = await searchRelevantChunks(question, parseInt(limit) || 5)
    res.json({ results })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

async function handleChat(req, res) {
  try {
    const { question, history, apiKey } = req.body

    if (!question) {
      return res.status(400).json({ error: 'Question is required' })
    }

    // Capture the custom user API key if passed, otherwise default to env var
    const apiToken = apiKey || process.env.GEMINI_API_KEY
    if (!apiToken) {
      return res.status(400).json({
        error: 'Gemini API Key is missing. Please set it in your environment or provide it in the settings.'
      })
    }

    const response = await chatWithRepo(question, history || [], apiToken)
    res.json(response)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

async function handleReadme(req, res) {
  try {
    const { apiKey } = req.body

    const apiToken = apiKey || process.env.GEMINI_API_KEY
    if (!apiToken) {
      return res.status(400).json({
        error: 'Gemini API Key is missing. Please set it in your environment or provide it in the settings.'
      })
    }

    const readme = await generateRepoReadme(apiToken)
    res.json({ readme })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

module.exports = {
  handleSearch,
  handleChat,
  handleReadme
}