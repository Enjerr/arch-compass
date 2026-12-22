import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Check,
  Code2,
  Copy,
  Database,
  FileCode2,
  FlaskConical,
  FolderTree,
  Layers,
  Plug,
  Search,
  Server,
  Shield,
} from 'lucide-react';
import type { ViewMode } from '../data/decisionTree';
import type {
  BlueprintArtifact,
  BlueprintLayerId,
  SoftwareBlueprint,
} from '../engine/recommender';

interface BlueprintPanelProps {
  blueprint: SoftwareBlueprint;
  mode: ViewMode;
}

const KIND_BADGES: Record<BlueprintArtifact['kind'], string> = {
  Entity: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  ValueObject: 'border-teal-500/40 bg-teal-500/15 text-teal-300',
  Event: 'border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-300',
  Interface: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  Service: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  Controller: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  Adapter: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Mapper: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  Contract: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  Migration: 'border-lime-500/40 bg-lime-500/15 text-lime-300',
  Config: 'border-zinc-600/60 bg-zinc-800/80 text-zinc-200',
  Test: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

const LAYER_META: Record<
  BlueprintLayerId,
  { icon: typeof Shield; accent: string; shortLabel: string }
> = {
  domain: {
    icon: Shield,
    accent: 'border-emerald-500/35 bg-emerald-950/15 text-emerald-300',
    shortLabel: 'Dominio',
  },
  application: {
    icon: Layers,
    accent: 'border-cyan-500/35 bg-cyan-950/15 text-cyan-300',
    shortLabel: 'Aplicación',
  },
  infrastructure: {
    icon: Server,
    accent: 'border-amber-500/35 bg-amber-950/15 text-amber-300',
    shortLabel: 'Infra',
  },
  platform: {
    icon: Database,
    accent: 'border-indigo-500/35 bg-indigo-950/15 text-indigo-300',
    shortLabel: 'Plataforma',
  },
  testing: {
    icon: FlaskConical,
    accent: 'border-rose-500/35 bg-rose-950/15 text-rose-300',
    shortLabel: 'Tests',
  },
};

function formatBlueprintTree(blueprint: SoftwareBlueprint): string {
  const lines: string[] = [
    `${blueprint.basePackage} (${blueprint.stackLabel})`,
    'Módulos:',
    ...blueprint.modules.map((m) => `  - ${m}`),
    '',
  ];
  for (const layer of blueprint.layers) {
    lines.push(`[${layer.title}]`);
    for (const artifact of layer.artifacts) {
      lines.push(`  ├── ${artifact.name} (${artifact.kind}) — ${artifact.packagePath}`);
      for (const method of artifact.methods) {
        lines.push(`  │     • ${method}`);
      }
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}

export function BlueprintPanel({ blueprint, mode }: BlueprintPanelProps) {
  const [layerFilter, setLayerFilter] = useState<'all' | BlueprintLayerId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedTree, setCopiedTree] = useState(false);

  const filteredLayers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return blueprint.layers
      .filter((layer) => layerFilter === 'all' || layer.id === layerFilter)
      .map((layer) => ({
        ...layer,
        artifacts: layer.artifacts.filter((artifact) => {
          if (!query) return true;
          return (
            artifact.name.toLowerCase().includes(query) ||
            artifact.packagePath.toLowerCase().includes(query) ||
            artifact.kind.toLowerCase().includes(query) ||
            artifact.methods.some((m) => m.toLowerCase().includes(query))
          );
        }),
      }))
      .filter((layer) => layer.artifacts.length > 0);
  }, [blueprint.layers, layerFilter, searchQuery]);

  const visibleArtifacts = useMemo(
    () => filteredLayers.flatMap((layer) => layer.artifacts),
    [filteredLayers],
  );

  const [selectedId, setSelectedId] = useState<string>(visibleArtifacts[0]?.id ?? '');

  useEffect(() => {
    if (!visibleArtifacts.some((a) => a.id === selectedId)) {
      setSelectedId(visibleArtifacts[0]?.id ?? '');
    }
  }, [visibleArtifacts, selectedId]);

  const activeArtifact =
    visibleArtifacts.find((a) => a.id === selectedId) ?? visibleArtifacts[0] ?? null;

  const handleCopyCode = async () => {
    if (!activeArtifact) return;
    await navigator.clipboard.writeText(activeArtifact.codeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyTree = async () => {
    await navigator.clipboard.writeText(formatBlueprintTree(blueprint));
    setCopiedTree(true);
    setTimeout(() => setCopiedTree(false), 2000);
  };

  return (
    <section className="flex flex-col gap-4">
      {/* Header Banner */}
      <div className="metal-card rounded-2xl p-4 backdrop-blur-sm">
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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyTree}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200"
            >
              {copiedTree ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Árbol copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar árbol
                </>
              )}
            </button>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-medium text-cyan-200">
              {blueprint.isJavaSpring ? 'Java 21 / Spring Boot 3' : 'TypeScript / Node.js'}
            </span>
          </div>
        </div>

        {/* Multi-Module Industrial Layout */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {blueprint.modules.map((mod) => (
            <span
              key={mod}
              className="rounded-md border border-slate-700/60 bg-zinc-950/75 px-2 py-0.5 font-mono text-[10px] text-slate-300"
            >
              {mod}
            </span>
          ))}
        </div>

        {/* Dependency Rule Flow */}
        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {blueprint.layers.map((layer) => {
            const meta = LAYER_META[layer.id];
            const Icon = meta.icon;
            const isActiveFilter = layerFilter === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setLayerFilter(isActiveFilter ? 'all' : layer.id)}
                className={`rounded-xl border p-2.5 text-left transition ${meta.accent} ${
                  isActiveFilter ? 'ring-1 ring-white/50' : 'hover:brightness-110'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{layer.title}</span>
                  </span>
                  <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px]">
                    {layer.artifacts.length}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-zinc-300">
                  {mode === 'client' ? layer.clientSummary : layer.architectSummary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Package Tree + Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Package & Class Explorer */}
        <div className="metal-card rounded-2xl p-3.5 backdrop-blur-sm xl:col-span-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Estructura de Paquetes
            </span>
            <span className="text-[10px] text-zinc-500">
              {visibleArtifacts.length} artefactos
            </span>
          </div>

          {/* Search & Layer Filter */}
          <div className="mb-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar clase, interfaz o método..."
                className="w-full rounded-lg border border-slate-700/60 bg-zinc-950/80 py-1.5 pl-8 pr-2.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none transition focus:border-cyan-400/60"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['all', 'domain', 'application', 'infrastructure', 'platform', 'testing'] as const).map((id) => {
                const isSelected = layerFilter === id;
                const label = id === 'all' ? 'Todas' : LAYER_META[id].shortLabel;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setLayerFilter(id)}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                      isSelected
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredLayers.length === 0 ? (
            <p className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-3 text-center text-xs text-zinc-500">
              No hay clases o métodos que coincidan con «{searchQuery}».
            </p>
          ) : (
            <div className="space-y-3">
              {filteredLayers.map((layer) => (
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
          )}
        </div>

        {/* Right: Class / Interface / Methods Inspector */}
        <div className="metal-card rounded-2xl p-4 backdrop-blur-sm xl:col-span-7">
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
