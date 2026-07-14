import { NextResponse } from 'next/server';
import { getRepositoryById } from '@/lib/repositoryDb';
import { query } from '@/lib/db';

/**
 * GET /api/repositories/[id]
 * Returns repository metadata and the list of unique files parsed.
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

    // 1. Fetch Repository details
    const repo = await getRepositoryById(repoId);
    if (!repo) {
      return NextResponse.json({ error: 'Repository not found.' }, { status: 404 });
    }

    // 2. Fetch file paths stored for this repo
    const filesResult = await query(
      'SELECT file_path, language FROM repository_files WHERE repository_id = $1 ORDER BY file_path ASC',
      [repoId]
    );

    const files = filesResult.rows.map((row) => ({
      path: row.file_path,
      language: row.language
    }));

    return NextResponse.json({
      repository: repo,
      files
    });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to retrieve repository details.' },
      { status: 500 }
    );
  }
}
