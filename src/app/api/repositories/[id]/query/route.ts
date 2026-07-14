import { NextResponse } from 'next/server';
import { getRepositoryById } from '@/lib/repositoryDb';
import { generateEmbedding } from '@/lib/embeddings';
import { cosineSimilarity } from '@/lib/similarity';
import {
  getChunksForSimilaritySearch,
  createConversation,
  getMessagesByConversation,
  saveMessage
} from '@/lib/chatDb';
import { generateAnswer } from '@/lib/gemini';
import { z } from 'zod';

const querySchema = z.object({
  question: z.string().min(1, 'Question cannot be empty.'),
  conversationId: z.union([z.number(), z.string()]).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const repoId = parseInt(params.id);
    if (isNaN(repoId)) {
      return NextResponse.json({ error: 'Invalid repository ID.' }, { status: 400 });
    }

    const body = await request.json();
    const validationResult = querySchema.safeParse(body);
    if (!validationResult.success) {
      const errorMsg = validationResult.error.errors[0]?.message || 'Invalid request body';
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { question, conversationId } = validationResult.data;

    // 1. Validate Repository State
    const repo = await getRepositoryById(repoId);
    if (!repo) {
      return NextResponse.json({ error: 'Repository not found.' }, { status: 404 });
    }

    if (repo.status !== 'READY') {
      return NextResponse.json(
        { error: `Repository is not ready. Current status: ${repo.status}` },
        { status: 400 }
      );
    }

    // 2. Generate Question Embedding
    const queryVector = await generateEmbedding(question);

    // 3. Load Repository Chunks
    const dbChunks = await getChunksForSimilaritySearch(repoId);
    if (dbChunks.length === 0) {
      return NextResponse.json(
        { error: 'No code chunks found. Please re-analyze the repository.' },
        { status: 400 }
      );
    }

    // 4. Calculate Cosine Similarities
    const scoredChunks = dbChunks.map((chunk) => {
      const similarity = cosineSimilarity(queryVector, chunk.embedding);
      return {
        file_path: chunk.file_path,
        start_line: chunk.start_line,
        end_line: chunk.end_line,
        content: chunk.content,
        similarity
      };
    });

    // Sort descending and select top 6 chunks
    scoredChunks.sort((a, b) => b.similarity - a.similarity);
    const topChunks = scoredChunks.slice(0, 6);

    // 5. Manage Conversation thread
    let convoId: number;
    if (conversationId) {
      convoId = typeof conversationId === 'string' ? parseInt(conversationId) : conversationId;
    } else {
      // Create new thread. Title is a snippet of the first question
      const title = question.length > 40 ? question.slice(0, 37) + '...' : question;
      convoId = await createConversation(repoId, title);
    }

    // 6. Load Conversation history for prompt sequence
    const historyMessages = await getMessagesByConversation(convoId);
    // Map to simple structure { role, content } expected by gemini wrapper
    const mappedHistory = historyMessages.map((msg) => ({
      role: msg.role,
      content: msg.content
    }));

    // 7. Call Gemini for RAG answer
    const answer = await generateAnswer(question, topChunks, mappedHistory);

    // 8. Format sources list for database storage
    const sources = topChunks.map((chunk) => ({
      filePath: chunk.file_path,
      startLine: chunk.start_line,
      endLine: chunk.end_line,
      score: parseFloat(chunk.similarity.toFixed(4)) // Round to 4 decimal places
    }));

    // 9. Save messages to PostgreSQL
    await saveMessage(convoId, 'user', question);
    await saveMessage(convoId, 'assistant', answer, sources);

    // 10. Return result
    return NextResponse.json({
      answer,
      conversationId: convoId,
      sources
    });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'An error occurred during query generation.' },
      { status: 500 }
    );
  }
}
