'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import FileList from '@/components/FileList';
import ChatPanel from '@/components/ChatPanel';
import SourcesPanel from '@/components/SourcesPanel';
import CodeViewer from '@/components/CodeViewer';
import { Loader2, ArrowLeft, Terminal, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

interface FileItem {
  path: string;
  language: string;
}

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  sources?: any;
}

interface Source {
  filePath: string;
  startLine: number;
  endLine: number;
  score: number;
}

export default function WorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const repoId = parseInt(id);

  // Repository & Files list states
  const [loading, setLoading] = useState(true);
  const [repoName, setRepoName] = useState('');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Chat & RAG states
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [activeSources, setActiveSources] = useState<Source[] | null>(null);

  // Code Viewer states
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [selectedFileContent, setSelectedFileContent] = useState<string | null>(null);
  const [selectedFileLanguage, setSelectedFileLanguage] = useState<string>('plaintext');
  const [highlightLine, setHighlightLine] = useState<{ start: number; end: number } | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);

  // Fetch repo metadata and file index on mount
  useEffect(() => {
    if (isNaN(repoId)) return;

    const loadRepoDetails = async () => {
      try {
        const res = await fetch(`/api/repositories/${repoId}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Failed to load repository details.');
        }

        if (data.repository.status !== 'READY') {
          // If not ready, redirect to processing page
          router.push(`/repo/${repoId}/processing`);
          return;
        }

        setRepoName(`${data.repository.owner}/${data.repository.name}`);
        setFiles(data.files || []);
      } catch (err: any) {
        setError(err.message || 'Could not fetch repository workspace.');
      } finally {
        setLoading(false);
      }
    };

    loadRepoDetails();
  }, [repoId, router]);

  // Load a file's content
  const handleSelectFile = async (filePath: string, startLine?: number, endLine?: number) => {
    setLoadingFile(true);
    try {
      const res = await fetch(`/api/repositories/${repoId}/files?path=${encodeURIComponent(filePath)}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to load file content.');
      }

      setSelectedFilePath(filePath);
      setSelectedFileContent(data.content);
      setSelectedFileLanguage(data.language);
      
      if (startLine && endLine) {
        setHighlightLine({ start: startLine, end: endLine });
      } else {
        setHighlightLine(null);
      }
    } catch (err: any) {
      alert(err.message || 'Error loading file');
    } finally {
      setLoadingFile(false);
    }
  };

  // Triggers when selecting a RAG source chunk citation
  const handleSelectSource = (filePath: string, startLine: number, endLine: number) => {
    handleSelectFile(filePath, startLine, endLine);
  };

  // Back to chat from code viewer
  const handleBackToChat = () => {
    setSelectedFilePath(null);
    setSelectedFileContent(null);
    setHighlightLine(null);
  };

  // Ask RAG question
  const handleAskQuestion = async (question: string) => {
    setChatLoading(true);
    
    // Add user message to UI immediately for instant feedback
    const userMsg: Message = { role: 'user', content: question };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch(`/api/repositories/${repoId}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          conversationId: activeConversationId || undefined
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Chat query failed.');
      }

      // Update active convo ID if it was newly created
      if (!activeConversationId) {
        setActiveConversationId(data.conversationId);
      }

      // Add AI assistant response to UI
      const assistantMsg: Message = {
        role: 'assistant',
        content: data.answer,
        sources: data.sources
      };
      
      setMessages((prev) => [...prev, assistantMsg]);
      setActiveSources(data.sources || []);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `✗ Error answering query: ${err.message || err}` }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 bg-neutral-50 dark:bg-neutral-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <span className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">Loading workspace files...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-grow flex items-center justify-center p-6 bg-neutral-50 dark:bg-neutral-950">
        <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-8 text-center space-y-5 shadow-sm">
          <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
          <h3 className="text-lg font-bold text-neutral-800 dark:text-white">Workspace Error</h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{error}</p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-850 dark:text-neutral-200 text-xs font-semibold rounded-lg transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go Back</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-grow flex flex-col md:flex-row h-[calc(100vh-64px)] overflow-hidden">
      
      {/* LEFT SECTION: Searchable File Index */}
      <aside className="w-full md:w-64 shrink-0 md:h-full border-b md:border-b-0">
        <FileList
          files={files}
          onSelectFile={(path) => handleSelectFile(path)}
          selectedPath={selectedFilePath}
          repoName={repoName}
        />
      </aside>

      {/* CENTER SECTION: Dynamic Chat / Code View */}
      <section className="flex-grow h-full min-w-0 flex flex-col border-b md:border-b-0">
        {selectedFilePath && selectedFileContent !== null ? (
          loadingFile ? (
            <div className="flex-grow flex items-center justify-center bg-white dark:bg-neutral-900">
              <Loader2 className="w-6 h-6 animate-spin text-accent" />
            </div>
          ) : (
            <CodeViewer
              filePath={selectedFilePath}
              content={selectedFileContent}
              language={selectedFileLanguage}
              onBackToChat={handleBackToChat}
              highlightLine={highlightLine}
            />
          )
        ) : (
          <ChatPanel
            repoId={repoId}
            activeConversationId={activeConversationId}
            setActiveConversationId={setActiveConversationId}
            messages={messages}
            setMessages={setMessages}
            onAskQuestion={handleAskQuestion}
            loading={chatLoading}
            onSelectSource={handleSelectSource}
          />
        )}
      </section>

      {/* RIGHT SECTION: Source Reference Badges */}
      <aside className="w-full md:w-72 shrink-0 md:h-full">
        <SourcesPanel
          sources={activeSources}
          onSelectSource={handleSelectSource}
        />
      </aside>

    </div>
  );
}
