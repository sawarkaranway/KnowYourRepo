const fs = require('fs')
const path = require('path')

// Folders to ignore entirely
const IGNORE_DIRS = ['node_modules', '.git', 'dist', 'build', 'out', 'package-lock.json', '.venv', 'venv', 'target']

// Allowed programming, styling and config file extensions
const ALLOWED_EXT = [
  '.js', '.jsx', '.ts', '.tsx', 
  '.py', '.java', '.go', '.rs', 
  '.c', '.cpp', '.h', '.hpp',
  '.html', '.css', '.json', '.md',
  '.sh', '.yaml', '.yml'
]

function readFilesRecursively(dirPath) {
  let results = []

  if (!fs.existsSync(dirPath)) {
    return results
  }

  const files = fs.readdirSync(dirPath)

  for (const file of files) {
    const fullPath = path.join(dirPath, file)
    
    try {
      const stat = fs.statSync(fullPath)

      if (stat.isDirectory()) {
        if (IGNORE_DIRS.includes(file)) continue
        results = results.concat(readFilesRecursively(fullPath))
      } else {
        const ext = path.extname(file).toLowerCase()
        const base = path.basename(file).toLowerCase()

        // Skip lock files or large log files
        if (base === 'package-lock.json' || base === 'yarn.lock' || base === 'pnpm-lock.yaml') {
          continue
        }

        if (ALLOWED_EXT.includes(ext) || ALLOWED_EXT.includes(base)) {
          // Check file size to avoid loading huge files (e.g. over 500KB) into memory
          if (stat.size > 500000) {
            continue
          }
          
          const content = fs.readFileSync(fullPath, 'utf-8')
          
          // Store relative path rather than absolute path so it looks clean in responses and citations
          results.push({
            file: fullPath,
            content
          })
        }
      }
    } catch (e) {
      // Ignore files that fail to read (e.g., permissions, broken symlinks)
      continue
    }
  }

  return results
}

module.exports = { readFilesRecursively }