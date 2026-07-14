const { generateEmbedding } = require('./embedding.service')
const { queryDocuments, getAllDocuments } = require('./vector.service')
const { callGemini } = require('./gemini.service')

/**
 * Searches the local vector store for the top-k most relevant code chunks.
 */
async function searchRelevantChunks(question, topK = 5) {
  const queryEmbedding = await generateEmbedding(question)
  const results = await queryDocuments(queryEmbedding, topK)
  return results
}

/**
 * Chats with the repository. Retrieves context, builds the prompt,
 * and calls Gemini with history.
 */
async function chatWithRepo(question, history, apiKey) {
  // 1. Get relevant code chunks for context
  const relevantChunks = await searchRelevantChunks(question, 6)

  // 2. Format the context
  let context = ''
  const sources = []

  relevantChunks.forEach((item, index) => {
    const file = item.metadata.file
    const start = item.metadata.startLine
    const end = item.metadata.endLine

    context += `--- File: ${file} (Lines ${start}-${end}) ---\n${item.document}\n\n`
    
    sources.push({
      id: index + 1,
      file,
      startLine: start,
      endLine: end,
      snippet: item.document.slice(0, 300) + (item.document.length > 300 ? '...' : '')
    })
  })

  // 3. Format the conversation history for Gemini
  const contents = []
  history.forEach(msg => {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    })
  })

  // 4. Construct prompt with current context and query
  const prompt = `Use the following CODE CONTEXT from the repository to answer the USER QUESTION.

CODE CONTEXT:
${context || 'No specific code context retrieved.'}

USER QUESTION:
${question}

INSTRUCTIONS:
- Explain clearly, code-focusedly, and like a human developer.
- Do NOT start with phrases like "Based on the context provided...".
- Quote specific file names and code logic directly where applicable.
- If the code context does not contain the answer, say so, but provide a helpful developer response using general software engineering knowledge while clearly distinguishing between what is inside the repository vs general suggestions.`

  contents.push({
    role: 'user',
    parts: [{ text: prompt }]
  })

  const systemInstruction = 'You are a senior software developer assisting a colleague. Be precise, helpful, and direct. Explain code architecture and implementations naturally, writing clean and readable markdown code blocks.'

  // 5. Call Gemini API
  const answer = await callGemini(contents, systemInstruction, apiKey)

  return {
    answer,
    sources
  }
}

/**
 * Analyzes the repository structure and key files from the database to generate
 * a professional, human-style README.md.
 */
async function generateRepoReadme(apiKey) {
  // 1. Retrieve all chunks/files from the vector database
  const allDocs = await getAllDocuments()
  if (allDocs.length === 0) {
    throw new Error('No repository data found. Please clone and process a repository first.')
  }

  // 2. Extract project structure (list of unique file paths)
  const filesList = [...new Set(allDocs.map(doc => doc.metadata.file))].sort()

  // 3. Find files that describe project setup or key configuration
  let configContext = ''
  
  // Try to find package.json, server.js, app.js, main.py, requirements.txt, go.mod, etc.
  const criticalFiles = ['package.json', 'server.js', 'app.js', 'main.py', 'requirements.txt', 'go.mod', 'cargo.toml']
  
  for (const filename of criticalFiles) {
    const matchingDocs = allDocs.filter(doc => doc.metadata.file.toLowerCase().includes(filename.toLowerCase()))
    if (matchingDocs.length > 0) {
      // Concatenate the chunks for this file
      const fileContent = matchingDocs
        .sort((a, b) => a.metadata.startLine - b.metadata.startLine)
        .map(doc => doc.document)
        .join('\n')
      
      configContext += `--- File Content: ${filename} ---\n${fileContent.slice(0, 2000)}\n\n`
    }
  }

  // 4. Construct prompt for README generation
  const readmePrompt = `Generate a detailed and professional README.md for the repository.

REPOSITORY FILES:
${filesList.map(f => `- ${f}`).join('\n')}

KEY SYSTEM FILES DETAIL:
${configContext || 'No package configs/main entry files found.'}

INSTRUCTIONS:
- Write a clean, modern, and highly readable README.md.
- Ensure it reads like a human developer wrote it. Avoid AI clichés like "This repository is a...", "Welcome to the...", or "Key Features include:".
- Describe the project layout and architecture in a dedicated section.
- Provide step-by-step setup, installation, and usage instructions based on the files present (e.g. if package.json is present, show npm install/start; if requirements.txt is present, show pip install).
- Explain core mechanics (e.g. RAG, Vector Search, Gemini integration) if you see them in the repository files.
- Return ONLY the README.md markdown text, without any surrounding comments or wrapping code blocks (e.g. do not wrap in \`\`\`markdown).\n`

  const contents = [
    {
      role: 'user',
      parts: [{ text: readmePrompt }]
    }
  ]

  const systemInstruction = 'You are a principal technical architect. Write clean, direct, and readable documentation. Never use fluff or introductory remarks.'

  const readme = await callGemini(contents, systemInstruction, apiKey)
  return readme
}

module.exports = {
  searchRelevantChunks,
  chatWithRepo,
  generateRepoReadme
}