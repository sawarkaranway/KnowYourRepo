const simpleGit = require('simple-git')
const path = require('path')
const fs = require('fs')

const { readFilesRecursively } = require('../utils/filereader')
const { chunkCode } = require('../utils/chunker')
const { generateEmbedding } = require('./embedding.service')
const { clearCollection, addDocuments } = require('./vector.service')

const git = simpleGit()
const REPO_DIR = path.join(__dirname, '../../repos')

// Ensure repos directory exists
if (!fs.existsSync(REPO_DIR)) {
  fs.mkdirSync(REPO_DIR, { recursive: true })
}

/**
 * Clones a Git repository from a URL to local storage.
 * If already cloned, returns the existing path.
 */
async function cloneRepo(repoUrl) {
  try {
    let cleanUrl = repoUrl.trim()
    if (cleanUrl.endsWith('/')) {
      cleanUrl = cleanUrl.slice(0, -1)
    }

    const repoName = cleanUrl.split('/').pop().replace('.git', '')
    const repoPath = path.join(REPO_DIR, repoName)

    if (fs.existsSync(repoPath)) {
      return repoPath
    }

    await git.clone(repoUrl, repoPath)
    return repoPath
  } catch (err) {
    throw new Error('Error cloning repository: ' + err.message)
  }
}

/**
 * Reads all code files in the repo, chunks them, creates vector embeddings,
 * and loads them into our custom local vector database.
 */
async function processRepo(repoPath) {
  try {
    // 1. Read files
    const files = readFilesRecursively(repoPath)
    if (files.length === 0) {
      throw new Error('No supported code or text files found in the repository.')
    }

    // 2. Chunk files
    const chunks = chunkCode(files)

    // 3. Clear existing vector index
    await clearCollection()

    // 4. Generate embeddings and batch insert into local Vector DB
    const dbItems = []
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]
      const relativePath = path.relative(repoPath, chunk.file).replace(/\\/g, '/')
      
      const embedding = await generateEmbedding(chunk.chunk)
      
      dbItems.push({
        id: `chunk-${i}`,
        embedding,
        document: chunk.chunk,
        metadata: {
          file: relativePath,
          startLine: chunk.startLine,
          endLine: chunk.endLine
        }
      })
    }

    if (dbItems.length > 0) {
      await addDocuments(dbItems)
    }

    return {
      totalFiles: files.length,
      totalChunks: chunks.length,
      repoName: path.basename(repoPath)
    }
  } catch (err) {
    throw new Error('Error processing repository: ' + err.message)
  }
}

module.exports = {
  cloneRepo,
  processRepo
}