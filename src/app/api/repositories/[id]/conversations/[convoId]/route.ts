import { NextResponse } from 'next/server';
import { getMessagesByConversation, deleteConversation } from '@/lib/chatDb';

/**
 * GET /api/repositories/[id]/conversations/[convoId]
 * Returns all messages within a conversation thread.
 */
export async function GET(
  request: Request,
  { params }: { params: { convoId: string } }
) {
  try {
    const convoId = parseInt(params.convoId);
    if (isNaN(convoId)) {
      return NextResponse.json({ error: 'Invalid conversation ID.' }, { status: 400 });
    }

    const messages = await getMessagesByConversation(convoId);
    return NextResponse.json(messages);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to retrieve messages.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/repositories/[id]/conversations/[convoId]
 * Deletes a conversation thread.
 */
export async function DELETE(
  request: Request,
  { params }: { params: { convoId: string } }
) {
  try {
    const convoId = parseInt(params.convoId);
    if (isNaN(convoId)) {
      return NextResponse.json({ error: 'Invalid conversation ID.' }, { status: 400 });
    }

    await deleteConversation(convoId);
    return NextResponse.json({ success: true, message: 'Conversation deleted successfully.' });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to delete conversation.' },
      { status: 500 }
    );
  }
}
