'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Loader2, AlertCircle, ArrowLeft, Cpu, HardDrive } from 'lucide-react';
import Link from 'next/link';

export default function ProcessingPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [status, setStatus] = useState<'PROCESSING' | 'READY' | 'FAILED'>('PROCESSING');
  const [repoName, setRepoName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let intervalId: NodeJS.Timeout;

    const checkStatus = async () => {
      try {
        const res = await fetch(`/api/repositories/${id}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Failed to check repository status.');
        }

        setRepoName(`${data.repository.owner}/${data.repository.name}`);
        setStatus(data.repository.status);

        if (data.repository.status === 'READY') {
          clearInterval(intervalId);
          router.push(`/repo/${id}`);
        } else if (data.repository.status === 'FAILED') {
          clearInterval(intervalId);
          setError('The repository processing pipeline failed. Ensure it is a public repository with supported source files.');
        }
      } catch (err: any) {
        clearInterval(intervalId);
        setError(err.message || 'An unexpected connection error occurred.');
        setStatus('FAILED');
      }
    };

    // Run first check immediately
    checkStatus();

    // Set up polling every 2 seconds
    intervalId = setInterval(checkStatus, 2000);

    return () => clearInterval(intervalId);
  }, [id, router]);

  return (
    <div className="flex-grow flex items-center justify-center p-6 bg-neutral-50 dark:bg-neutral-950 transition-colors">
      <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-8 shadow-sm space-y-6 text-center">
        
        {/* Header Icon */}
        <div className="inline-flex p-3 rounded-full bg-accent/10 text-accent mx-auto">
          {status === 'FAILED' ? (
            <AlertCircle className="w-8 h-8 text-red-500" />
          ) : (
            <Loader2 className="w-8 h-8 animate-spin" />
          )}
        </div>

        {/* Text Details */}
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-neutral-800 dark:text-white">
            {status === 'FAILED' ? 'Processing Failed' : 'Analyzing Repository'}
          </h2>
          {repoName && (
            <p className="text-xs font-mono px-2.5 py-1 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 inline-block">
              {repoName}
            </p>
          )}
        </div>

        {/* Processing Steps Indicator */}
        {status === 'PROCESSING' && (
          <div className="space-y-4 text-left pt-4 border-t border-neutral-100 dark:border-neutral-850">
            <div className="flex items-center gap-3 text-sm text-neutral-700 dark:text-neutral-300">
              <Loader2 className="w-4 h-4 animate-spin text-accent" />
              <span>Analyzing and index mapping codebase...</span>
            </div>
            
            <div className="text-xs text-neutral-500 space-y-2 pl-7 font-medium">
              <p className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Shallow cloning files...</p>
              <p className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Scanning directories & matching formats...</p>
              <p className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse inline-block" /> Slicing code overlap blocks...</p>
              <p className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 inline-block" /> Vectorizing embeddings via Gemini API...</p>
              <p className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 inline-block" /> Persisting indices in PostgreSQL...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {status === 'FAILED' && error && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-lg text-xs text-red-600 dark:text-red-400 text-left">
            {error}
          </div>
        )}

        {/* Actions Button */}
        {status === 'FAILED' && (
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-850">
            <Link
              href="/"
              className="w-full py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg text-sm font-medium transition duration-200 flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Landing Page</span>
            </Link>
          </div>
        )}

      </div>
    </div>
  );
}
