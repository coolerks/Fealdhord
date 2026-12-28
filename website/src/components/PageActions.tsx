'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  MessageSquare,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { i18n, type Locale } from '@/lib/i18n';
import { getMessages } from '@/i18n';

function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fealdhord.vercel.app';

export function LLMCopyButton({
  markdownUrl,
  locale = i18n.defaultLanguage,
}: {
  markdownUrl: string;
  locale?: Locale;
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'copied'>('idle');
  const cacheRef = useRef<string | null>(null);
  const m = getMessages(locale);

  const handleCopy = async () => {
    try {
      setStatus('loading');
      let text = cacheRef.current;
      if (text === null) {
        const res = await fetch(markdownUrl);
        if (!res.ok) throw new Error('fetch failed');
        text = await res.text();
        cacheRef.current = text;
      }
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      setTimeout(() => setStatus('idle'), 1800);
    } catch {
      setStatus('idle');
    }
  };

  return (
    <button
      type="button"
      disabled={status === 'loading'}
      onClick={() => void handleCopy()}
      className="inline-flex items-center gap-2 rounded-lg border border-fd-border bg-fd-secondary/60 px-3 py-1.5 text-xs font-medium text-fd-secondary-foreground transition hover:bg-fd-accent hover:text-fd-accent-foreground disabled:opacity-60"
    >
      {status === 'copied' ? (
        <Check className="size-3.5 text-emerald-500" />
      ) : (
        <Copy className="size-3.5" />
      )}
      <span>{status === 'copied' ? m.paCopiedMd : m.paCopyMd}</span>
    </button>
  );
}

export function ViewOptions({
  markdownUrl,
  githubUrl,
  locale = i18n.defaultLanguage,
}: {
  markdownUrl: string;
  githubUrl: string;
  locale?: Locale;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const m = getMessages(locale);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const fullMdUrl = `${SITE_URL}${markdownUrl}`;
  const prompt = encodeURIComponent(`${m.paPromptPrefix}${fullMdUrl}`);

  const items = [
    { label: m.paViewGithub, href: githubUrl, icon: GithubMark },
    { label: m.paViewRawMd, href: markdownUrl, icon: FileText },
    { label: m.paOpenChatGPT, href: `https://chatgpt.com/?hints=search&q=${prompt}`, icon: MessageSquare },
    { label: m.paOpenClaude, href: `https://claude.ai/new?q=${prompt}`, icon: Sparkles },
    { label: m.paOpenCursor, href: `https://cursor.com/link/prompt?text=${prompt}`, icon: Terminal },
  ];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-fd-border bg-fd-secondary/60 px-3 py-1.5 text-xs font-medium text-fd-secondary-foreground transition hover:bg-fd-accent hover:text-fd-accent-foreground"
      >
        <span>{m.paOpen}</span>
        <ChevronDown className={`size-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-40 mt-1.5 w-56 rounded-xl border border-fd-border bg-fd-popover p-1.5 text-fd-popover-foreground shadow-lg"
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                role="menuitem"
                href={item.href}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition hover:bg-fd-accent hover:text-fd-accent-foreground"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="size-3.5 text-fd-muted-foreground" />
                  <span>{item.label}</span>
                </span>
                <ExternalLink className="size-3 text-fd-muted-foreground" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
