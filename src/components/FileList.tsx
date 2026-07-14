'use client';

import { useState } from 'react';
import { FileCode, Search, FolderGit } from 'lucide-react';

interface FileItem {
  path: string;
  language: string;
}

interface FileListProps {
  files: FileItem[];
  onSelectFile: (path: string) => void;
  selectedPath: string | null;
  repoName: string;
}

export default function FileList({ files, onSelectFile, selectedPath, repoName }: FileListProps) {
  const [search, setSearch] = useState('');

  const filteredFiles = files.filter((file) =>
    file.path.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="w-full flex flex-col h-full bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 transition-colors">
      
      {/* Repo title */}
      <div className="p-4 border-b border-neutral-200 dark:border-neutral-850 flex items-center gap-2">
        <FolderGit className="w-5 h-5 text-accent shrink-0" />
        <h2 className="font-bold text-sm text-neutral-800 dark:text-neutral-200 truncate" title={repoName}>
          {repoName}
        </h2>
      </div>

      {/* Search Input */}
      <div className="p-3 border-b border-neutral-200 dark:border-neutral-850">
        <div className="relative">
          <input
            type="text"
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-8 pr-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-md outline-none text-xs focus:border-accent dark:focus:border-accent text-neutral-800 dark:text-neutral-200"
          />
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
        </div>
      </div>

      {/* File List */}
      <div className="flex-grow overflow-y-auto p-2 space-y-0.5">
        {filteredFiles.length === 0 ? (
          <div className="text-center py-8 text-xs text-neutral-400">
            No files found
          </div>
        ) : (
          filteredFiles.map((file) => {
            const isSelected = file.path === selectedPath;
            return (
              <button
                key={file.path}
                onClick={() => onSelectFile(file.path)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs font-medium transition duration-150 truncate ${
                  isSelected
                    ? 'bg-accent/10 text-accent font-semibold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-850'
                }`}
              >
                <FileCode className={`w-4 h-4 shrink-0 ${isSelected ? 'text-accent' : 'text-neutral-400'}`} />
                <span className="truncate">{file.path}</span>
              </button>
            );
          })
        )}
      </div>

    </div>
  );
}
