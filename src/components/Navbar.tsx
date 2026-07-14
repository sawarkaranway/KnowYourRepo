import Link from 'next/link';
import { GitBranch, Github } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md transition-colors">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg hover:opacity-90">
          <div className="p-1.5 rounded-lg bg-accent text-white flex items-center justify-center shadow-sm">
            <GitBranch className="w-5 h-5" />
          </div>
          <span className="bg-gradient-to-r from-neutral-900 to-neutral-600 dark:from-white dark:to-neutral-400 bg-clip-text text-transparent">
            KnowYourRepo
          </span>
        </Link>

        {/* Navigation Links */}
        <nav className="flex items-center gap-6 text-sm font-medium text-neutral-600 dark:text-neutral-300">
          <a href="#how-it-works" className="hover:text-accent transition-colors">
            How It Works
          </a>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-accent transition-colors"
          >
            <Github className="w-4 h-4" />
            <span>GitHub</span>
          </a>
          <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800" />
          <ThemeToggle />
        </nav>
        
      </div>
    </header>
  );
}
