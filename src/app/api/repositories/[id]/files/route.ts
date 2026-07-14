import { NextResponse } from 'next/server';
import { getRepositoryById, getRepositoryFile } from '@/lib/repositoryDb';

/**
 * GET /api/repositories/[id]/files?path=...
 * Resolves and reads a source file's contents from the database.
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

    const { searchParams } = new URL(request.url);
    const filePathParam = searchParams.get('path');

    if (!filePathParam) {
      return NextResponse.json({ error: 'File path parameter is required.' }, { status: 400 });
    }

    // 1. Fetch Repository Details to ensure it exists
    const repo = await getRepositoryById(repoId);
    if (!repo) {
      return NextResponse.json({ error: 'Repository not found.' }, { status: 404 });
    }

    // 2. Fetch File Content from database
    const file = await getRepositoryFile(repoId, filePathParam);
    if (!file) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    return NextResponse.json({
      content: file.content,
      filePath: filePathParam,
      language: file.language || 'plaintext'
    });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to read repository file.' },
      { status: 500 }
    );
  }
}
