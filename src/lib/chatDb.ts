import { query } from './db';

export interface Conversation {
  id: number;
  repository_id: number;
  title: string;
  created_at: Date;
}

export interface Message {
  id: number;
  conversation_id: number;
  role: 'user' | 'assistant';
  content: string;
  sources: any; // JSONB storage of citations
  created_at: Date;
}

/**
 * Creates a new conversation thread for a repository.
 */
export async function createConversation(repoId: number, title: string): Promise<number> {
  const result = await query(
    'INSERT INTO conversations (repository_id, title) VALUES ($1, $2) RETURNING id',
    [repoId, title]
  );
  return result.rows[0].id;
}

/**
 * Deletes a conversation and all its nested messages due to cascade constraints.
 */
export async function deleteConversation(convoId: number): Promise<void> {
  await query('DELETE FROM conversations WHERE id = $1', [convoId]);
}

/**
 * Lists all conversations related to a specific repository.
 */
export async function getConversationsByRepo(repoId: number): Promise<Conversation[]> {
  const result = await query(
    'SELECT * FROM conversations WHERE repository_id = $1 ORDER BY created_at DESC',
    [repoId]
  );
  return result.rows as Conversation[];
}

/**
 * Inserts a message (from user or assistant) into the database.
 */
export async function saveMessage(
  convoId: number,
  role: 'user' | 'assistant',
  content: string,
  sources: any = null
): Promise<number> {
  const result = await query(
    'INSERT INTO messages (conversation_id, role, content, sources) VALUES ($1, $2, $3, $4) RETURNING id',
    [convoId, role, content, sources ? JSON.stringify(sources) : null]
  );
  return result.rows[0].id;
}

/**
 * Retrieves the full chronological message log for a conversation thread.
 */
export async function getMessagesByConversation(convoId: number): Promise<Message[]> {
  const result = await query(
    'SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
    [convoId]
  );
  
  return result.rows.map(row => ({
    ...row,
    sources: typeof row.sources === 'string' ? JSON.parse(row.sources) : row.sources
  })) as Message[];
}

interface DBChunk {
  id: number;
  file_path: string;
  start_line: number;
  end_line: number;
  content: string;
  embedding: number[];
}

/**
 * Retrieves all code chunks and their embeddings for similarity calculations.
 */
export async function getChunksForSimilaritySearch(repoId: number): Promise<DBChunk[]> {
  const result = await query(
    'SELECT id, file_path, start_line, end_line, content, embedding FROM code_chunks WHERE repository_id = $1',
    [repoId]
  );

  return result.rows.map(row => ({
    id: row.id,
    file_path: row.file_path,
    start_line: row.start_line,
    end_line: row.end_line,
    content: row.content,
    embedding: typeof row.embedding === 'string' ? JSON.parse(row.embedding) : row.embedding
  }));
}
