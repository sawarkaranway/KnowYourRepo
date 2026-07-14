'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Clipboard, Check, Code } from 'lucide-react';

interface HighlightLine {
  start: number;
  end: number;
}

interface CodeViewerProps {
  filePath: string;
  content: string;
  language: string;
  onBackToChat: () => void;
  highlightLine?: HighlightLine | null;
}

export default function CodeViewer({
  filePath,
  content,
  language,
  onBackToChat,
  highlightLine
}: CodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const highlightRef = useRef<HTMLDivElement | null>(null);

  const lines = content.split('\n');

  // Scroll to the highlighted line when it changes
  useEffect(() => {
    if (highlightLine && highlightRef.current) {
      setTimeout(() => {
        highlightRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 100);
    }
  }, [highlightLine, filePath]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 border-b md:border-b-0 border-neutral-200 dark:border-neutral-800 transition-colors">
      
      {/* Code Header */}
      <div className="p-4 border-b border-neutral-200 dark:border-neutral-850 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onBackToChat}
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-850 text-neutral-500 dark:text-neutral-400 transition"
            title="Back to chat"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs text-neutral-800 dark:text-neutral-200 truncate" title={filePath}>
            {filePath}
          </span>
          <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px] text-neutral-400 font-mono">
            {language}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="h-8 px-3 rounded-lg border border-neutral-200 dark:border-neutral-850 bg-white dark:bg-neutral-950 text-neutral-500 dark:text-neutral-400 text-xs font-semibold hover:bg-neutral-50 dark:hover:bg-neutral-850 flex items-center gap-1.5 transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-500" />
                <span className="text-green-500">Copied</span>
              </>
            ) : (
              <>
                <Clipboard className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Content Container */}
      <div className="flex-grow overflow-auto p-4 bg-neutral-950 text-neutral-200 font-mono text-[11px] leading-5 select-text">
        <div className="min-w-max">
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            
            // Check if this line is part of the highlighted chunk range
            const isHighlighted =
              highlightLine &&
              lineNum >= highlightLine.start &&
              lineNum <= highlightLine.end;
            
            // Anchor reference for the first highlighted line to scroll to
            const isFirstHighlighted = highlightLine && lineNum === highlightLine.start;

            return (
              <div
                key={idx}
                ref={isFirstHighlighted ? highlightRef : null}
                className={`flex w-full ${
                  isHighlighted
                    ? 'bg-accent/15 border-l-2 border-accent -ml-[2px] pr-2'
                    : ''
                }`}
              >
                {/* Line Number Column */}
                <span className="w-9 text-neutral-500 dark:text-neutral-600 select-none text-right pr-3 shrink-0">
                  {lineNum}
                </span>
                
                {/* Code Line */}
                <pre className="whitespace-pre overflow-visible text-neutral-300">
                  {line || ' '}
                </pre>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
