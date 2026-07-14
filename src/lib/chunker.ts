import fs from 'fs';

export interface CodeChunk {
  content: string;
  filePath: string;
  language: string;
  startLine: number;
  endLine: number;
}

/**
 * Splits a single file's content into lines and groups them into chunks.
 * Handles overlap between consecutive chunks.
 */
export function chunkFile(
  absolutePath: string,
  relativePath: string,
  language: string,
  chunkSize = 80,
  overlap = 10
): CodeChunk[] {
  const content = fs.readFileSync(absolutePath, 'utf-8');
  const lines = content.split('\n');
  const chunks: CodeChunk[] = [];

  // Skip completely empty files
  if (lines.length === 0 || (lines.length === 1 && !lines[0])) {
    return [];
  }

  // If the file fits within one chunk, return it whole
  if (lines.length <= chunkSize) {
    return [{
      content,
      filePath: relativePath,
      language,
      startLine: 1,
      endLine: lines.length
    }];
  }

  // Slide windows of lines
  const step = chunkSize - overlap;
  for (let i = 0; i < lines.length; i += step) {
    const chunkLines = lines.slice(i, i + chunkSize);
    
    if (chunkLines.length === 0) break;

    chunks.push({
      content: chunkLines.join('\n'),
      filePath: relativePath,
      language,
      startLine: i + 1,
      endLine: i + chunkLines.length
    });

    // Stop if we've reached or exceeded the end of the file
    if (i + chunkLines.length >= lines.length) {
      break;
    }
  }

  return chunks;
}

/**
 * Loops through all scanned repository files and creates a combined list of code chunks.
 */
export function chunkRepositoryFiles(
  scannedFiles: Array<{ absolutePath: string; relativePath: string; language: string }>,
  chunkSize = 80,
  overlap = 10
): CodeChunk[] {
  const allChunks: CodeChunk[] = [];

  for (const file of scannedFiles) {
    try {
      const chunks = chunkFile(file.absolutePath, file.relativePath, file.language, chunkSize, overlap);
      allChunks.push(...chunks);
    } catch (err) {
      console.error(`[Chunker] Error processing file ${file.relativePath}:`, err);
    }
  }

  return allChunks;
}
