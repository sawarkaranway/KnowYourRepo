import RepoInput from '@/components/RepoInput';
import { MessageSquare, Search, BookOpen, Code, Compass, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="flex flex-col flex-grow">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 px-4 flex flex-col items-center justify-center border-b border-neutral-100 dark:border-neutral-900 bg-gradient-to-b from-white to-neutral-50/50 dark:from-neutral-950 dark:to-neutral-900/30">
        <div className="max-w-3xl text-center space-y-6">
          
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent/10 text-accent border border-accent/20">
            <Compass className="w-3.5 h-3.5" />
            <span>AI-Powered Code Discovery</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-neutral-900 dark:text-white leading-[1.15]">
            Understand any <span className="text-accent">GitHub repository</span> with AI.
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 max-w-xl mx-auto leading-relaxed">
            Paste a public GitHub repository, let KnowYourRepo analyze the codebase, and ask natural language questions about how the files work together.
          </p>

          <div className="pt-4">
            <RepoInput />
          </div>

        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="py-20 px-4 max-w-5xl mx-auto w-full">
        <div className="text-center mb-16 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white">
            Analyze repositories in three steps
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Here is what happens behind the scenes when you submit a repository.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          
          {/* Step 1 */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200/60 dark:border-neutral-800 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-bl-full translate-x-4 -translate-y-4 group-hover:scale-110 transition duration-300" />
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center font-bold text-sm mb-4">
              1
            </div>
            <h3 className="font-semibold text-base text-neutral-800 dark:text-neutral-200 mb-2">
              Paste Repository
            </h3>
            <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              Paste the URL of any public GitHub repository. The backend validates the link and prepares the system.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200/60 dark:border-neutral-800 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-bl-full translate-x-4 -translate-y-4 group-hover:scale-110 transition duration-300" />
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center font-bold text-sm mb-4">
              2
            </div>
            <h3 className="font-semibold text-base text-neutral-800 dark:text-neutral-200 mb-2">
              Analyze Code
            </h3>
            <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              The project is cloned, scanned, and parsed. We split source files into logical chunks and generate vector embeddings.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-neutral-200/60 dark:border-neutral-800 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-bl-full translate-x-4 -translate-y-4 group-hover:scale-110 transition duration-300" />
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center font-bold text-sm mb-4">
              3
            </div>
            <h3 className="font-semibold text-base text-neutral-800 dark:text-neutral-200 mb-2">
              Ask Questions
            </h3>
            <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              Ask anything in the repository workspace. We run cosine similarity to retrieve code context and feed it to Gemini.
            </p>
          </div>

        </div>
      </section>

      {/* Features Section */}
      <section className="bg-neutral-100/50 dark:bg-neutral-900/30 py-20 px-4 border-t border-neutral-200/40 dark:border-neutral-850">
        <div className="max-w-5xl mx-auto w-full">
          <div className="text-center mb-16 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white">
              Features
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Explore your repository using advanced natural language search and custom chat elements.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            
            {/* Feature 1 */}
            <div className="flex gap-4 p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/40 dark:border-neutral-800/80 shadow-sm">
              <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 shrink-0 self-start">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 text-sm">AI Repository Chat</h3>
                <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  Chat interactively with the code. Ask architectural questions, flow analysis, or file summaries.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex gap-4 p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/40 dark:border-neutral-800/80 shadow-sm">
              <div className="p-3 rounded-lg bg-violet-50 dark:bg-violet-950/20 text-violet-600 dark:text-violet-400 shrink-0 self-start">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 text-sm">Semantic Code Search</h3>
                <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  Search functions, algorithms, and configurations by meaning, not just keywords, powered by embeddings.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex gap-4 p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/40 dark:border-neutral-800/80 shadow-sm">
              <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/20 text-teal-600 dark:text-teal-400 shrink-0 self-start">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 text-sm">Source File References</h3>
                <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  All AI answers provide specific code sources with file paths and line ranges. Click to jump to the code.
                </p>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="flex gap-4 p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/40 dark:border-neutral-800/80 shadow-sm">
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 shrink-0 self-start">
                <Code className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 text-sm">Code Explanation</h3>
                <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                  Instantly read code files with dynamic syntax highlighting, and request deep explanations of selected parts.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-neutral-200 dark:border-neutral-800/60 py-8 px-4 text-center text-xs text-neutral-400 dark:text-neutral-500 bg-white dark:bg-neutral-950">
        <p>KnowYourRepo — A clean, functional codebase helper for placement preparation.</p>
      </footer>

    </div>
  );
}
