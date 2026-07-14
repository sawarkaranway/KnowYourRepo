import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Interface representing a code chunk used for RAG context.
 */
interface ContextChunk {
  file_path: string;
  start_line: number;
  end_line: number;
  content: string;
}

/**
 * Interface representing past messages in a conversation.
 */
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Uses Gemini to generate a code-based answer using retrieved code chunks and chat history.
 */
export async function generateAnswer(
  question: string,
  contextChunks: ContextChunk[],
  history: ChatMessage[]
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined. Please set it in your environment variables.');
  }

  const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const genAI = new GoogleGenerativeAI(apiKey);

  const systemInstruction = `You are an AI assistant helping developers understand a GitHub repository.
Answer the user's question using only the repository code provided below.
Do not invent files, functions, APIs, or implementation details.
If the provided repository code is insufficient to answer the question, clearly say so.
Mention relevant file paths when explaining the answer.
Explain code in a beginner-friendly way.`;

  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: systemInstruction
  });

  // 1. Format the codebase chunks into a single context string
  let context = '';
  for (const chunk of contextChunks) {
    context += `--- File: ${chunk.file_path} (Lines ${chunk.start_line}-${chunk.end_line}) ---\n${chunk.content}\n\n`;
  }

  // 2. Build contents payload mapping 'assistant' to 'model'
  const contents = [];
  
  for (const msg of history) {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    });
  }

  // 3. Append the final user prompt with context boundaries
  const currentPrompt = `Repository Context:
${context || 'No matching code context was found in the database.'}

User Question:
${question}

Answer:`;

  contents.push({
    role: 'user',
    parts: [{ text: currentPrompt }]
  });

  try {
    const result = await model.generateContent({
      contents,
      generationConfig: {
        temperature: 0.2
      }
    });

    const responseText = result.response?.text();
    if (!responseText) {
      throw new Error('Received an empty response from the Gemini generation API.');
    }

    return responseText;
  } catch (err: any) {
    throw new Error(`Gemini text generation failed: ${err.message || err}`);
  }
}
