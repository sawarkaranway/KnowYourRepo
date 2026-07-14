import { NextResponse } from 'next/server';
import { parseGithubUrl, cloneRepository } from '@/lib/github';
import { scanRepository } from '@/lib/fileUtils';
import { chunkRepositoryFiles } from '@/lib/chunker';
import { generateEmbeddingsBatch } from '@/lib/embeddings';
import {
  createOrResetRepository,
  saveCodeChunks,
  saveRepositoryProcessedData,
  updateRepositoryStatus,
  saveRepositoryFiles
} from '@/lib/repositoryDb';
import { z } from 'zod';
import fs from 'fs';

const submitSchema = z.object({
  githubUrl: z.string().url().refine((url) => url.includes('github.com/'), {
    message: 'URL must be a valid GitHub repository link.',
  }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // 1. Input URL Validation
    const validationResult = submitSchema.safeParse(body);
    if (!validationResult.success) {
      const errorMsg = validationResult.error.errors[0]?.message || 'Invalid input parameters';
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { githubUrl } = validationResult.data;

    // 2. Parse GitHub owner and repo name
    const repoInfo = parseGithubUrl(githubUrl);
    if (!repoInfo) {
      return NextResponse.json(
        { error: 'Could not extract repository details from the URL. Please verify the link.' },
        { status: 400 }
      );
    }

    const { owner, name } = repoInfo;

    // 3. Create or Reset Repository DB Row (stores status as PROCESSING)
    const repoId = await createOrResetRepository(githubUrl, owner, name);

    let localPath: string | null = null;
    try {
      // 4. Clone Repository using simple-git
      localPath = await cloneRepository(githubUrl, owner, name);

      // 5. Scan Repository files & filter unwanted ones
      const scannedFiles = scanRepository(localPath);
      
      if (scannedFiles.length === 0) {
        throw new Error('No supported programming files or text assets found in the repository.');
      }

      // 6. Split codebase files into line-based overlapping chunks
      const chunks = chunkRepositoryFiles(scannedFiles);
      if (chunks.length === 0) {
        throw new Error('Could not create any code chunks from the files in the repository.');
      }

      // 7. Generate vector embeddings for all code chunks in batches
      const chunkTexts = chunks.map((c) => c.content);
      const embeddings = await generateEmbeddingsBatch(chunkTexts);

      // 8. Bulk insert code chunks and embeddings in PostgreSQL database
      await saveCodeChunks(repoId, chunks, embeddings);

      // Save repository files in the database
      const filesToSave = scannedFiles.map((file) => ({
        filePath: file.relativePath,
        content: fs.readFileSync(file.absolutePath, 'utf8'),
        language: file.language,
      }));
      await saveRepositoryFiles(repoId, filesToSave);

      // 9. Update Repository entry to status READY
      await saveRepositoryProcessedData(repoId, localPath, scannedFiles.length, chunks.length);

      // 10. Clean up cloned repository from local disk
      try {
        if (localPath && fs.existsSync(localPath)) {
          fs.rmSync(localPath, { recursive: true, force: true });
        }
      } catch (cleanupErr) {
        console.error('Failed to clean up cloned repository directory:', cleanupErr);
      }

      return NextResponse.json({
        id: repoId,
        owner,
        name,
        status: 'READY',
        filesCount: scannedFiles.length,
        chunksCount: chunks.length
      });

    } catch (err: any) {
      // Set status to FAILED in database if processing fails midway
      await updateRepositoryStatus(repoId, 'FAILED');
      
      // Attempt cleanup
      try {
        if (localPath && fs.existsSync(localPath)) {
          fs.rmSync(localPath, { recursive: true, force: true });
        }
      } catch (cleanupErr) {
        // Ignore
      }
      
      return NextResponse.json(
        { error: err.message || 'An error occurred while analyzing the repository.' },
        { status: 500 }
      );
    }

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Internal server error occurred.' },
      { status: 500 }
    );
  }
}
