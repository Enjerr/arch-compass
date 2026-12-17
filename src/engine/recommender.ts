import { DECISION_NODES, NODE_MAP, type DecisionNode, type ViewMode } from '../data/decisionTree';

export type ConflictSeverity = 'critical' | 'warning';

export interface ArchitectureConflict {
  id: string;
  severity: ConflictSeverity;
  title: string;
  description: string;
  mitigation: string;
  involvedNodeIds: string[];
}

export interface StackRecommendation {
  primaryStack: string;
  alternativeStack: string;
  justification: string;
  pattern: string;
  patternRationale: string;
  dataStrategy: string;
  cacheStrategy: string;
  performanceMitigation: string;
}

export interface FinOpsEstimate {
  effortWeeksMin: number;
  effortWeeksMax: number;
  effortLabel: string;
  profiles: string[];
  capexMin: number;
  capexMax: number;
  opexMin: number;
  opexMax: number;
}

export interface ImpactMetrics {
  complexity: number;
  performance: number;
  timeToMarket: number;
  maintenance: number;
}

export interface ArchitectureAnalysis {
  activeNodes: DecisionNode[];
  gains: string[];
  losses: string[];
  conflicts: ArchitectureConflict[];
  recommendation: StackRecommendation;
  finops: FinOpsEstimate;
  metrics: ImpactMetrics;
}

function clamp(value: number, min = 8, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function formatEffortLabel(minWeeks: number, maxWeeks: number): string {
  if (maxWeeks <= 0) return 'Por definir';
  if (maxWeeks <= 10) {
    return `${Math.max(1, Math.round(minWeeks))} – ${Math.round(maxWeeks)} semanas`;
  }
  const minMonths = (minWeeks / 4.3).toFixed(1).replace('.0', '');
  const maxMonths = (maxWeeks / 4.3).toFixed(1).replace('.0', '');
  return `${minMonths} – ${maxMonths} meses (${Math.round(minWeeks)}–${Math.round(maxWeeks)} sem)`;
}

export function analyzeArchitecture(selectedIds: string[]): ArchitectureAnalysis {
  const activeSet = new Set(selectedIds);
  const activeNodes = DECISION_NODES.filter((n) => activeSet.has(n.id));
  const has = (id: string) => activeSet.has(id);

  // 1. Aggregate Trade-offs
  const gainsSet = new Set<string>();
  const lossesSet = new Set<string>();
  for (const node of activeNodes) {
    node.gains.forEach((g) => gainsSet.add(g));
    node.losses.forEach((l) => lossesSet.add(l));
  }

  // 2. Conflict & Over-engineering Detector
  const conflicts: ArchitectureConflict[] = [];

  if (has('team-small') && (has('prod-api') || has('perf-high-concurrency'))) {
    conflicts.push({
      id: 'conflict-small-team-micro',
      severity: 'critical',
      title: 'Alerta de Sobreingeniería: Equipo Lean vs. Alta Complejidad Distribuida',
      description:
        'Un equipo de 1-2 desarrolladores operando microservicios o auto-scaling complejo dedicará más tiempo a DevOps, CI/CD y depuración en red que a entregar producto.',
      mitigation:
        'Adopta un Monolito Modular bien estructurado (con límites de dominio claros) sobre PaaS gestionado. Podrás extraer servicios más adelante si el negocio lo exige.',
      involvedNodeIds: ['team-small', has('prod-api') ? 'prod-api' : 'perf-high-concurrency'],
    });
  }

  if (has('budget-tight') && (has('perf-lat-sub50') || has('budget-scale'))) {
    conflicts.push({
      id: 'conflict-tight-budget-sub50',
      severity: 'critical',
      title: 'Inviabilidad Económica: Presupuesto Ajustado vs. Multi-Región / Sub-50ms',
      description:
        'Garantizar latencia <50ms global exige replicación de datos multi-región, Edge compute y tráfico inter-región que disparan el OPEX mensual por encima de un marco FinOps Lean.',
      mitigation:
        'Mantén una única región cloud cercana a tu mercado principal y apóyate en CDN Edge (Cloudflare) para activos estáticos y respuestas públicas cacheables.',
      involvedNodeIds: ['budget-tight', 'perf-lat-sub50'],
    });
  }

  if (
    has('cache-none') &&
    has('data-relational') &&
    (has('perf-high-concurrency') || has('func-realtime') || has('prod-iot'))
  ) {
    conflicts.push({
      id: 'conflict-nocache-db-bottleneck',
      severity: 'critical',
      title: 'Cuello de Botella Crítico en Base de Datos Relacional',
      description:
        'Enviar alta concurrencia o tráfico en tiempo real directamente a PostgreSQL/MySQL sin capa de caché agotará rápidamente el pool de conexiones y la CPU del motor ACID.',
      mitigation:
        'Introduce Redis/Valkey con patrón Cache-Aside para lecturas calientes, añade PgBouncer para connection pooling y considera CDN para contenido público.',
      involvedNodeIds: ['cache-none', 'data-relational'],
    });
  }

  if (has('time-mvp') && (has('prod-api') || has('perf-lat-sub50') || has('time-ent'))) {
    conflicts.push({
      id: 'conflict-mvp-complexity',
      severity: 'warning',
      title: 'Riesgo de Time-to-Market: MVP con Arquitectura Pesada',
      description:
        'Las piezas distribuidas o multi-región añaden semanas de infraestructura base antes de validar la propuesta de valor con usuarios reales.',
      mitigation:
        'Prioriza un despliegue monolítico modular o serverless ligero (Next.js / Fastify + Managed DB) para validar en 4-6 semanas.',
      involvedNodeIds: ['time-mvp', has('prod-api') ? 'prod-api' : 'perf-lat-sub50'],
    });
  }

  if ((has('prod-ai') || has('func-rag')) && !has('data-vector')) {
    conflicts.push({
      id: 'conflict-ai-no-vector',
      severity: 'warning',
      title: 'Falta Almacenamiento Semántico para IA / RAG',
      description:
        'Has activado capacidades de IA/RAG pero no has seleccionado una Base de Datos Vectorial para indexar y recuperar embeddings por similitud.',
      mitigation:
        'Activa "BD Vectorial" (puedes usar pgvector dentro de PostgreSQL si quieres evitar un servicio adicional en fases tempranas).',
      involvedNodeIds: [has('func-rag') ? 'func-rag' : 'prod-ai'],
    });
  }

  if ((has('prod-iot') || has('func-realtime')) && has('proc-sync')) {
    conflicts.push({
      id: 'conflict-realtime-sync',
      severity: 'warning',
      title: 'Riesgo de Bloqueo por Procesamiento Síncrono',
      description:
        'La ingesta IoT o eventos en tiempo real bajo procesamiento estrictamente síncrono puede provocar timeouts y pérdida de mensajes ante ráfagas.',
      mitigation:
        'Cambia a "Procesamiento Asíncrono (Colas / Workers)" para desacoplar la ingesta del procesamiento pesado.',
      involvedNodeIds: [has('prod-iot') ? 'prod-iot' : 'func-realtime', 'proc-sync'],
    });
  }

  if (has('budget-tight') && has('auth-sso')) {
    conflicts.push({
      id: 'conflict-budget-sso',
      severity: 'warning',
      title: 'Impacto FinOps: SSO Empresarial con Presupuesto Ajustado',
      description:
        'Los proveedores de SSO SAML/SCIM suelen cobrar por conexión empresarial (50€–150€/mes por tenant), lo que presiona un presupuesto ajustado.',
      mitigation:
        'Evalúa soluciones open-source self-hosted (Keycloak / Authentik) o limita SSO a planes Enterprise de pago.',
      involvedNodeIds: ['budget-tight', 'auth-sso'],
    });
  }

  // 3. Stack & Architectural Pattern Recommendation
  let primaryStack = 'TypeScript + Next.js (Full-Stack) + Node.js/Fastify';
  let alternativeStack = 'Python (FastAPI) + React SPA (Vite)';
  let justification =
    'Unifica el lenguaje en todo el stack (TypeScript), maximiza la velocidad de entrega y ofrece tipado end-to-end.';

  if (has('prod-ai') || has('func-rag')) {
    primaryStack = 'Next.js (TypeScript) + Python (FastAPI) AI Service';
    alternativeStack = 'Full TypeScript (Next.js + Vercel AI SDK + LangGraph.js)';
    justification =
      'Python domina el ecosistema de embeddings, chunking y evaluación de LLMs, mientras Next.js aporta streaming de UI reactiva.';
  } else if (has('prod-iot')) {
    primaryStack = 'Go / Rust (Ingesta MQTT/WS) + TypeScript Dashboard (React)';
    alternativeStack = 'Node.js (Fastify) + EMQX Broker + React';
    justification =
      'Go gestiona decenas de miles de goroutines concurrentes con huella mínima de memoria para telemetría continua.';
  } else if (has('prod-mobile') && !has('prod-webapp')) {
    primaryStack = 'React Native (Expo) + TypeScript BFF (NestJS / Fastify)';
    alternativeStack = 'Flutter (Dart) + Go / Node.js API';
    justification =
      'Expo acelera el ciclo de compilación OTA y comparte lógica/tipos TypeScript con el Backend-for-Frontend.';
  } else if (has('prod-api') && !has('prod-webapp')) {
    primaryStack = 'NestJS / Fastify (TypeScript) o Go (Fiber/Gin)';
    alternativeStack = 'Java (Spring Boot) / .NET 9 para entornos Enterprise';
    justification =
      'Contratos OpenAPI estrictos, alto throughput y excelente soporte de observabilidad OpenTelemetry.';
  }

  let pattern = 'Monolito Modular (Modular Monolith)';
  let patternRationale =
    'Mantiene límites de dominio estrictos en un único despliegue, evitando latencia de red y complejidad operacional prematura.';

  if (has('prod-api') && (has('team-large') || has('perf-high-concurrency')) && !has('team-small')) {
    pattern = 'Microservicios Orientados a Dominio (DDD) + API Gateway';
    patternRationale =
      'Con múltiples squads o alta concurrencia heterogénea, el despliegue independiente evita cuellos de botella entre equipos.';
  } else if (has('prod-iot') || (has('proc-async') && has('func-realtime'))) {
    pattern = 'Arquitectura Event-Driven (EDA) + Workers Desacoplados';
    patternRationale =
      'Desacopla productores de consumidores mediante brokers de eventos, absorbiendo ráfagas de tráfico sin degradar la API.';
  } else if (has('time-ent') || has('func-payments')) {
    pattern = 'Arquitectura Hexagonal (Ports & Adapters)';
    patternRationale =
      'Aísla la lógica crítica de negocio (pagos, compliance) de proveedores externos y frameworks facilitando tests deterministas.';
  } else if (has('time-mvp') && has('budget-tight') && !has('func-realtime')) {
    pattern = 'Serverless / Jamstack Pragmático';
    patternRationale =
      'Pago por uso real (scale-to-zero) y mantenimiento mínimo de servidores para validar el MVP rápidamente.';
  }

  // Data Strategy
  const dataParts: string[] = [];
  if (has('data-relational')) dataParts.push('PostgreSQL (ACID + JSONB)');
  if (has('data-nosql')) dataParts.push('MongoDB / DynamoDB (Documental)');
  if (has('data-timeseries')) dataParts.push('TimescaleDB / InfluxDB (Series Temporales)');
  if (has('data-vector')) {
    dataParts.push(
      has('data-relational')
        ? 'pgvector (integrado en PostgreSQL para simplificar ops)'
        : 'Qdrant / Pinecone (Índice Vectorial HNSW)',
    );
  }
  const dataStrategy =
    dataParts.length > 0
      ? dataParts.join(' + ')
      : 'PostgreSQL recomendado por defecto por su equilibrio ACID y versatilidad.';

  // Cache Strategy
  let cacheStrategy = 'Sin capa de caché dedicada (lectura directa a BD).';
  if (has('cache-cdn')) {
    cacheStrategy =
      'Caché Multi-capa: Edge CDN (Cloudflare/CloudFront con Stale-While-Revalidate) + Redis L2 para sesiones, rate-limiting y queries calientes.';
  } else if (has('cache-redis')) {
    cacheStrategy =
      'Redis / Valkey gestionado con patrón Cache-Aside, TTLs diferenciados y soporte de Pub/Sub.';
  }

  // Performance Mitigation
  const perfNotes: string[] = [];
  if (has('perf-lat-sub50')) {
    perfNotes.push('Despliegue Edge + Read Replicas geo-distribuidas');
  }
  if (has('perf-high-concurrency')) {
    perfNotes.push('Connection Pooling (PgBouncer), Auto-scaling horizontal (HPA) y Circuit Breakers');
  }
  if (has('func-rag') || has('prod-ai')) {
    perfNotes.push('Streaming SSE de tokens para reducir TTFT percibido y caché semántica de prompts');
  }
  if (has('func-search')) {
    perfNotes.push('Desacoplar búsquedas full-text hacia índice invertido dedicado (Meilisearch/Elastic)');
  }
  const performanceMitigation =
    perfNotes.length > 0
      ? perfNotes.join(' · ')
      : 'Optimización estándar con índices SQL adecuados, paginación por cursor y compresión Brotli/Gzip.';

  // 4. FinOps & Effort Calculation
  let effortMin = 2;
  let effortMax = 4;
  let capexMin = 3000;
  let capexMax = 6000;
  let opexMin = 25;
  let opexMax = 75;

  let complexity = 15;
  let performance = 35;
  let timeToMarket = 65;
  let maintenance = 15;

  for (const node of activeNodes) {
    effortMin += node.effortWeeksMin;
    effortMax += node.effortWeeksMax;
    capexMin += node.capexMin;
    capexMax += node.capexMax;
    opexMin += node.opexMin;
    opexMax += node.opexMax;

    complexity += node.impact.complexity;
    performance += node.impact.performance;
    timeToMarket += node.impact.timeToMarket;
    maintenance += node.impact.maintenance;
  }

  // Team velocity adjustment
  if (has('team-large')) {
    effortMin = Math.max(3, effortMin * 0.78);
    effortMax = Math.max(5, effortMax * 0.82);
  } else if (has('team-medium')) {
    effortMin = Math.max(2, effortMin * 0.9);
    effortMax = Math.max(4, effortMax * 0.92);
  }

  capexMin = Math.max(2500, Math.round(capexMin / 500) * 500);
  capexMax = Math.max(capexMin + 2000, Math.round(capexMax / 500) * 500);
  opexMin = Math.max(15, Math.round(opexMin / 10) * 10);
  opexMax = Math.max(opexMin + 40, Math.round(opexMax / 10) * 10);

  const profiles: string[] = ['Tech Lead / Arquitecto'];
  if (has('prod-webapp') || has('prod-mobile')) profiles.push('Frontend / Mobile Dev');
  profiles.push('Backend Engineer');
  if (has('prod-ai') || has('func-rag')) profiles.push('AI / Data Engineer');
  if (has('perf-high-concurrency') || has('perf-lat-sub50') || has('prod-api')) {
    profiles.push('DevOps / Cloud SRE');
  }

  return {
    activeNodes,
    gains: Array.from(gainsSet),
    losses: Array.from(lossesSet),
    conflicts,
    recommendation: {
      primaryStack,
      alternativeStack,
      justification,
      pattern,
      patternRationale,
      dataStrategy,
      cacheStrategy,
      performanceMitigation,
    },
    finops: {
      effortWeeksMin: effortMin,
      effortWeeksMax: effortMax,
      effortLabel: formatEffortLabel(effortMin, effortMax),
      profiles: Array.from(new Set(profiles)),
      capexMin,
      capexMax,
      opexMin,
      opexMax,
    },
    metrics: {
      complexity: clamp(complexity),
      performance: clamp(performance),
      timeToMarket: clamp(timeToMarket),
      maintenance: clamp(maintenance),
    },
  };
}

export function generateAdrMarkdown(
  selectedIds: string[],
  analysis: ArchitectureAnalysis,
  mode: ViewMode,
): string {
  const dateStr = new Date().toISOString().split('T')[0];
  const selectedLabels = selectedIds
    .map((id) => NODE_MAP[id])
    .filter(Boolean)
    .map((n) => `- **${mode === 'client' ? n.clientLabel : n.architectLabel}** (${n.level})`);

  const conflictsMd =
    analysis.conflicts.length > 0
      ? analysis.conflicts
          .map(
            (c) =>
              `### [${c.severity === 'critical' ? 'CRÍTICO' : 'ADVERTENCIA'}] ${c.title}\n- **Riesgo:** ${c.description}\n- **Mitigación sugerida:** ${c.mitigation}`,
          )
          .join('\n\n')
      : '_No se detectaron conflictos arquitectónicos o de sobreingeniería con la configuración actual._';

  return `# ADR-001: Definición de Arquitectura y Estimación FinOps

- **Fecha:** ${dateStr}
- **Estado:** Propuesto
- **Modo de Vista:** ${mode === 'client' ? 'Modo Cliente (Negocio)' : 'Modo Arquitecto (Técnico)'}

## 1. Contexto y Decisiones Activas
${selectedLabels.length > 0 ? selectedLabels.join('\n') : '_Ninguna decisión seleccionada._'}

## 2. Arquitectura y Stack Recomendado
- **Patrón Arquitectónico:** ${analysis.recommendation.pattern}
  - *Justificación:* ${analysis.recommendation.patternRationale}
- **Stack Principal:** ${analysis.recommendation.primaryStack}
- **Alternativa Viable:** ${analysis.recommendation.alternativeStack}
  - *Motivo técnico:* ${analysis.recommendation.justification}
- **Estrategia de Datos:** ${analysis.recommendation.dataStrategy}
- **Estrategia de Caché:** ${analysis.recommendation.cacheStrategy}
- **Mitigación de Rendimiento:** ${analysis.recommendation.performanceMitigation}

## 3. Matriz de Trade-offs
### ✅ Qué ganamos
${analysis.gains.map((g) => `- ${g}`).join('\n') || '- N/A'}

### ⚠️ Qué perdemos / Asumimos
${analysis.losses.map((l) => `- ${l}`).join('\n') || '- N/A'}

## 4. Detector de Conflictos y Sobreingeniería
${conflictsMd}

## 5. Estimación de Esfuerzo y FinOps
- **Esfuerzo estimado:** ${analysis.finops.effortLabel}
- **Perfiles recomendados:** ${analysis.finops.profiles.join(', ')}
- **Inversión inicial (CAPEX):** ${analysis.finops.capexMin.toLocaleString('es-ES')} € – ${analysis.finops.capexMax.toLocaleString('es-ES')} €
- **Coste mensual cloud (OPEX):** ${analysis.finops.opexMin.toLocaleString('es-ES')} €/mes – ${analysis.finops.opexMax.toLocaleString('es-ES')} €/mes
- **Indicadores (0–100):**
  - Complejidad Operativa: ${analysis.metrics.complexity}/100
  - Rendimiento: ${analysis.metrics.performance}/100
  - Time-to-Market: ${analysis.metrics.timeToMarket}/100
  - Coste de Mantenimiento: ${analysis.metrics.maintenance}/100

---
**Generado con ArchCompass**  
**Autor:** Enmanuel Jesús Ramos Rozalén  
**GitHub:** https://github.com/Enjerr  
**LinkedIn:** https://www.linkedin.com/in/enmanuel-jesus-ramos-rozalen-5948a5ba
`;
}
