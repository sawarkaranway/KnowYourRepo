'use client';

import { FileCode2, Percent, ArrowRight } from 'lucide-react';

interface Source {
  filePath: string;
  startLine: number;
  endLine: number;
  score: number;
}

interface SourcesPanelProps {
  sources: Source[] | null;
  onSelectSource: (filePath: string, startLine: number, endLine: number) => void;
}

export default function SourcesPanel({ sources, onSelectSource }: SourcesPanelProps) {
  return (
    <div className="w-full flex flex-col h-full bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 transition-colors">
      
      {/* Panel Header */}
      <div className="p-4 border-b border-neutral-200 dark:border-neutral-850">
        <h2 className="font-bold text-sm text-neutral-800 dark:text-neutral-200">
          Source References
        </h2>
        <p className="text-[10px] text-neutral-400 mt-0.5">
          Top matching code chunks from Vector DB
        </p>
      </div>

      {/* Sources list */}
      <div className="flex-grow overflow-y-auto p-4 space-y-3">
        {!sources || sources.length === 0 ? (
          <div className="text-center py-20 text-xs text-neutral-400 space-y-2">
            <FileCode2 className="w-8 h-8 mx-auto text-neutral-300 dark:text-neutral-800 opacity-60" />
            <p>No active sources.</p>
            <p className="text-[10px]">Ask a question to see RAG retrieval sources.</p>
          </div>
        ) : (
          sources.map((src, index) => {
            const matchPercent = Math.round(src.score * 100);
            return (
              <button
                key={index}
                onClick={() => onSelectSource(src.filePath, src.startLine, src.endLine)}
                className="w-full text-left p-3.5 bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-950 dark:hover:bg-neutral-850 border border-neutral-200 dark:border-neutral-850 rounded-xl group transition-all duration-200 flex flex-col gap-2 hover:border-accent dark:hover:border-accent/40"
              >
                {/* File info row */}
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <FileCode2 className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate font-mono">
                      {src.filePath.split('/').pop()}
                    </span>
                  </div>
                  
                  {/* Score badge */}
                  <span className="text-[10px] px-2 py-0.5 font-bold rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200/40 dark:border-emerald-900/30 flex items-center gap-0.5">
                    <Percent className="w-2.5 h-2.5" />
                    <span>{matchPercent}%</span>
                  </span>
                </div>

                {/* Subtitle path info */}
                <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono break-all line-clamp-1">
                  {src.filePath}
                </span>

                {/* Lines indicator & link action */}
                <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400 border-t border-neutral-200/40 dark:border-neutral-850 pt-2 w-full">
                  <span>Lines {src.startLine} – {src.endLine}</span>
                  <span className="text-accent flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition duration-200">
                    <span>Inspect</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

    </div>
  );
}
