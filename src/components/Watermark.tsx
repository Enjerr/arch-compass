import { Github, Linkedin, Compass } from 'lucide-react';

export function Watermark() {
  return (
    <aside
      aria-label="Firma del autor"
      className="fixed bottom-3 right-3 z-50 flex items-center gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/80 px-3.5 py-2 text-xs text-zinc-400 shadow-2xl backdrop-blur-md transition-colors hover:border-zinc-700 hover:bg-zinc-950/95"
    >
      <div className="flex items-center gap-1.5 text-zinc-300">
        <Compass className="h-3.5 w-3.5 text-cyan-400" />
        <span className="font-medium tracking-tight">Enmanuel Jesús Ramos Rozalén</span>
      </div>
      <span className="h-3.5 w-px bg-zinc-800" aria-hidden="true" />
      <div className="flex items-center gap-2">
        <a
          href="https://github.com/Enjerr"
          target="_blank"
          rel="noopener noreferrer"
          title="GitHub de Enmanuel Jesús Ramos Rozalén"
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-zinc-400 transition-colors hover:bg-zinc-800/80 hover:text-white"
        >
          <Github className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">GitHub</span>
        </a>
        <a
          href="https://www.linkedin.com/in/enmanuel-jesus-ramos-rozalen-5948a5ba"
          target="_blank"
          rel="noopener noreferrer"
          title="LinkedIn de Enmanuel Jesús Ramos Rozalén"
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-zinc-400 transition-colors hover:bg-sky-500/15 hover:text-sky-300"
        >
          <Linkedin className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">LinkedIn</span>
        </a>
      </div>
    </aside>
  );
}
