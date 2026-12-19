import { useMemo, useState } from 'react';
import { BarChart3, Briefcase, Code2, Compass, FolderTree, ShieldAlert, Sparkles } from 'lucide-react';
import {
  DECISION_LEVELS,
  DECISION_NODES,
  NODE_MAP,
  type DecisionLevelId,
  type DecisionNode,
  type ViewMode,
} from './data/decisionTree';
import { analyzeArchitecture } from './engine/recommender';
import { DecisionTree } from './components/DecisionTree';
import { DiagramC4 } from './components/DiagramC4';
import { AnalysisPanel } from './components/AnalysisPanel';
import { BlueprintPanel } from './components/BlueprintPanel';
import { Watermark } from './components/Watermark';

const INITIAL_SELECTED = ['prod-webapp', 'auth-oauth', 'perf-lat-std', 'cache-redis', 'proc-sync', 'data-relational', 'team-small', 'time-mvp', 'budget-tight'];

export function App() {
  const [mode, setMode] = useState<ViewMode>('architect');
  const [activeTab, setActiveTab] = useState<'analysis' | 'blueprint'>('analysis');
  const [selectedIds, setSelectedIds] = useState<string[]>(INITIAL_SELECTED);
  const [lastSelectedId, setLastSelectedId] = useState<string | null>('cache-redis');
  const [expandedLevels, setExpandedLevels] = useState<DecisionLevelId[]>([
    'product',
    'functional',
    'performance',
  ]);

  const analysis = useMemo(() => analyzeArchitecture(selectedIds), [selectedIds]);
  const lastSelectedNode = lastSelectedId ? (NODE_MAP[lastSelectedId] ?? null) : null;

  const handleToggleNode = (node: DecisionNode) => {
    setLastSelectedId(node.id);
    setSelectedIds((prev) => {
      const exists = prev.includes(node.id);
      if (exists) {
        return prev.filter((id) => id !== node.id);
      }

      let next = [...prev];
      if (node.exclusiveGroup) {
        const siblingsToRemove = new Set(
          DECISION_NODES.filter((n) => n.exclusiveGroup === node.exclusiveGroup).map((n) => n.id),
        );
        next = next.filter((id) => !siblingsToRemove.has(id));
      }

      // Contextual expansion: if this node unlocks another level, auto-expand that level
      if (node.unlocksIds && node.unlocksIds.length > 0) {
        const levelsToOpen = new Set<DecisionLevelId>(expandedLevels);
        for (const uid of node.unlocksIds) {
          const target = NODE_MAP[uid];
          if (target) levelsToOpen.add(target.level);
        }
        setExpandedLevels(Array.from(levelsToOpen));
      }

      return [...next, node.id];
    });
  };

  const handleToggleLevel = (levelId: DecisionLevelId) => {
    setExpandedLevels((prev) =>
      prev.includes(levelId) ? prev.filter((id) => id !== levelId) : [...prev, levelId],
    );
  };

  const handleExpandAll = () => {
    setExpandedLevels(DECISION_LEVELS.map((l) => l.id));
  };

  const handleApplyPreset = (nodeIds: string[]) => {
    setSelectedIds(nodeIds);
    setLastSelectedId(nodeIds[nodeIds.length - 1] ?? null);
    setExpandedLevels(DECISION_LEVELS.map((l) => l.id));
  };

  const handleReset = () => {
    setSelectedIds([]);
    setLastSelectedId(null);
    setExpandedLevels(['product']);
  };

  return (
    <div className="min-h-screen bg-[#09090b] pb-16 text-zinc-100">
      {/* Subtle radial spotlight */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,_rgba(6,182,212,0.12),_transparent_70%)]"
        aria-hidden="true"
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-700/40 bg-[#0b0d12]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/25 via-slate-400/15 to-violet-500/25 text-cyan-200 ring-1 ring-cyan-400/40 shadow-[0_0_16px_rgba(34,211,238,0.18)]">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="metal-text text-sm font-bold tracking-tight sm:text-base">
                  ArchCompass
                </h1>
                <span className="hidden rounded-md border border-slate-700/60 bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 sm:inline-block">
                  Staff Architect & FinOps
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Asistente Multimodal de Decisiones, Trade-offs y Estimación Cloud
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Conflict Badge */}
            {analysis.conflicts.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-[11px] font-medium text-rose-200">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                <span>{analysis.conflicts.length} alerta(s)</span>
              </div>
            )}

            {/* Quick OPEX Pill */}
            <div className="hidden items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-[11px] text-zinc-300 md:inline-flex">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span>
                OPEX:{' '}
                <strong className="text-white">
                  {analysis.finops.opexMin}–{analysis.finops.opexMax}€/mes
                </strong>
              </span>
            </div>

            {/* Dual-Mode Toggle: Modo Cliente vs Modo Arquitecto */}
            <div
              role="group"
              aria-label="Selector de vocabulario"
              className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/90 p-1"
            >
              <button
                type="button"
                onClick={() => setMode('client')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  mode === 'client'
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" />
                Modo Cliente
              </button>
              <button
                type="button"
                onClick={() => setMode('architect')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  mode === 'architect'
                    ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Modo Arquitecto
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Expansive Decision Tree */}
          <div className="lg:col-span-5">
            <DecisionTree
              mode={mode}
              selectedIds={selectedIds}
              expandedLevels={expandedLevels}
              conflicts={analysis.conflicts}
              onToggleNode={handleToggleNode}
              onToggleLevel={handleToggleLevel}
              onExpandAll={handleExpandAll}
              onApplyPreset={handleApplyPreset}
              onReset={handleReset}
            />
          </div>

          {/* Right Column: Live C4 Diagram + Tabbed Analysis / Blueprint */}
          <div className="flex flex-col gap-5 lg:col-span-7">
            <DiagramC4 selectedIds={selectedIds} analysis={analysis} mode={mode} />

            {/* Right Panel View Tabs */}
            <div
              role="tablist"
              aria-label="Vistas de análisis"
              className="metal-card inline-flex w-full rounded-2xl p-1 backdrop-blur-sm sm:w-fit"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'analysis'}
                onClick={() => setActiveTab('analysis')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:flex-initial ${
                  activeTab === 'analysis'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 text-cyan-400" />
                Análisis, Trade-offs & FinOps
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'blueprint'}
                onClick={() => setActiveTab('blueprint')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:flex-initial ${
                  activeTab === 'blueprint'
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <FolderTree className="h-3.5 w-3.5 text-violet-400" />
                Blueprint de Construcción (Capas & Clases)
              </button>
            </div>

            {activeTab === 'analysis' ? (
              <AnalysisPanel
                mode={mode}
                selectedIds={selectedIds}
                lastSelectedNode={lastSelectedNode}
                analysis={analysis}
              />
            ) : (
              <BlueprintPanel blueprint={analysis.blueprint} mode={mode} />
            )}
          </div>
        </div>
      </main>

      <Watermark />
    </div>
  );
}

export default App;
