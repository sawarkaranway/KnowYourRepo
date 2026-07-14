import { NextResponse } from 'next/server';
import { getConversationsByRepo, createConversation } from '@/lib/chatDb';
import { z } from 'zod';

/**
 * GET /api/repositories/[id]/conversations
 * Returns all chat conversations belonging to a repository.
 */
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const repoId = parseInt(params.id);
    if (isNaN(repoId)) {
      return NextResponse.json({ error: 'Invalid repository ID.' }, { status: 400 });
    }

    const conversations = await getConversationsByRepo(repoId);
    return NextResponse.json(conversations);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to retrieve conversations.' },
      { status: 550 }
    );
  }
}

const createConvoSchema = z.object({
  title: z.string().min(1, 'Title is required.').max(100),
});

/**
 * POST /api/repositories/[id]/conversations
 * Creates a new empty conversation manually.
 */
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
    const validation = createConvoSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error.errors[0]?.message }, { status: 400 });
    }

    const convoId = await createConversation(repoId, validation.data.title);
    
    return NextResponse.json({
      id: convoId,
      repository_id: repoId,
      title: validation.data.title,
      created_at: new Date()
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to create conversation.' },
      { status: 500 }
    );
  }
}
