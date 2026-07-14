import { query } from './db';
import { CodeChunk } from './chunker';

export interface Repository {
  id: number;
  github_url: string;
  owner: string;
  name: string;
  status: 'PROCESSING' | 'READY' | 'FAILED';
  local_path: string | null;
  total_files: number;
  total_chunks: number;
  created_at: Date;
}

/**
 * Creates a new repository record or resets an existing one if the URL was already analyzed.
 * Returns the repository ID.
 */
export async function createOrResetRepository(githubUrl: string, owner: string, name: string): Promise<number> {
  // Check if it already exists
  const existing = await query('SELECT id FROM repositories WHERE github_url = $1', [githubUrl]);

  if (existing.rows.length > 0) {
    const id = existing.rows[0].id;
    
    // Wipe out all other database repositories
    await query('DELETE FROM repositories WHERE id != $1', [id]);

    // Reset status to PROCESSING and clear counts
    await query(
      `UPDATE repositories 
       SET owner = $1, name = $2, status = 'PROCESSING', local_path = NULL, total_files = 0, total_chunks = 0 
       WHERE id = $3`,
      [owner, name, id]
    );
    // Delete old chunks to ensure we don't have duplicates
    await deleteRepositoryChunks(id);
    await deleteRepositoryFiles(id);
    return id;
  }

  // Delete all previous database repositories as a new link is entered
  await query('DELETE FROM repositories');

  // Insert a new record
  const result = await query(
    `INSERT INTO repositories (github_url, owner, name, status) 
     VALUES ($1, $2, $3, 'PROCESSING') 
     RETURNING id`,
    [githubUrl, owner, name]
  );

  return result.rows[0].id;
}

/**
 * Updates the status of a repository (e.g. to FAILED or READY).
 */
export async function updateRepositoryStatus(repoId: number, status: 'PROCESSING' | 'READY' | 'FAILED'): Promise<void> {
  await query('UPDATE repositories SET status = $1 WHERE id = $2', [status, repoId]);
}

/**
 * Saves repository final stats and updates status to READY.
 */
export async function saveRepositoryProcessedData(
  repoId: number,
  localPath: string,
  totalFiles: number,
  totalChunks: number
): Promise<void> {
  await query(
    `UPDATE repositories 
     SET status = 'READY', local_path = $1, total_files = $2, total_chunks = $3 
     WHERE id = $4`,
    [localPath, totalFiles, totalChunks, repoId]
  );
}

/**
 * Bulk stores code chunks and their embeddings in the database.
 */
export async function saveCodeChunks(repoId: number, chunks: CodeChunk[], embeddings: number[][]): Promise<void> {
  if (chunks.length !== embeddings.length) {
    throw new Error('Mismatch between chunk count and embedding count.');
  }

  // Insert chunks in loop with raw SQL query parameters
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const embedding = embeddings[i];

    await query(
      `INSERT INTO code_chunks (repository_id, file_path, language, content, start_line, end_line, embedding)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        repoId,
        chunk.filePath,
        chunk.language,
        chunk.content,
        chunk.startLine,
        chunk.endLine,
        JSON.stringify(embedding) // Store floats array as JSONB string
      ]
    );
  }
}

/**
 * Fetches a repository record by ID.
 */
export async function getRepositoryById(repoId: number): Promise<Repository | null> {
  const result = await query('SELECT * FROM repositories WHERE id = $1', [repoId]);
  if (result.rows.length === 0) return null;
  return result.rows[0] as Repository;
}

/**
 * Deletes all chunks associated with a repository.
 */
export async function deleteRepositoryChunks(repoId: number): Promise<void> {
  await query('DELETE FROM code_chunks WHERE repository_id = $1', [repoId]);
}

/**
 * Deletes all files associated with a repository.
 */
export async function deleteRepositoryFiles(repoId: number): Promise<void> {
  await query('DELETE FROM repository_files WHERE repository_id = $1', [repoId]);
}

/**
 * Saves all scanned repository files into the database.
 */
export async function saveRepositoryFiles(
  repoId: number,
  files: Array<{ filePath: string; content: string; language: string }>
): Promise<void> {
  for (const file of files) {
    await query(
      `INSERT INTO repository_files (repository_id, file_path, language, content)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (repository_id, file_path) 
       DO UPDATE SET content = EXCLUDED.content, language = EXCLUDED.language`,
      [repoId, file.filePath, file.language, file.content]
    );
  }
}

/**
 * Retrieves a single file from the database.
 */
export async function getRepositoryFile(
  repoId: number,
  filePath: string
): Promise<{ content: string; language: string } | null> {
  const result = await query(
    'SELECT content, language FROM repository_files WHERE repository_id = $1 AND file_path = $2',
    [repoId, filePath]
  );
  if (result.rows.length === 0) return null;
  return result.rows[0] as { content: string; language: string };
}
