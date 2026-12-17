import type { ViewMode } from '../data/decisionTree';
import type { ArchitectureAnalysis } from '../engine/recommender';

interface DiagramC4Props {
  selectedIds: string[];
  analysis: ArchitectureAnalysis;
  mode: ViewMode;
}

interface BlockProps {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle: string;
  active: boolean;
  accent?: 'cyan' | 'violet' | 'emerald' | 'amber' | 'sky';
}

const ACCENT_COLORS = {
  cyan: { stroke: '#22d3ee', fill: '#083344', text: '#cffafe', badge: '#06b6d4' },
  violet: { stroke: '#a78bfa', fill: '#2e1065', text: '#ede9fe', badge: '#8b5cf6' },
  emerald: { stroke: '#34d399', fill: '#022c22', text: '#d1fae5', badge: '#10b981' },
  amber: { stroke: '#fbbf24', fill: '#451a03', text: '#fef3c7', badge: '#f59e0b' },
  sky: { stroke: '#38bdf8', fill: '#082f49', text: '#e0f2fe', badge: '#0ea5e9' },
};

function C4Block({ x, y, w, h, title, subtitle, active, accent = 'cyan' }: BlockProps) {
  const palette = ACCENT_COLORS[accent];
  return (
    <g
      className="transition-all duration-300"
      style={{ opacity: active ? 1 : 0.22 }}
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        fill={active ? palette.fill : '#18181b'}
        fillOpacity={active ? 0.55 : 0.5}
        stroke={active ? palette.stroke : '#3f3f46'}
        strokeWidth={active ? 1.6 : 1}
        strokeDasharray={active ? undefined : '4 3'}
      />
      <text
        x={x + w / 2}
        y={y + 22}
        textAnchor="middle"
        fill={active ? '#ffffff' : '#a1a1aa'}
        fontSize="11.5"
        fontWeight="600"
      >
        {title}
      </text>
      <text
        x={x + w / 2}
        y={y + 38}
        textAnchor="middle"
        fill={active ? palette.text : '#71717a'}
        fontSize="9.5"
      >
        {subtitle}
      </text>
    </g>
  );
}

export function DiagramC4({ selectedIds, analysis, mode }: DiagramC4Props) {
  const has = (id: string) => selectedIds.includes(id);

  const hasWeb = has('prod-webapp') || (!has('prod-mobile') && !has('prod-iot') && !has('prod-api'));
  const hasMobile = has('prod-mobile');
  const hasIot = has('prod-iot');
  const hasCdn = has('cache-cdn') || has('perf-lat-sub50');
  const hasRedis = has('cache-redis') || has('cache-cdn');
  const hasKafka = has('proc-kafka');
  const hasAsync = has('proc-async') || has('prod-iot') || hasKafka;
  const hasAi = has('prod-ai') || has('func-rag');
  const hasRealtime = has('func-realtime');
  const hasSearch = has('func-search');
  const hasK8s = has('infra-cloud-k8s');

  const hasSql = has('data-relational') || (!has('data-nosql') && !has('data-timeseries') && !has('data-vector'));
  const hasNosql = has('data-nosql');
  const hasTimeseries = has('data-timeseries');
  const hasVector = has('data-vector') || has('func-rag');

  const coreTitle = has('prod-api') && !has('team-small')
    ? analysis.blueprint.isJavaSpring
      ? 'Spring Boot Microservicios'
      : 'Microservicios / Dominio'
    : analysis.recommendation.pattern.includes('Event-Driven')
      ? analysis.blueprint.isJavaSpring
        ? 'Spring Boot Event-Driven'
        : 'Core Event-Driven'
      : 'Core App (Monolito Modular)';

  const coreSubtitle = hasK8s
    ? 'Docker + K8s (AWS/GCP/Azure)'
    : has('func-payments')
      ? 'Incl. Payments & Ledger'
      : 'Lógica de Dominio';

  const authTag = has('auth-sso')
    ? 'SSO SAML / OIDC'
    : has('auth-oauth')
      ? 'OAuth2 / OIDC'
      : has('auth-jwt')
        ? 'JWT Auth'
        : 'API Gateway';

  return (
    <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-4 backdrop-blur-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Diagrama de Arquitectura Dinámico (C4 Contenedores)
          </h3>
          <p className="text-[11px] text-zinc-500">
            {mode === 'client'
              ? 'Vista visual de las piezas que componen tu plataforma en tiempo real'
              : 'Topología C4 viva: los bloques y flujos mutan según los nodos activos'}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            Activo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full border border-zinc-600 bg-zinc-900" />
            Opcional / Inactivo
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-800/80 bg-[#070709] p-2">
        <svg
          viewBox="0 0 760 410"
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="Diagrama C4 dinámico de arquitectura"
        >
          <defs>
            <marker
              id="arrow-cyan"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
            </marker>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#52525b" />
            </marker>
          </defs>

          {/* Subtle grid background */}
          <pattern id="c4-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#18181b" strokeWidth="0.8" />
          </pattern>
          <rect width="760" height="410" fill="url(#c4-grid)" rx="8" />

          {/* Connections Layer */}
          {/* Clients -> Edge/Gateway */}
          <line
            x1="150"
            y1="66"
            x2={hasCdn ? '240' : '380'}
            y2="112"
            stroke={hasWeb ? '#22d3ee' : '#3f3f46'}
            strokeWidth={hasWeb ? 1.6 : 1}
            className={hasWeb ? 'animate-flow' : ''}
            markerEnd={hasWeb ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />
          <line
            x1="380"
            y1="66"
            x2="380"
            y2="112"
            stroke={hasMobile ? '#22d3ee' : '#3f3f46'}
            strokeWidth={hasMobile ? 1.6 : 1}
            className={hasMobile ? 'animate-flow' : ''}
            markerEnd={hasMobile ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />
          <line
            x1="610"
            y1="66"
            x2="450"
            y2="112"
            stroke={hasIot ? '#a78bfa' : '#3f3f46'}
            strokeWidth={hasIot ? 1.6 : 1}
            className={hasIot ? 'animate-flow' : ''}
            markerEnd={hasIot ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />

          {/* CDN <-> Gateway */}
          {hasCdn && (
            <line
              x1="280"
              y1="140"
              x2="315"
              y2="140"
              stroke="#38bdf8"
              strokeWidth="1.6"
              markerEnd="url(#arrow-cyan)"
            />
          )}

          {/* Gateway -> Core */}
          <line
            x1="380"
            y1="168"
            x2="380"
            y2="210"
            stroke="#22d3ee"
            strokeWidth="1.8"
            className="animate-flow"
            markerEnd="url(#arrow-cyan)"
          />

          {/* Core -> Redis */}
          <line
            x1="285"
            y1="238"
            x2="205"
            y2="238"
            stroke={hasRedis ? '#38bdf8' : '#3f3f46'}
            strokeWidth={hasRedis ? 1.6 : 1}
            markerEnd={hasRedis ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />

          {/* Core -> Async Workers */}
          <line
            x1="475"
            y1="238"
            x2="555"
            y2="238"
            stroke={hasAsync ? '#fbbf24' : '#3f3f46'}
            strokeWidth={hasAsync ? 1.6 : 1}
            markerEnd={hasAsync ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />

          {/* Core -> AI/LLM */}
          <line
            x1="540"
            y1="210"
            x2="635"
            y2="168"
            stroke={hasAi ? '#a78bfa' : '#3f3f46'}
            strokeWidth={hasAi ? 1.6 : 1}
            markerEnd={hasAi ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />

          {/* Core -> Data Layer */}
          <line
            x1="325"
            y1="266"
            x2="115"
            y2="320"
            stroke={hasSql ? '#34d399' : '#3f3f46'}
            strokeWidth={hasSql ? 1.6 : 1}
            markerEnd={hasSql ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />
          <line
            x1="355"
            y1="266"
            x2="255"
            y2="320"
            stroke={hasNosql ? '#34d399' : '#3f3f46'}
            strokeWidth={hasNosql ? 1.6 : 1}
            markerEnd={hasNosql ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />
          <line
            x1="395"
            y1="266"
            x2="395"
            y2="320"
            stroke={hasTimeseries ? '#34d399' : '#3f3f46'}
            strokeWidth={hasTimeseries ? 1.6 : 1}
            markerEnd={hasTimeseries ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />
          <line
            x1="430"
            y1="266"
            x2="535"
            y2="320"
            stroke={hasVector ? '#a78bfa' : '#3f3f46'}
            strokeWidth={hasVector ? 1.6 : 1}
            markerEnd={hasVector ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />
          <line
            x1="465"
            y1="266"
            x2="670"
            y2="320"
            stroke={hasSearch ? '#38bdf8' : '#3f3f46'}
            strokeWidth={hasSearch ? 1.6 : 1}
            markerEnd={hasSearch ? 'url(#arrow-cyan)' : 'url(#arrow-muted)'}
          />

          {/* ROW 1: CLIENTS */}
          <C4Block
            x={65}
            y={14}
            w={170}
            h={52}
            title="Web Client"
            subtitle="React / Next.js SPA-SSR"
            active={hasWeb}
            accent="cyan"
          />
          <C4Block
            x={295}
            y={14}
            w={170}
            h={52}
            title="Mobile Client"
            subtitle="iOS & Android (Expo/Flutter)"
            active={hasMobile}
            accent="cyan"
          />
          <C4Block
            x={525}
            y={14}
            w={170}
            h={52}
            title="IoT / Edge Devices"
            subtitle="MQTT / WebSockets Telemetry"
            active={hasIot}
            accent="violet"
          />

          {/* ROW 2: EDGE, GATEWAY & AI */}
          <C4Block
            x={90}
            y={112}
            w={190}
            h={54}
            title="CDN & Edge Cache"
            subtitle="Cloudflare / Edge Compute"
            active={hasCdn}
            accent="sky"
          />
          <C4Block
            x={315}
            y={112}
            w={190}
            h={54}
            title={hasRealtime ? 'Gateway + WS Hub' : 'API Gateway & Auth'}
            subtitle={authTag}
            active={true}
            accent="cyan"
          />
          <C4Block
            x={545}
            y={112}
            w={175}
            h={54}
            title="LLM Gateway / RAG"
            subtitle="Guardrails + Streaming"
            active={hasAi}
            accent="violet"
          />

          {/* ROW 3: CACHE, CORE, ASYNC */}
          <C4Block
            x={30}
            y={210}
            w={175}
            h={56}
            title="Redis / Valkey Cache"
            subtitle="In-Memory + Pub/Sub"
            active={hasRedis}
            accent="sky"
          />
          <C4Block
            x={285}
            y={210}
            w={190}
            h={56}
            title={coreTitle}
            subtitle={coreSubtitle}
            active={true}
            accent="cyan"
          />
          <C4Block
            x={555}
            y={210}
            w={175}
            h={56}
            title={hasKafka ? 'Apache Kafka Bus' : 'Colas & Workers'}
            subtitle={hasKafka ? 'Topics + Event Streaming' : 'BullMQ / SQS / Jobs'}
            active={hasAsync}
            accent="amber"
          />

          {/* ROW 4: DATA & SEARCH */}
          <C4Block
            x={25}
            y={322}
            w={135}
            h={56}
            title="PostgreSQL / Aurora"
            subtitle="Relacional ACID / Oracle"
            active={hasSql}
            accent="emerald"
          />
          <C4Block
            x={172}
            y={322}
            w={135}
            h={56}
            title="NoSQL Docs"
            subtitle="Mongo / DynamoDB"
            active={hasNosql}
            accent="emerald"
          />
          <C4Block
            x={319}
            y={322}
            w={135}
            h={56}
            title="TimescaleDB"
            subtitle="Series Temporales"
            active={hasTimeseries}
            accent="emerald"
          />
          <C4Block
            x={466}
            y={322}
            w={135}
            h={56}
            title="Vector DB"
            subtitle="Qdrant / pgvector"
            active={hasVector}
            accent="violet"
          />
          <C4Block
            x={613}
            y={322}
            w={125}
            h={56}
            title="Search Engine"
            subtitle="Meili / Elastic"
            active={hasSearch}
            accent="sky"
          />
        </svg>
      </div>
    </div>
  );
}
