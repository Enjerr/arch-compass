import { useEffect, useState } from 'react';
import {
  Box,
  Check,
  Code2,
  Copy,
  FileCode2,
  FolderTree,
  Layers,
  Plug,
  Server,
  Shield,
} from 'lucide-react';
import type { ViewMode } from '../data/decisionTree';
import type { BlueprintArtifact, SoftwareBlueprint } from '../engine/recommender';

interface BlueprintPanelProps {
  blueprint: SoftwareBlueprint;
  mode: ViewMode;
}

const KIND_BADGES: Record<BlueprintArtifact['kind'], string> = {
  Entity: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  Interface: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  Service: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  Controller: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  Adapter: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Config: 'border-zinc-600/60 bg-zinc-800/80 text-zinc-200',
};

const LAYER_META = {
  domain: {
    icon: Shield,
    accent: 'border-emerald-500/35 bg-emerald-950/15 text-emerald-300',
  },
  application: {
    icon: Layers,
    accent: 'border-cyan-500/35 bg-cyan-950/15 text-cyan-300',
  },
  infrastructure: {
    icon: Server,
    accent: 'border-amber-500/35 bg-amber-950/15 text-amber-300',
  },
};

export function BlueprintPanel({ blueprint, mode }: BlueprintPanelProps) {
  const allArtifacts = blueprint.layers.flatMap((l) => l.artifacts);
  const [selectedId, setSelectedId] = useState<string>(allArtifacts[0]?.id ?? '');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!allArtifacts.some((a) => a.id === selectedId)) {
      setSelectedId(allArtifacts[0]?.id ?? '');
    }
  }, [allArtifacts, selectedId]);

  const activeArtifact =
    allArtifacts.find((a) => a.id === selectedId) ?? allArtifacts[0] ?? null;

  const handleCopyCode = async () => {
    if (!activeArtifact) return;
    await navigator.clipboard.writeText(activeArtifact.codeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <section className="flex flex-col gap-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30">
              <FolderTree className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                Blueprint de Construcción (Capas, Clases e Interfaces)
              </h2>
              <p className="text-[11px] text-zinc-400">
                {mode === 'client'
                  ? 'Cómo se organiza el código por dentro para que el sistema sea mantenible y escalable'
                  : `Arquitectura Hexagonal / Clean · Paquete base: ${blueprint.basePackage}`}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-medium text-cyan-200">
            {blueprint.isJavaSpring ? 'Java 21 / Spring Boot 3' : 'TypeScript / Node.js'}
          </span>
        </div>

        {/* Dependency Rule Flow */}
        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {blueprint.layers.map((layer) => {
            const meta = LAYER_META[layer.id];
            const Icon = meta.icon;
            return (
              <div
                key={layer.id}
                className={`rounded-xl border p-2.5 ${meta.accent}`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Icon className="h-3.5 w-3.5" />
                  <span>{layer.title}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-zinc-300">
                  {mode === 'client' ? layer.clientSummary : layer.architectSummary}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Package Tree + Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Package & Class Explorer */}
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-3.5 backdrop-blur-sm xl:col-span-5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Estructura de Paquetes
            </span>
            <span className="text-[10px] text-zinc-500">{allArtifacts.length} artefactos</span>
          </div>

          <div className="space-y-3">
            {blueprint.layers.map((layer) => (
              <div key={layer.id} className="space-y-1">
                <div className="text-[11px] font-semibold text-zinc-300">{layer.title}</div>
                <div className="space-y-1 border-l border-zinc-800 pl-2.5">
                  {layer.artifacts.map((artifact) => {
                    const isSelected = activeArtifact?.id === artifact.id;
                    return (
                      <button
                        key={artifact.id}
                        type="button"
                        onClick={() => setSelectedId(artifact.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                          isSelected
                            ? 'border-cyan-500/60 bg-cyan-950/30 text-white'
                            : 'border-zinc-800/80 bg-zinc-950/50 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {artifact.kind === 'Interface' ? (
                            <Plug className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                          ) : artifact.kind === 'Entity' ? (
                            <Box className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          ) : (
                            <FileCode2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                          )}
                          <div className="min-w-0">
                            <div className="truncate font-mono text-xs font-medium">
                              {artifact.name}
                            </div>
                            <div className="truncate font-mono text-[10px] text-zinc-500">
                              {artifact.packagePath}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold ${KIND_BADGES[artifact.kind]}`}
                        >
                          {artifact.kind}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Class / Interface / Methods Inspector */}
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-4 backdrop-blur-sm xl:col-span-7">
          {activeArtifact ? (
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-mono text-sm font-bold text-white">
                      {activeArtifact.name}
                    </h3>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${KIND_BADGES[activeArtifact.kind]}`}
                    >
                      {activeArtifact.kind}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    {activeArtifact.packagePath}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Responsabilidad en la arquitectura
                </span>
                <p className="mt-1 text-xs leading-relaxed text-zinc-200">
                  {mode === 'client' ? activeArtifact.clientRole : activeArtifact.architectRole}
                </p>
              </div>

              {/* Methods / Contracts */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Métodos y Contratos Principales
                </span>
                <ul className="mt-2 space-y-1.5">
                  {activeArtifact.methods.map((method) => (
                    <li
                      key={method}
                      className="rounded-lg border border-zinc-800/80 bg-zinc-900/70 px-2.5 py-1.5 font-mono text-[11px] text-cyan-200"
                    >
                      {method}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Code Skeleton */}
              <div className="rounded-xl border border-zinc-800 bg-[#070709] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    <Code2 className="h-3.5 w-3.5 text-cyan-400" />
                    Esqueleto de Referencia
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300 transition hover:border-cyan-500/50 hover:text-white"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-zinc-200">
                  <code>{activeArtifact.codeSnippet}</code>
                </pre>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
