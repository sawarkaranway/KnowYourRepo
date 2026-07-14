import { GoogleGenerativeAI } from '@google/generative-ai';

const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'gemini-embedding-001';

/**
 * Generates a vector embedding for a single text input (e.g. a search query or question).
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined. Please set it in your environment variables.');
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });
    
    const result = await model.embedContent(text);
    
    if (!result.embedding || !result.embedding.values) {
      throw new Error('Received an empty embedding from the Google Gemini API.');
    }

    return result.embedding.values;
  } catch (err: any) {
    throw new Error(`Embedding generation failed: ${err.message || err}`);
  }
}

/**
 * Generates vector embeddings for a list of texts in batches to maximize throughput.
 */
export async function generateEmbeddingsBatch(texts: string[], batchSize = 50): Promise<number[][]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined. Please set it in your environment variables.');
  }

  if (texts.length === 0) return [];

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });
    const allEmbeddings: number[][] = [];

    // Slice texts into batches to prevent request size issues
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      
      const result = await model.batchEmbedContents({
        requests: batch.map((txt) => ({
          content: { role: 'user', parts: [{ text: txt }] },
          model: `models/${EMBEDDING_MODEL}` // Required format for Gemini batch API
        })),
      });

      if (!result.embeddings) {
        throw new Error('Received no embeddings from the Google Gemini batch API.');
      }

      const batchEmbeddings = result.embeddings.map((e) => e.values);
      allEmbeddings.push(...batchEmbeddings);
    }

    return allEmbeddings;
  } catch (err: any) {
    throw new Error(`Batch embedding generation failed: ${err.message || err}`);
  }
}
