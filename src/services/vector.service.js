const fs = require('fs')
const path = require('path')
const { cosineSimilarity } = require('../utils/similarity')

const DB_DIR = path.join(__dirname, '../../data')
const DB_PATH = path.join(DB_DIR, 'vector_store.json')

// Ensure db directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true })
}

// Initial structure if file doesn't exist
if (!fs.existsSync(DB_PATH)) {
  fs.writeFileSync(DB_PATH, JSON.stringify({ documents: [] }, null, 2))
}

function loadDB() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf-8')
    return JSON.parse(data)
  } catch (err) {
    return { documents: [] }
  }
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2))
}

async function clearCollection() {
  saveDB({ documents: [] })
}

async function addDocuments(items) {
  const db = loadDB()
  
  // Format items and add to database
  items.forEach(item => {
    db.documents.push({
      id: item.id,
      embedding: item.embedding,
      document: item.document,
      metadata: item.metadata || {}
    })
  })

  saveDB(db)
}

async function queryDocuments(queryEmbedding, nResults = 5) {
  const db = loadDB()
  
  if (!db.documents || db.documents.length === 0) {
    return []
  }

  // Calculate cosine similarity for all documents
  const scoredDocs = db.documents.map(doc => {
    const score = cosineSimilarity(queryEmbedding, doc.embedding)
    return {
      id: doc.id,
      document: doc.document,
      metadata: doc.metadata,
      score: score
    }
  })

  // Sort descending by score
  scoredDocs.sort((a, b) => b.score - a.score)

  // Return top N
  return scoredDocs.slice(0, nResults)
}

async function getAllDocuments() {
  const db = loadDB()
  return db.documents || []
}

module.exports = {
  clearCollection,
  addDocuments,
  queryDocuments,
  getAllDocuments
}