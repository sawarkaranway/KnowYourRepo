import simpleGit from 'simple-git';
import path from 'path';
import fs from 'fs';

/**
 * Parses and validates a public GitHub repository URL.
 * Extracts the owner and repository name.
 */
export function parseGithubUrl(url: string): { owner: string; name: string } | null {
  if (!url) return null;

  try {
    const cleanUrl = url.trim();
    // Regular expression to extract owner and repo from typical https GitHub links
    const match = cleanUrl.match(/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)/);
    
    if (!match) return null;

    const owner = match[1];
    let name = match[2];

    // Strip trailing .git, trailing slashes or query parameters
    if (name.endsWith('.git')) {
      name = name.slice(0, -4);
    }
    
    name = name.split(/[?#]/)[0];
    
    if (name.endsWith('/')) {
      name = name.slice(0, -1);
    }

    if (!owner || !name) {
      return null;
    }

    return { owner, name };
  } catch (e) {
    return null;
  }
}

/**
 * Clones a public GitHub repository locally.
 * If the path already exists, it removes it first to guarantee a clean state.
 */
export async function cloneRepository(githubUrl: string, owner: string, name: string): Promise<string> {
  const baseStorage = process.env.REPO_STORAGE_PATH || path.join(process.cwd(), 'repos');
  const localPath = path.join(baseStorage, owner, name);

  try {
    // If the directory already exists, delete it for a clean clone
    if (fs.existsSync(localPath)) {
      fs.rmSync(localPath, { recursive: true, force: true });
    }

    // Ensure the parent directory exists
    fs.mkdirSync(path.dirname(localPath), { recursive: true });

    // Initialize simple-git and clone
    const git = simpleGit();
    await git.clone(githubUrl, localPath, [
      '--depth', '1',          // Shallow clone for speed and space saving
      '--single-branch'        // Clone only the default branch
    ]);

    return localPath;
  } catch (err: any) {
    // Attempt cleanup if folder was created partially
    if (fs.existsSync(localPath)) {
      try {
        fs.rmSync(localPath, { recursive: true, force: true });
      } catch (cleanupErr) {
        // Ignore secondary cleanup error
      }
    }
    throw new Error(`Failed to clone GitHub repository: ${err.message || err}`);
  }
}
