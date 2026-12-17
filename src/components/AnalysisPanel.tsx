import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  Download,
  FileText,
  Gauge,
  Layers,
  Scale,
  Server,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { DecisionNode, ViewMode } from '../data/decisionTree';
import { generateAdrMarkdown, type ArchitectureAnalysis } from '../engine/recommender';

interface AnalysisPanelProps {
  mode: ViewMode;
  selectedIds: string[];
  lastSelectedNode: DecisionNode | null;
  analysis: ArchitectureAnalysis;
}

interface MetricBarProps {
  label: string;
  value: number;
  colorClass: string;
}

function MetricBar({ label, value, colorClass }: MetricBarProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-300">{label}</span>
        <span className="font-mono font-semibold text-zinc-200">{value}/100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800/90">
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export function AnalysisPanel({
  mode,
  selectedIds,
  lastSelectedNode,
  analysis,
}: AnalysisPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyAdr = async () => {
    const md = generateAdrMarkdown(selectedIds, analysis, mode);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleDownloadAdr = () => {
    const md = generateAdrMarkdown(selectedIds, analysis, mode);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ADR-arquitectura-${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="flex flex-col gap-4">
      {/* 1. Export ADR Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-3.5 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Análisis Arquitectónico & FinOps
            </h2>
            <p className="text-[11px] text-zinc-400">
              Exporta este análisis como ADR profesional en Markdown
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAdr}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-cyan-500/60 hover:text-cyan-200"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copiar ADR
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadAdr}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/90 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-cyan-400"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar .md
          </button>
        </div>
      </div>

      {/* 2. Impacto Inmediato de la Última Selección */}
      {lastSelectedNode && (
        <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/25 via-zinc-900/70 to-zinc-950/80 p-4 backdrop-blur-sm">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              Impacto de la última selección
            </span>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
              {mode === 'client' ? lastSelectedNode.clientLabel : lastSelectedNode.architectLabel}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-3">
              <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Pros concretos
              </h4>
              <ul className="space-y-1 text-xs text-zinc-300">
                {lastSelectedNode.pros.map((pro) => (
                  <li key={pro} className="flex items-start gap-1.5">
                    <span className="text-emerald-400">•</span>
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-amber-500/20 bg-amber-950/15 p-3">
              <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Contras y riesgos
              </h4>
              <ul className="space-y-1 text-xs text-zinc-300">
                {lastSelectedNode.cons.map((con) => (
                  <li key={con} className="flex items-start gap-1.5">
                    <span className="text-amber-400">•</span>
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 3. Detector de Conflictos y Sobreingeniería */}
      {analysis.conflicts.length > 0 && (
        <div className="space-y-2.5">
          {analysis.conflicts.map((conflict) => {
            const isCritical = conflict.severity === 'critical';
            return (
              <div
                key={conflict.id}
                className={`rounded-2xl border p-3.5 backdrop-blur-sm ${
                  isCritical
                    ? 'border-rose-500/50 bg-rose-950/25'
                    : 'border-amber-500/45 bg-amber-950/20'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isCritical ? (
                    <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  )}
                  <div className="space-y-1">
                    <h4
                      className={`text-xs font-semibold ${
                        isCritical ? 'text-rose-200' : 'text-amber-200'
                      }`}
                    >
                      {conflict.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-zinc-300">{conflict.description}</p>
                    <p className="text-xs leading-relaxed text-zinc-200">
                      <span className="font-semibold text-cyan-300">Mitigación recomendada: </span>
                      {conflict.mitigation}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. FinOps & Estimador Dinámico */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-4 backdrop-blur-sm">
        <div className="mb-3 flex items-center gap-2">
          <Wallet className="h-4 w-4 text-emerald-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Estimación de Esfuerzo y FinOps
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <span className="text-[11px] text-zinc-400">CAPEX (Desarrollo Inicial)</span>
            <p className="mt-1 text-base font-bold text-white">
              {analysis.finops.capexMin.toLocaleString('es-ES')}€ –{' '}
              {analysis.finops.capexMax.toLocaleString('es-ES')}€
            </p>
            <span className="text-[10px] text-zinc-500">Rango orientativo llave en mano</span>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <span className="text-[11px] text-zinc-400">OPEX (Cloud Mensual)</span>
            <p className="mt-1 text-base font-bold text-cyan-300">
              {analysis.finops.opexMin.toLocaleString('es-ES')}€ –{' '}
              {analysis.finops.opexMax.toLocaleString('es-ES')}€/mes
            </p>
            <span className="text-[10px] text-zinc-500">Infraestructura, caché, BD e IA</span>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
            <span className="text-[11px] text-zinc-400">Esfuerzo Estimado</span>
            <p className="mt-1 text-base font-bold text-violet-300">
              {analysis.finops.effortLabel}
            </p>
            <div className="mt-1 flex items-center gap-1 text-[10px] text-zinc-400">
              <Users className="h-3 w-3 shrink-0" />
              <span className="truncate" title={analysis.finops.profiles.join(', ')}>
                {analysis.finops.profiles.join(' · ')}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Visual Impact Bars */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-zinc-800/80 pt-3.5 sm:grid-cols-2">
          <MetricBar
            label="Complejidad Operativa"
            value={analysis.metrics.complexity}
            colorClass="bg-amber-400"
          />
          <MetricBar
            label="Rendimiento y Escalabilidad"
            value={analysis.metrics.performance}
            colorClass="bg-cyan-400"
          />
          <MetricBar
            label="Time-to-Market (Velocidad)"
            value={analysis.metrics.timeToMarket}
            colorClass="bg-emerald-400"
          />
          <MetricBar
            label="Coste de Mantenimiento"
            value={analysis.metrics.maintenance}
            colorClass="bg-rose-400"
          />
        </div>
      </div>

      {/* 5. Recomendación de Stack y Arquitectura */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-4 backdrop-blur-sm">
        <div className="mb-3 flex items-center gap-2">
          <Cpu className="h-4 w-4 text-cyan-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Stack y Patrón Arquitectónico Recomendado
          </h3>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                <Server className="h-3.5 w-3.5" />
                Lenguaje y Framework Principal
              </div>
              <p className="mt-1 text-xs font-semibold text-white">
                {analysis.recommendation.primaryStack}
              </p>
              <p className="mt-1 text-[11px] text-zinc-400">
                <span className="text-zinc-300">Alternativa viable:</span>{' '}
                {analysis.recommendation.alternativeStack}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                {analysis.recommendation.justification}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-violet-300">
                <Layers className="h-3.5 w-3.5" />
                Patrón Arquitectónico
              </div>
              <p className="mt-1 text-xs font-semibold text-white">
                {analysis.recommendation.pattern}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-400">
                {analysis.recommendation.patternRationale}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                <Database className="h-3.5 w-3.5" />
                Estrategia de Datos
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                {analysis.recommendation.dataStrategy}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
                <Gauge className="h-3.5 w-3.5" />
                Estrategia de Caché
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                {analysis.recommendation.cacheStrategy}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
                <TrendingUp className="h-3.5 w-3.5" />
                Rendimiento & Mitigación
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                {analysis.recommendation.performanceMitigation}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Matriz de Trade-offs */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-4 backdrop-blur-sm">
        <div className="mb-3 flex items-center gap-2">
          <Scale className="h-4 w-4 text-zinc-300" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Matriz de Trade-offs: Qué Ganamos vs. Qué Perdemos
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-3">
            <h4 className="mb-2 text-xs font-semibold text-emerald-300">✅ Qué Ganamos</h4>
            {analysis.gains.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {analysis.gains.map((gain) => (
                  <span
                    key={gain}
                    className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-200"
                  >
                    {gain}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500">Selecciona nodos en el árbol para evaluar.</p>
            )}
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-3">
            <h4 className="mb-2 text-xs font-semibold text-amber-300">
              ⚠️ Qué Perdemos / Asumimos
            </h4>
            {analysis.losses.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {analysis.losses.map((loss) => (
                  <span
                    key={loss}
                    className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-200"
                  >
                    {loss}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500">Selecciona nodos en el árbol para evaluar.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
