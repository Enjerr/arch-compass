import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  Boxes,
  BrainCircuit,
  Braces,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  CreditCard,
  Database,
  DatabaseZap,
  FolderGit2,
  Gauge,
  Gem,
  Globe,
  HelpCircle,
  KeyRound,
  Landmark,
  Layers,
  Network,
  PiggyBank,
  Radio,
  Rocket,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Timer,
  TrendingUp,
  User,
  Users,
  UsersRound,
  Wallet,
  Workflow,
  Zap,
  Calendar,
} from 'lucide-react';
import {
  DECISION_LEVELS,
  DECISION_NODES,
  PRESET_SCENARIOS,
  type DecisionLevelId,
  type DecisionNode,
  type ViewMode,
} from '../data/decisionTree';
import type { ArchitectureConflict } from '../engine/recommender';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Globe,
  Smartphone,
  Network,
  Sparkles,
  Cpu,
  KeyRound,
  ShieldCheck,
  Building2,
  CreditCard,
  Radio,
  Search,
  BrainCircuit,
  Gauge,
  Zap,
  DatabaseZap,
  Layers,
  Rocket,
  ArrowRightLeft,
  Workflow,
  TrendingUp,
  Database,
  Braces,
  Activity,
  Boxes,
  User,
  Users,
  UsersRound,
  Timer,
  Calendar,
  Landmark,
  PiggyBank,
  Wallet,
  Gem,
};

interface DecisionTreeProps {
  mode: ViewMode;
  selectedIds: string[];
  expandedLevels: DecisionLevelId[];
  conflicts: ArchitectureConflict[];
  onToggleNode: (node: DecisionNode) => void;
  onToggleLevel: (levelId: DecisionLevelId) => void;
  onExpandAll: () => void;
  onApplyPreset: (nodeIds: string[]) => void;
  onReset: () => void;
}

export function DecisionTree({
  mode,
  selectedIds,
  expandedLevels,
  conflicts,
  onToggleNode,
  onToggleLevel,
  onExpandAll,
  onApplyPreset,
  onReset,
}: DecisionTreeProps) {
  const [rootExpanded, setRootExpanded] = useState(true);
  const [hoveredTooltipId, setHoveredTooltipId] = useState<string | null>(null);

  const selectedSet = new Set(selectedIds);
  const conflictingNodeIds = new Set(conflicts.flatMap((c) => c.involvedNodeIds));

  // Contextual recommendation highlight (unlocked by active parent nodes)
  const unlockedIds = new Set<string>();
  for (const node of DECISION_NODES) {
    if (selectedSet.has(node.id) && node.unlocksIds) {
      node.unlocksIds.forEach((uid) => unlockedIds.add(uid));
    }
  }

  return (
    <section className="flex flex-col gap-4">
      {/* Quick Presets & Reset Bar */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-3.5 backdrop-blur-sm">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Escenarios Preconfigurados
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExpandAll}
              className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            >
              Expandir todo
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-300"
            >
              <RotateCcw className="h-3 w-3" />
              Reiniciar
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {PRESET_SCENARIOS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setRootExpanded(true);
                onApplyPreset(preset.nodeIds);
              }}
              className="group flex flex-col items-start rounded-xl border border-zinc-800/90 bg-zinc-950/60 p-2.5 text-left transition hover:border-cyan-500/50 hover:bg-cyan-950/20"
            >
              <span className="text-xs font-semibold text-zinc-100 group-hover:text-cyan-300">
                {preset.name}
              </span>
              <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-zinc-400">
                {mode === 'client' ? preset.clientSubtitle : preset.architectSubtitle}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Root Node: Nuevo Proyecto */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-4 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setRootExpanded((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/40 via-zinc-900/80 to-zinc-900/80 px-4 py-3 text-left transition hover:border-cyan-400/60"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
              <FolderGit2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">Nuevo Proyecto</h2>
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                  {selectedIds.length} activas
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {mode === 'client'
                  ? 'Pulsa cada bloque para definir qué necesita tu producto'
                  : 'Nodo raíz: activa ramas paralelas para recalcular arquitectura y FinOps'}
              </p>
            </div>
          </div>
          {rootExpanded ? (
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-zinc-400" />
          )}
        </button>

        {/* Expansive Levels */}
        {rootExpanded && (
          <div className="mt-4 space-y-3 border-l border-zinc-800 pl-3 sm:pl-4">
            {DECISION_LEVELS.map((level) => {
              const isExpanded = expandedLevels.includes(level.id);
              const levelNodes = DECISION_NODES.filter((n) => n.level === level.id);
              const activeInLevel = levelNodes.filter((n) => selectedSet.has(n.id)).length;

              // Group by subGroup if present
              const subGroups = Array.from(
                new Set(levelNodes.map((n) => n.subGroup ?? '__default__')),
              );

              return (
                <div
                  key={level.id}
                  className="relative rounded-xl border border-zinc-800/80 bg-zinc-950/60 transition-colors"
                >
                  {/* Tree branch connector */}
                  <span
                    className="absolute -left-3.5 top-5 h-px w-3.5 bg-zinc-800 sm:-left-4 sm:w-4"
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    onClick={() => onToggleLevel(level.id)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-zinc-900/60"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-zinc-100">
                          {mode === 'client' ? level.clientTitle : level.architectTitle}
                        </span>
                        {activeInLevel > 0 && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                            {activeInLevel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        {mode === 'client' ? level.clientSubtitle : level.architectSubtitle}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 border-t border-zinc-800/70 p-3">
                      {subGroups.map((group) => {
                        const nodes = levelNodes.filter(
                          (n) => (n.subGroup ?? '__default__') === group,
                        );
                        const isExclusive = Boolean(nodes[0]?.exclusiveGroup);

                        return (
                          <div key={group} className="space-y-1.5">
                            {group !== '__default__' && (
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                                  {group}
                                </span>
                                <span className="text-[10px] text-zinc-500">
                                  {isExclusive ? 'Selección única' : 'Múltiple'}
                                </span>
                              </div>
                            )}

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {nodes.map((node) => {
                                const isSelected = selectedSet.has(node.id);
                                const isConflicting = isSelected && conflictingNodeIds.has(node.id);
                                const isSuggested = !isSelected && unlockedIds.has(node.id);
                                const Icon = ICON_MAP[node.iconName] ?? Sparkles;
                                const label =
                                  mode === 'client' ? node.clientLabel : node.architectLabel;
                                const tooltip =
                                  mode === 'client' ? node.clientTooltip : node.architectTooltip;

                                return (
                                  <div key={node.id} className="relative">
                                    <button
                                      type="button"
                                      onClick={() => onToggleNode(node)}
                                      onMouseEnter={() => setHoveredTooltipId(node.id)}
                                      onMouseLeave={() => setHoveredTooltipId(null)}
                                      onFocus={() => setHoveredTooltipId(node.id)}
                                      onBlur={() => setHoveredTooltipId(null)}
                                      className={`group flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                                        isConflicting
                                          ? 'border-rose-500/70 bg-rose-950/30 text-rose-100 shadow-[0_0_15px_rgba(244,63,94,0.12)]'
                                          : isSelected
                                            ? 'border-cyan-500/70 bg-cyan-950/30 text-white shadow-[0_0_15px_rgba(6,182,212,0.12)]'
                                            : isSuggested
                                              ? 'border-amber-500/40 bg-amber-950/15 text-zinc-200 hover:border-amber-400/70'
                                              : 'border-zinc-800/90 bg-zinc-900/50 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                                      }`}
                                    >
                                      <div
                                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                          isConflicting
                                            ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                                            : isSelected
                                              ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                                              : 'border-zinc-800 bg-zinc-950 text-zinc-400 group-hover:text-zinc-200'
                                        }`}
                                      >
                                        <Icon className="h-3.5 w-3.5" />
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-1.5">
                                          <span className="text-xs font-medium leading-snug">
                                            {label}
                                          </span>
                                          <div className="flex shrink-0 items-center gap-1">
                                            {isConflicting && (
                                              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                                            )}
                                            {isSelected && !isConflicting && (
                                              <Check className="h-3.5 w-3.5 text-cyan-400" />
                                            )}
                                            {!isSelected && isSuggested && (
                                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
                                                Sugerido
                                              </span>
                                            )}
                                            <HelpCircle className="h-3 w-3 text-zinc-600 group-hover:text-zinc-400" />
                                          </div>
                                        </div>
                                      </div>
                                    </button>

                                    {/* Floating Tooltip */}
                                    {hoveredTooltipId === node.id && (
                                      <div
                                        role="tooltip"
                                        className="pointer-events-none absolute left-0 right-0 top-full z-30 mt-1.5 rounded-lg border border-zinc-700 bg-zinc-950/95 p-2.5 text-[11px] leading-relaxed text-zinc-200 shadow-xl backdrop-blur-md"
                                      >
                                        {tooltip}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
