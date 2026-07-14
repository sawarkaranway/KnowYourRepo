import fs from 'fs';
import path from 'path';

// Directories to ignore during scanning
const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  'dist',
  'build',
  'coverage',
  'vendor',
  'target',
  'out',
  '__pycache__'
]);

// Exact filenames to ignore
const IGNORED_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'cargo.lock',
  'go.sum',
  'composer.lock',
  'gemfile.lock'
]);

// Ignored extensions (binaries, multimedia, etc.)
const IGNORED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.ico', '.pdf', '.zip', '.tar', '.gz',
  '.rar', '.7z', '.exe', '.dll', '.so', '.dylib', '.bin', '.db', '.sqlite', '.woff', '.woff2',
  '.ttf', '.eot', '.mp3', '.mp4', '.wav', '.mov', '.avi'
]);

// Supported programming, scripting, and configuration extensions mapped to their standard names
const EXTENSION_LANGUAGE_MAP: Record<string, string> = {
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.py': 'python',
  '.java': 'java',
  '.c': 'c',
  '.cpp': 'cpp',
  '.h': 'c',
  '.hpp': 'cpp',
  '.cs': 'csharp',
  '.go': 'go',
  '.rs': 'rust',
  '.php': 'php',
  '.rb': 'ruby',
  '.kt': 'kotlin',
  '.sql': 'sql',
  '.html': 'html',
  '.css': 'css',
  '.scss': 'scss',
  '.json': 'json',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.md': 'markdown',
  '.sh': 'shell',
  '.prisma': 'prisma'
};

/**
 * Detects the programming language based on extension or special filename.
 */
export function detectLanguage(filePath: string): string {
  const base = path.basename(filePath).toLowerCase();
  
  if (base === 'dockerfile') return 'dockerfile';
  if (base.startsWith('.env')) return 'dotenv';
  
  const ext = path.extname(filePath).toLowerCase();
  return EXTENSION_LANGUAGE_MAP[ext] || 'plaintext';
}

interface ScannedFile {
  absolutePath: string;
  relativePath: string;
  language: string;
}

/**
 * Recursively scans a directory for files to ingest, applying constraints on sizes and counts.
 */
export function scanRepository(
  repoPath: string,
  maxFiles = Number(process.env.MAX_REPOSITORY_FILES) || 500,
  maxSizeKb = Number(process.env.MAX_FILE_SIZE_KB) || 200
): ScannedFile[] {
  const files: ScannedFile[] = [];

  function traverse(currentDir: string) {
    if (files.length >= maxFiles) return;

    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      if (files.length >= maxFiles) break;

      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        traverse(fullPath);
      } else if (entry.isFile()) {
        const baseName = entry.name.toLowerCase();
        
        // Skip ignored filenames and minified assets
        if (IGNORED_FILES.has(baseName) || baseName.includes('.min.js') || baseName.includes('.min.css')) {
          continue;
        }

        const ext = path.extname(entry.name).toLowerCase();
        
        // Ensure the extension is not explicitly ignored, and check if it matches a supported extension or name (like Dockerfile)
        const isSupported = baseName === 'dockerfile' || baseName.startsWith('.env') || EXTENSION_LANGUAGE_MAP[ext] !== undefined;
        
        if (!isSupported || IGNORED_EXTENSIONS.has(ext)) {
          continue;
        }

        try {
          const stats = fs.statSync(fullPath);
          const sizeKb = stats.size / 1024;
          
          if (sizeKb > maxSizeKb) {
            console.log(`[File Filter] Skipped large file ${entry.name} (${sizeKb.toFixed(1)} KB)`);
            continue;
          }

          const relativePath = path.relative(repoPath, fullPath).replace(/\\/g, '/');
          const language = detectLanguage(fullPath);

          files.push({
            absolutePath: fullPath,
            relativePath,
            language
          });
        } catch (e) {
          // Skip file if unable to inspect or read stats
          continue;
        }
      }
    }
  }

  traverse(repoPath);
  return files;
}
