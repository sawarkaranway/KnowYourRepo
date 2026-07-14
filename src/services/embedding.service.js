const { pipeline } = require('@xenova/transformers')

let extractor = null

async function loadModel() {
  if (!extractor) {
    extractor = await pipeline(
      'feature-extraction',
      'Xenova/all-MiniLM-L6-v2'
    )
  }
}

async function generateEmbedding(text) {
  await loadModel()

  const result = await extractor(text)

  // result is nested → flatten it
  const embedding = Array.from(result.data)

  return embedding
}

module.exports = { generateEmbedding }