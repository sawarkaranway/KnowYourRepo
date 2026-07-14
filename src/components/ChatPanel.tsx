'use client';

import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Loader2, Sparkles, Plus, History, Trash2, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  sources?: any;
}

interface Conversation {
  id: number;
  title: string;
}

interface ChatPanelProps {
  repoId: number;
  activeConversationId: number | null;
  setActiveConversationId: (id: number | null) => void;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  onAskQuestion: (question: string) => Promise<void>;
  loading: boolean;
  onSelectSource: (filePath: string, startLine: number, endLine: number) => void;
}

const SUGGESTED_QUESTIONS = [
  'Explain the architecture of this repository.',
  'Where does the application start?',
  'Explain the database layer.',
  'Which files should I read first?'
];

export default function ChatPanel({
  repoId,
  activeConversationId,
  setActiveConversationId,
  messages,
  setMessages,
  onAskQuestion,
  loading,
  onSelectSource
}: ChatPanelProps) {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Load conversations list
  const loadConversations = async () => {
    try {
      const res = await fetch(`/api/repositories/${repoId}/conversations`);
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (e) {
      console.error('Failed to load conversations:', e);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [repoId, activeConversationId]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = () => {
    if (!input.trim() || loading) return;
    onAskQuestion(input.trim());
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startNewChat = () => {
    if (confirm('Do you want to end the session and analyze a new repository? (Click Cancel to just start a new conversation in this repository)')) {
      router.push('/');
      return;
    }
    setActiveConversationId(null);
    setMessages([]);
    setShowHistory(false);
  };

  const selectConversation = async (convoId: number) => {
    setActiveConversationId(convoId);
    setShowHistory(false);
    try {
      const res = await fetch(`/api/repositories/${repoId}/conversations/${convoId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (e) {
      console.error('Failed to load messages:', e);
    }
  };

  const handleDeleteConversation = async (e: React.MouseEvent, convoId: number) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this conversation?')) return;

    try {
      const res = await fetch(`/api/repositories/${repoId}/conversations/${convoId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        if (activeConversationId === convoId) {
          startNewChat();
        }
        loadConversations();
      }
    } catch (e) {
      console.error('Failed to delete conversation:', e);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 transition-colors relative overflow-hidden">
      
      {/* Chat Header */}
      <div className="p-4 border-b border-neutral-200 dark:border-neutral-850 flex items-center justify-between shrink-0 bg-white/50 dark:bg-neutral-900/50 backdrop-blur-sm z-10">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent animate-pulse" />
          <h2 className="font-bold text-sm text-neutral-800 dark:text-neutral-200">
            Repository AI Assistant
          </h2>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`p-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition ${
              showHistory 
                ? 'bg-accent/10 border-accent/30 text-accent' 
                : 'border-neutral-200 dark:border-neutral-850 hover:bg-neutral-50 dark:hover:bg-neutral-850 text-neutral-600 dark:text-neutral-300'
            }`}
            title="Chat History"
          >
            <History className="w-4 h-4" />
            <span>History</span>
          </button>
          
          <button
            onClick={startNewChat}
            className="p-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* History Drawer Overlay */}
      {showHistory && (
        <div className="absolute inset-t-16 inset-x-0 bottom-0 bg-neutral-950/20 backdrop-blur-sm z-20 flex justify-end">
          <div className="w-72 bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 h-full p-4 flex flex-col gap-3 shadow-xl animation-slide-left">
            <div className="flex items-center justify-between border-b border-neutral-250 dark:border-neutral-850 pb-2">
              <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">Previous Conversations</span>
              <button onClick={() => setShowHistory(false)} className="text-[10px] text-neutral-400 hover:text-neutral-500">Close</button>
            </div>
            
            <div className="flex-grow overflow-y-auto space-y-1.5">
              {conversations.length === 0 ? (
                <p className="text-center text-xs text-neutral-450 py-10">No chats found.</p>
              ) : (
                conversations.map((convo) => (
                  <div
                    key={convo.id}
                    onClick={() => selectConversation(convo.id)}
                    className={`flex items-center justify-between p-2.5 rounded-lg text-xs font-medium cursor-pointer border transition ${
                      convo.id === activeConversationId
                        ? 'bg-accent/10 border-accent/30 text-accent'
                        : 'border-transparent hover:bg-neutral-50 dark:hover:bg-neutral-850 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <span className="truncate pr-4 flex-grow font-medium">{convo.title}</span>
                    <button
                      onClick={(e) => handleDeleteConversation(e, convo.id)}
                      className="p-1 rounded text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition"
                      title="Delete chat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Message List Area */}
      <div className="flex-grow overflow-y-auto p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center space-y-6 text-center max-w-lg mx-auto">
            <div className="p-3 bg-accent/10 text-accent rounded-2xl">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-base font-bold text-neutral-800 dark:text-white">Ask anything about the repository</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Enter queries about architecture, specific functions, config connections, database structures, or flow analysis.
              </p>
            </div>

            <div className="w-full grid sm:grid-cols-2 gap-3 pt-4 text-left">
              {SUGGESTED_QUESTIONS.map((question, index) => (
                <button
                  key={index}
                  onClick={() => onAskQuestion(question)}
                  className="p-3 bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-950 dark:hover:bg-neutral-850 border border-neutral-200 dark:border-neutral-850 rounded-xl text-xs text-neutral-600 dark:text-neutral-400 transition hover:border-accent dark:hover:border-accent/40 font-medium flex items-center justify-between group"
                >
                  <span className="truncate pr-2">{question}</span>
                  <ArrowRight className="w-3 h-3 text-neutral-450 group-hover:text-accent shrink-0 transition" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              return (
                <div key={index} className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  
                  {/* Bubble Container */}
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 border shadow-sm ${
                    isUser
                      ? 'bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-100 rounded-tr-none'
                      : 'bg-white dark:bg-neutral-950 border-neutral-100 dark:border-neutral-850 text-neutral-800 dark:text-neutral-200 rounded-tl-none'
                  }`}>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-450 block mb-1">
                      {isUser ? 'You' : 'AI Assistant'}
                    </span>
                    
                    <div className="text-xs leading-relaxed markdown-content">
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => <p className="mb-2.5 last:mb-0">{children}</p>,
                          pre: ({ children }) => <pre className="bg-neutral-950 text-neutral-200 p-3 rounded-lg overflow-x-auto my-3 font-mono text-[10px] leading-4 border border-neutral-850 select-text">{children}</pre>,
                          code: ({ children }) => <code className="bg-neutral-100 dark:bg-neutral-850 text-neutral-700 dark:text-neutral-300 px-1 rounded font-mono text-[10px]">{children}</code>,
                          ul: ({ children }) => <ul className="list-disc pl-5 mb-2.5">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal pl-5 mb-2.5">{children}</ol>,
                          li: ({ children }) => <li className="mb-1">{children}</li>,
                          h1: ({ children }) => <h1 className="font-bold text-sm mt-3 mb-1.5">{children}</h1>,
                          h2: ({ children }) => <h2 className="font-bold text-xs mt-3 mb-1.5">{children}</h2>,
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>

                    {/* Sources Badge citations for assistant messages */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-850 flex flex-wrap gap-1.5 items-center">
                        <span className="text-[9px] font-bold text-neutral-400">Sources:</span>
                        {msg.sources.map((src: any, sIdx: number) => (
                          <button
                            key={sIdx}
                            onClick={() => onSelectSource(src.filePath, src.startLine, src.endLine)}
                            className="px-2 py-0.5 bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-[9px] font-semibold text-neutral-550 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-850 rounded transition font-mono truncate max-w-[120px]"
                            title={`Inspect ${src.filePath}`}
                          >
                            {src.filePath.split('/').pop()} (L{src.startLine}-{src.endLine})
                          </button>
                        ))}
                      </div>
                    )}

                  </div>
                </div>
              );
            })}
            
            {/* Loading Thinking Message */}
            {loading && (
              <div className="flex gap-4 justify-start">
                <div className="bg-white dark:bg-neutral-950 border border-neutral-100 dark:border-neutral-850 rounded-2xl rounded-tl-none px-4 py-3.5 shadow-sm text-xs text-neutral-450 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
                  <span>Searching vectors and generating response...</span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Bar Section */}
      <div className="p-4 border-t border-neutral-200 dark:border-neutral-850 shrink-0 bg-white dark:bg-neutral-900 z-10">
        <div className="flex gap-2 items-end">
          <div className="flex-grow relative bg-neutral-50 dark:bg-neutral-950 border border-neutral-205 dark:border-neutral-800 rounded-lg pr-10">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              placeholder="Ask a question about this repository..."
              className="w-full py-3 pl-3 pr-2 bg-transparent text-xs text-neutral-850 dark:text-neutral-150 outline-none resize-none max-h-32 min-h-10 leading-relaxed disabled:opacity-60"
              style={{ height: 'auto' }}
            />
          </div>
          
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="p-3 bg-accent hover:bg-accent-hover text-white rounded-lg transition disabled:opacity-40 shrink-0 shadow-sm"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>

    </div>
  );
}
