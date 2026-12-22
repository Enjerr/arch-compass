import { DECISION_NODES, NODE_MAP, type DecisionNode, type ViewMode } from '../data/decisionTree.ts';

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

export type BlueprintLayerId =
  | 'domain'
  | 'application'
  | 'infrastructure'
  | 'platform'
  | 'testing';

export interface BlueprintArtifact {
  id: string;
  name: string;
  kind:
    | 'Entity'
    | 'ValueObject'
    | 'Event'
    | 'Interface'
    | 'Service'
    | 'Controller'
    | 'Adapter'
    | 'Mapper'
    | 'Contract'
    | 'Migration'
    | 'Config'
    | 'Test';
  layer: BlueprintLayerId;
  packagePath: string;
  clientRole: string;
  architectRole: string;
  methods: string[];
  codeSnippet: string;
}

export interface BlueprintLayer {
  id: BlueprintLayerId;
  title: string;
  clientSummary: string;
  architectSummary: string;
  artifacts: BlueprintArtifact[];
}

export interface SoftwareBlueprint {
  stackLabel: string;
  isJavaSpring: boolean;
  basePackage: string;
  modules: string[];
  layers: BlueprintLayer[];
}

export interface ArchitectureAnalysis {
  activeNodes: DecisionNode[];
  gains: string[];
  losses: string[];
  conflicts: ArchitectureConflict[];
  recommendation: StackRecommendation;
  finops: FinOpsEstimate;
  metrics: ImpactMetrics;
  blueprint: SoftwareBlueprint;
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
      involvedNodeIds: ['budget-tight', has('perf-lat-sub50') ? 'perf-lat-sub50' : 'budget-scale'],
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

  if (has('team-small') && has('proc-kafka')) {
    conflicts.push({
      id: 'conflict-small-team-kafka',
      severity: 'critical',
      title: 'Sobreingeniería: Apache Kafka con Equipo de 1-2 Devs',
      description:
        'Operar brokers Kafka, particiones, Schema Registry y consumer lag supera la capacidad operativa de un equipo Lean.',
      mitigation:
        'Usa colas gestionadas ligeras (SQS / BullMQ / Redis Streams) o un servicio Kafka Serverless (Upstash/Confluent Cloud) si el replay de eventos es obligatorio.',
      involvedNodeIds: ['team-small', 'proc-kafka'],
    });
  }

  if (has('budget-tight') && has('proc-kafka')) {
    conflicts.push({
      id: 'conflict-budget-kafka',
      severity: 'warning',
      title: 'Impacto FinOps: Clúster Kafka con Presupuesto Ajustado',
      description:
        'Un clúster Kafka estable requiere múltiples nodos con buen IOPS y RAM, elevando el OPEX base por encima de un presupuesto Lean.',
      mitigation:
        'Sustituye Kafka por colas Serverless (AWS SQS) o Redis Streams hasta validar volumen real de eventos.',
      involvedNodeIds: ['budget-tight', 'proc-kafka'],
    });
  }

  if (has('team-small') && has('infra-cloud-k8s')) {
    conflicts.push({
      id: 'conflict-small-team-k8s',
      severity: 'warning',
      title: 'Carga Operativa Alta: Kubernetes para Equipo Pequeño',
      description:
        'Mantener clústeres EKS/GKE/AKS, Ingress, Helm y políticas de red consume tiempo valioso de desarrollo.',
      mitigation:
        'Empaqueta en Docker pero despliega sobre PaaS de contenedores sin gestión de nodos (AWS App Runner, Cloud Run o Railway).',
      involvedNodeIds: ['team-small', 'infra-cloud-k8s'],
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
  } else if (has('prod-api') && (has('time-ent') || has('proc-kafka') || has('team-large'))) {
    primaryStack = 'Java 21 (o Java 8+) + Spring Boot 3 (REST API + Spring Data + Kafka/Redis)';
    alternativeStack = 'NestJS (TypeScript) o Go (Fiber/Gin) para menor huella de memoria';
    justification =
      'Ecosistema Enterprise maduro, tipado fuerte, transacciones ACID robustas con JPA/Hibernate y soporte de primer nivel para Redis, Kafka y contenedores.';
  } else if (has('prod-api') && !has('prod-webapp')) {
    primaryStack = 'Java 21 / Spring Boot 3 o NestJS / Fastify (TypeScript)';
    alternativeStack = 'Go (Fiber/Gin) o .NET 9 para servicios de alto throughput';
    justification =
      'Contratos OpenAPI estrictos, alto rendimiento y excelente soporte de observabilidad OpenTelemetry.';
  }

  let pattern = 'Monolito Modular (Modular Monolith)';
  let patternRationale =
    'Mantiene límites de dominio estrictos en un único despliegue, evitando latencia de red y complejidad operacional prematura.';

  if (has('proc-kafka') || has('prod-iot') || (has('proc-async') && has('func-realtime'))) {
    pattern = 'Arquitectura Event-Driven (EDA) + Hexagonal';
    patternRationale =
      'Desacopla productores de consumidores mediante eventos de dominio en Kafka/Colas y protege el negocio con Puertos y Adaptadores.';
  } else if (has('prod-api') && (has('team-large') || has('perf-high-concurrency')) && !has('team-small')) {
    pattern = 'Microservicios Orientados a Dominio (DDD) + API Gateway';
    patternRationale =
      'Con múltiples squads o alta concurrencia heterogénea, el despliegue independiente evita cuellos de botella entre equipos.';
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
  if (has('data-relational')) dataParts.push('PostgreSQL / AWS Aurora / Oracle (ACID)');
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

  const blueprint = buildSoftwareBlueprint(activeSet, primaryStack);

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
    blueprint,
  };
}

function buildSoftwareBlueprint(
  activeSet: Set<string>,
  primaryStack: string,
): SoftwareBlueprint {
  const has = (id: string) => activeSet.has(id);
  const isJavaSpring =
    primaryStack.includes('Java') ||
    has('proc-kafka') ||
    (has('prod-api') && (has('time-ent') || has('team-large')));

  const hasRedis = has('cache-redis') || has('cache-cdn');
  const hasKafka = has('proc-kafka');
  const hasAsync = has('proc-async') || hasKafka;
  const hasPayments = has('func-payments');
  const hasAuth = has('auth-jwt') || has('auth-oauth') || has('auth-sso');
  const hasAi = has('prod-ai') || has('func-rag');
  const hasContainers = has('infra-cloud-k8s') || has('time-ent') || has('prod-api');

  const modules = isJavaSpring
    ? [
        'platform-shared/ (Shared Kernel, Money, IDs, @NullMarked)',
        'orders-core/ (Bounded Context Hexagonal + DDD)',
        'platform-bootstrap/ (Spring Boot App, Security, Actuator)',
        'api-contract/ (OpenAPI 3.1 Contract-First)',
        'infra/ (Liquibase DDL, Docker, K8s HPA)',
      ]
    : [
        'packages/shared-kernel/ (Tipos, errores, validadores)',
        'apps/api/ (Modular Monolith: domain, application, infra)',
        'apps/web/ (Frontend SPA/SSR React / Next.js)',
        'contracts/ (OpenAPI 3.1 / Zod schemas)',
        'deploy/ (Migraciones SQL, Docker, CI/CD)',
      ];

  // =========================================================================
  // 1. DOMAIN LAYER — Pure Business Core (zero framework dependencies)
  // =========================================================================
  const domainArtifacts: BlueprintArtifact[] = [
    {
      id: 'dom-aggregate',
      name: isJavaSpring ? 'OrderAggregate.java' : 'order.aggregate.ts',
      kind: 'Entity',
      layer: 'domain',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.domain.model'
        : 'apps/api/src/modules/orders/domain/model',
      clientRole: 'Corazón del negocio: protege las reglas del pedido y sus cambios de estado.',
      architectRole:
        'Aggregate Root puro sin anotaciones Spring/JPA. Aplica invariantes de estado y emite eventos de dominio.',
      methods: isJavaSpring
        ? [
            'public static OrderAggregate create(CustomerId customerId, Money total)',
            'public OrderCreatedDomainEvent markAsPaid(PaymentReference ref)',
            'public void cancel(String reason)',
          ]
        : [
            'static create(customerId: CustomerId, total: Money): OrderAggregate',
            'markAsPaid(ref: PaymentReference): OrderCreatedDomainEvent',
            'cancel(reason: string): void',
          ],
      codeSnippet: isJavaSpring
        ? `@NullMarked\npackage com.archcompass.orders.domain.model;\n\npublic final class OrderAggregate {\n  private final OrderId id;\n  private final CustomerId customerId;\n  private final Money total;\n  private OrderStatus status;\n\n  public static OrderAggregate create(CustomerId customerId, Money total) {\n    return new OrderAggregate(OrderId.newId(), customerId, total, OrderStatus.PENDING);\n  }\n\n  public OrderCreatedDomainEvent markAsPaid(String txRef) {\n    if (this.status != OrderStatus.PENDING) {\n      throw new OrderStateException("Order must be PENDING to confirm payment");\n    }\n    this.status = OrderStatus.PAID;\n    return new OrderCreatedDomainEvent(id.value(), customerId.value(), total.amount(), txRef);\n  }\n}`
        : `export class OrderAggregate {\n  private constructor(\n    public readonly id: OrderId,\n    private readonly total: Money,\n    private status: 'PENDING' | 'PAID' | 'CANCELLED',\n  ) {}\n\n  static create(total: Money): OrderAggregate {\n    return new OrderAggregate(OrderId.newId(), total, 'PENDING');\n  }\n\n  markAsPaid(txRef: string): OrderCreatedEvent {\n    if (this.status !== 'PENDING') throw new OrderStateError('Order must be PENDING');\n    this.status = 'PAID';\n    return { type: 'order.paid', orderId: this.id.value, txRef };\n  }\n}`,
    },
    {
      id: 'dom-vo',
      name: isJavaSpring ? 'Money.java / OrderId.java' : 'money.vo.ts',
      kind: 'ValueObject',
      layer: 'domain',
      packagePath: isJavaSpring
        ? 'platform-shared/com.archcompass.shared.domain'
        : 'packages/shared-kernel/src/domain',
      clientRole: 'Evita errores de importes, monedas o identificadores mezclados.',
      architectRole:
        'Value Objects inmutables (Java record) con validación en constructor compacto; elimina Primitive Obsession.',
      methods: isJavaSpring
        ? [
            'public record OrderId(UUID value)',
            'public record Money(BigDecimal amount, Currency currency)',
            'public Money add(Money other)',
          ]
        : ['readonly amount: number; readonly currency: "EUR" | "USD"', 'add(other: Money): Money'],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.shared.domain;\n\npublic record Money(BigDecimal amount, Currency currency) {\n  public Money {\n    Objects.requireNonNull(amount, "amount is required");\n    Objects.requireNonNull(currency, "currency is required");\n    if (amount.signum() < 0) throw new IllegalArgumentException("amount must be >= 0");\n  }\n\n  public Money add(Money other) {\n    if (!this.currency.equals(other.currency)) throw new IllegalArgumentException("currency mismatch");\n    return new Money(this.amount.add(other.amount), this.currency);\n  }\n}`
        : `export class Money {\n  constructor(public readonly cents: number, public readonly currency: 'EUR' | 'USD') {\n    if (!Number.isInteger(cents) || cents < 0) throw new Error('Invalid amount');\n  }\n  add(other: Money): Money {\n    if (this.currency !== other.currency) throw new Error('Currency mismatch');\n    return new Money(this.cents + other.cents, this.currency);\n  }\n}`,
    },
    {
      id: 'dom-repo-port',
      name: isJavaSpring ? 'OrderRepositoryPort.java' : 'order-repository.port.ts',
      kind: 'Interface',
      layer: 'domain',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.domain.port.out'
        : 'apps/api/src/modules/orders/domain/ports',
      clientRole: 'Contrato que desacopla el negocio de la base de datos elegida.',
      architectRole:
        'Outbound Port puro para invertir la dependencia hacia PostgreSQL / Aurora / Oracle sin filtrar JPA al dominio.',
      methods: isJavaSpring
        ? [
            'OrderAggregate save(OrderAggregate order)',
            'Optional<OrderAggregate> findById(OrderId id)',
            'PageResult<OrderAggregate> findByCustomer(CustomerId id, int page, int size)',
          ]
        : [
            'save(order: OrderAggregate): Promise<OrderAggregate>',
            'findById(id: OrderId): Promise<OrderAggregate | null>',
          ],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.orders.domain.port.out;\n\npublic interface OrderRepositoryPort {\n  OrderAggregate save(OrderAggregate order);\n  Optional<OrderAggregate> findById(OrderId id);\n  PageResult<OrderAggregate> findByCustomer(CustomerId customerId, int page, int size);\n}`
        : `export interface OrderRepositoryPort {\n  save(order: OrderAggregate): Promise<OrderAggregate>;\n  findById(id: OrderId): Promise<OrderAggregate | null>;\n}`,
    },
  ];

  if (hasAsync) {
    domainArtifacts.push({
      id: 'dom-event',
      name: isJavaSpring ? 'OrderCreatedDomainEvent.java' : 'order-created.event.ts',
      kind: 'Event',
      layer: 'domain',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.domain.event'
        : 'apps/api/src/modules/orders/domain/events',
      clientRole: 'Hecho inmutable de negocio que otros sistemas pueden escuchar en tiempo real.',
      architectRole:
        'Evento de dominio versionado (record inmutable) con eventId, aggregateId y timestamp UTC para idempotencia.',
      methods: isJavaSpring
        ? ['public record OrderCreatedDomainEvent(UUID eventId, UUID orderId, UUID customerId, BigDecimal amount, Instant occurredAt)']
        : ['interface OrderCreatedEvent { eventId: string; orderId: string; occurredAt: string }'],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.orders.domain.event;\n\npublic record OrderCreatedDomainEvent(\n    UUID eventId,\n    UUID orderId,\n    UUID customerId,\n    BigDecimal amount,\n    String paymentRef,\n    Instant occurredAt\n) {}`
        : `export interface OrderCreatedEvent {\n  readonly eventId: string;\n  readonly orderId: string;\n  readonly customerId: string;\n  readonly occurredAt: string;\n}`,
    });
    domainArtifacts.push({
      id: 'dom-event-port',
      name: isJavaSpring ? 'OrderEventPublisherPort.java' : 'order-event-publisher.port.ts',
      kind: 'Interface',
      layer: 'domain',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.domain.port.out'
        : 'apps/api/src/modules/orders/domain/ports',
      clientRole: 'Contrato para publicar eventos sin acoplarse a Kafka o SQS.',
      architectRole: hasKafka
        ? 'Puerto de salida hacia Apache Kafka / Transactional Outbox Pattern.'
        : 'Puerto de publicación asíncrona hacia broker de colas.',
      methods: isJavaSpring
        ? ['void publish(OrderCreatedDomainEvent event)']
        : ['publish(event: OrderCreatedEvent): Promise<void>'],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.orders.domain.port.out;\n\npublic interface OrderEventPublisherPort {\n  void publish(OrderCreatedDomainEvent event);\n}`
        : `export interface OrderEventPublisherPort {\n  publish(event: OrderCreatedEvent): Promise<void>;\n}`,
    });
  }

  // =========================================================================
  // 2. APPLICATION LAYER — CQRS Commands/Queries & Short Transactions
  // =========================================================================
  const appArtifacts: BlueprintArtifact[] = [
    {
      id: 'app-command',
      name: isJavaSpring ? 'CreateOrderCommand.java' : 'create-order.command.ts',
      kind: 'ValueObject',
      layer: 'application',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.application.command'
        : 'apps/api/src/modules/orders/application/commands',
      clientRole: 'Datos validados que llegan desde la web o API para crear un pedido.',
      architectRole:
        'Command DTO inmutable (sin depender de DTOs HTTP/OpenAPI) para el caso de uso CreateOrderUseCase.',
      methods: isJavaSpring
        ? ['public record CreateOrderCommand(UUID customerId, BigDecimal amount, String currency, String idempotencyKey)']
        : ['interface CreateOrderCommand { customerId: string; amountCents: number; idempotencyKey: string }'],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.orders.application.command;\n\npublic record CreateOrderCommand(\n    UUID customerId,\n    BigDecimal amount,\n    String currency,\n    String idempotencyKey\n) {}`
        : `export interface CreateOrderCommand {\n  readonly customerId: string;\n  readonly amountCents: number;\n  readonly currency: 'EUR' | 'USD';\n  readonly idempotencyKey: string;\n}`,
    },
    {
      id: 'app-usecase-in',
      name: isJavaSpring ? 'CreateOrderUseCase.java / GetOrderQuery.java' : 'order-use-cases.port.ts',
      kind: 'Interface',
      layer: 'application',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.application.port.in'
        : 'apps/api/src/modules/orders/application/ports',
      clientRole: 'Contratos claros que separan operaciones de escritura y lectura.',
      architectRole:
        'Inbound Ports siguiendo CQRS ligero: evita inflar servicios monolíticos y facilita testing aislado.',
      methods: isJavaSpring
        ? [
            'OrderResult execute(CreateOrderCommand command)',
            'Optional<OrderResult> findById(UUID orderId)',
          ]
        : [
            'execute(command: CreateOrderCommand): Promise<OrderResult>',
            'findById(orderId: string): Promise<OrderResult | null>',
          ],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.orders.application.port.in;\n\npublic interface CreateOrderUseCase {\n  OrderResult execute(CreateOrderCommand command);\n}\n\npublic interface GetOrderQuery {\n  Optional<OrderResult> findById(UUID orderId);\n}`
        : `export interface CreateOrderUseCase {\n  execute(cmd: CreateOrderCommand): Promise<OrderResult>;\n}\nexport interface GetOrderQuery {\n  findById(orderId: string): Promise<OrderResult | null>;\n}`,
    },
    {
      id: 'app-command-service',
      name: isJavaSpring ? 'OrderCommandService.java' : 'order-command.service.ts',
      kind: 'Service',
      layer: 'application',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.application.service'
        : 'apps/api/src/modules/orders/application/services',
      clientRole: 'Coordina la creación del pedido y protege la consistencia de los datos.',
      architectRole: isJavaSpring
        ? 'Transacciones @Transactional cortas (sin llamadas HTTP/SOAP/PDF dentro para no agotar HikariCP).'
        : 'Orquesta dominio y puertos manteniendo transacciones cortas e idempotentes.',
      methods: isJavaSpring
        ? ['@Transactional public OrderResult execute(CreateOrderCommand command)']
        : ['async execute(command: CreateOrderCommand): Promise<OrderResult>'],
      codeSnippet: isJavaSpring
        ? `@Service\n@RequiredArgsConstructor\npublic class OrderCommandService implements CreateOrderUseCase {\n  private final OrderRepositoryPort orders;\n  ${hasAsync ? 'private final OrderEventPublisherPort events;\n  ' : ''}${hasRedis ? 'private final OrderCachePort cache;\n\n  ' : '\n  '}@Transactional\n  public OrderResult execute(CreateOrderCommand cmd) {\n    // Regla code-quality: NO llamar APIs externas HTTP dentro de @Transactional\n    var money = new Money(cmd.amount(), Currency.getInstance(cmd.currency()));\n    var saved = orders.save(OrderAggregate.create(new CustomerId(cmd.customerId()), money));\n    ${hasAsync ? 'events.publish(new OrderCreatedDomainEvent(UUID.randomUUID(), saved.getId().value(), cmd.customerId(), cmd.amount(), null, Instant.now()));\n    ' : ''}${hasRedis ? 'cache.evict(saved.getId());\n    ' : ''}return OrderResult.from(saved);\n  }\n}`
        : `export class OrderCommandService implements CreateOrderUseCase {\n  constructor(private readonly orders: OrderRepositoryPort) {}\n  async execute(cmd: CreateOrderCommand): Promise<OrderResult> {\n    const order = OrderAggregate.create(new Money(cmd.amountCents, cmd.currency));\n    const saved = await this.orders.save(order);\n    return OrderResult.from(saved);\n  }\n}`,
    },
    {
      id: 'app-query-service',
      name: isJavaSpring ? 'OrderQueryService.java' : 'order-query.service.ts',
      kind: 'Service',
      layer: 'application',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.application.service'
        : 'apps/api/src/modules/orders/application/services',
      clientRole: 'Optimiza las consultas de lectura aprovechando caché cuando está activa.',
      architectRole: isJavaSpring
        ? '@Transactional(readOnly = true) para lecturas limpias sin dirty-checking de Hibernate + Cache-Aside Redis.'
        : 'Ruta rápida de lectura con caché L1/L2 opcional.',
      methods: isJavaSpring
        ? ['@Transactional(readOnly = true) public Optional<OrderResult> findById(UUID orderId)']
        : ['async findById(orderId: string): Promise<OrderResult | null>'],
      codeSnippet: isJavaSpring
        ? `@Service\n@RequiredArgsConstructor\npublic class OrderQueryService implements GetOrderQuery {\n  private final OrderRepositoryPort orders;\n  ${hasRedis ? 'private final OrderCachePort cache;\n\n  ' : '\n  '}@Transactional(readOnly = true)\n  public Optional<OrderResult> findById(UUID orderId) {\n    var id = new OrderId(orderId);\n    ${hasRedis ? 'return cache.findById(id).or(() -> {\n      var loaded = orders.findById(id).map(OrderResult::from);\n      loaded.ifPresent(cache::put);\n      return loaded;\n    });' : 'return orders.findById(id).map(OrderResult::from);'}\n  }\n}`
        : `export class OrderQueryService implements GetOrderQuery {\n  async findById(orderId: string) {\n    return this.orders.findById(OrderId.from(orderId));\n  }\n}`,
    },
  ];

  // =========================================================================
  // 3. INFRASTRUCTURE LAYER — Inbound & Outbound Adapters
  // =========================================================================
  const infraArtifacts: BlueprintArtifact[] = [
    {
      id: 'inf-rest-controller',
      name: isJavaSpring ? 'OrderRestController.java' : 'order.controller.ts',
      kind: 'Controller',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.in.rest'
        : 'apps/api/src/modules/orders/infrastructure/http',
      clientRole: 'Puerta de entrada HTTP/REST que valida peticiones y devuelve respuestas estándar.',
      architectRole: isJavaSpring
        ? '@RestController que implementa la interfaz generada OrdersApi (OpenAPI contract-first).'
        : 'Handler HTTP validado con contrato Zod / OpenAPI.',
      methods: isJavaSpring
        ? [
            'public ResponseEntity<OrderResponse> createOrder(CreateOrderRequest req)',
            'public ResponseEntity<OrderResponse> getOrderById(UUID id)',
          ]
        : ['POST /api/v1/orders', 'GET /api/v1/orders/:id'],
      codeSnippet: isJavaSpring
        ? `@RestController\n@RequiredArgsConstructor\npublic class OrderRestController implements OrdersApi {\n  private final CreateOrderUseCase createOrder;\n  private final GetOrderQuery getOrder;\n\n  @Override\n  public ResponseEntity<OrderResponse> createOrder(CreateOrderRequest req) {\n    var result = createOrder.execute(OrderRestMapper.toCommand(req));\n    return ResponseEntity.status(201).body(OrderRestMapper.toResponse(result));\n  }\n}`
        : `export function registerOrderRoutes(app: FastifyInstance, useCases: OrderUseCases) {\n  app.post('/api/v1/orders', async (req, reply) => {\n    const result = await useCases.create.execute(CreateOrderSchema.parse(req.body));\n    return reply.code(201).send(result);\n  });\n}`,
    },
    {
      id: 'inf-exception-handler',
      name: isJavaSpring ? 'GlobalExceptionHandler.java' : 'error-handler.middleware.ts',
      kind: 'Controller',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.in.rest'
        : 'apps/api/src/shared/http',
      clientRole: 'Convierte errores internos en mensajes claros y seguros sin exponer trazas.',
      architectRole: isJavaSpring
        ? '@RestControllerAdvice devolviendo RFC 7807 ProblemDetail sin filtrar stack traces ni SQL.'
        : 'Middleware global devolviendo RFC 7807 Problem Details.',
      methods: isJavaSpring
        ? [
            '@ExceptionHandler(OrderStateException.class) ProblemDetail handleDomain(OrderStateException ex)',
            '@ExceptionHandler(MethodArgumentNotValidException.class) ProblemDetail handleValidation(...)',
          ]
        : ['formatProblemDetail(error: unknown): ProblemDetail'],
      codeSnippet: isJavaSpring
        ? `@RestControllerAdvice\npublic class GlobalExceptionHandler {\n  @ExceptionHandler(OrderStateException.class)\n  ProblemDetail handleOrderState(OrderStateException ex) {\n    var pd = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());\n    pd.setTitle("Invalid order transition");\n    return pd;\n  }\n}`
        : `export function errorHandler(err: Error, req: FastifyRequest, reply: FastifyReply) {\n  reply.status(409).send({ title: 'Domain conflict', detail: err.message });\n}`,
    },
    {
      id: 'inf-sql-adapter',
      name: isJavaSpring ? 'OrderPersistenceAdapter.java + OrderJpaEntity.java' : 'postgres-order.adapter.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.out.persistence'
        : 'apps/api/src/modules/orders/infrastructure/persistence',
      clientRole: 'Guarda y recupera pedidos en PostgreSQL / AWS Aurora / Oracle.',
      architectRole: isJavaSpring
        ? 'Separación estricta entre OrderJpaEntity (SEQUENCE, ddl-auto: validate) y OrderAggregate.'
        : 'Repositorio concreto PostgreSQL / Prisma / Drizzle con mapeo a dominio.',
      methods: isJavaSpring
        ? [
            'public OrderAggregate save(OrderAggregate order)',
            'public Optional<OrderAggregate> findById(OrderId id)',
            'public PageResult<OrderAggregate> findByCustomer(CustomerId id, int page, int size)',
          ]
        : ['save(order)', 'findById(id)', 'findByCustomer(id, page, size)'],
      codeSnippet: isJavaSpring
        ? `@Repository\n@RequiredArgsConstructor\npublic class OrderPersistenceAdapter implements OrderRepositoryPort {\n  private final SpringDataOrderJpaRepository jpa;\n  private final OrderPersistenceMapper mapper;\n\n  @Override\n  public OrderAggregate save(OrderAggregate order) {\n    return mapper.toDomain(jpa.save(mapper.toEntity(order)));\n  }\n}`
        : `export class PostgresOrderAdapter implements OrderRepositoryPort {\n  async save(order: OrderAggregate) {\n    const row = await db.orders.upsert(OrderMapper.toRow(order));\n    return OrderMapper.toDomain(row);\n  }\n}`,
    },
    {
      id: 'inf-mapper',
      name: isJavaSpring ? 'OrderPersistenceMapper.java' : 'order.mapper.ts',
      kind: 'Mapper',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.out.persistence'
        : 'apps/api/src/modules/orders/infrastructure/persistence',
      clientRole: 'Traduce entre el formato de base de datos y el modelo de negocio.',
      architectRole: isJavaSpring
        ? 'Mapper MapStruct en tiempo de compilación (cero reflexión en runtime).'
        : 'Mapper tipado puro entre fila SQL y Aggregate Root.',
      methods: isJavaSpring
        ? ['OrderJpaEntity toEntity(OrderAggregate domain)', 'OrderAggregate toDomain(OrderJpaEntity entity)']
        : ['toRow(domain: OrderAggregate)', 'toDomain(row: OrderRow)'],
      codeSnippet: isJavaSpring
        ? `@Mapper(componentModel = "spring")\npublic interface OrderPersistenceMapper {\n  OrderJpaEntity toEntity(OrderAggregate domain);\n  OrderAggregate toDomain(OrderJpaEntity entity);\n}`
        : `export const OrderMapper = {\n  toRow: (order: OrderAggregate) => ({ id: order.id.value }),\n  toDomain: (row: OrderRow) => OrderAggregate.rehydrate(row),\n};`,
    },
  ];

  if (hasRedis) {
    infraArtifacts.push({
      id: 'inf-redis-adapter',
      name: isJavaSpring ? 'RedisOrderCacheAdapter.java' : 'redis-cache.adapter.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.out.cache'
        : 'apps/api/src/modules/orders/infrastructure/cache',
      clientRole: 'Caché rápida en memoria RAM (Redis) para reducir carga de BD.',
      architectRole: isJavaSpring
        ? 'Implementa OrderCachePort usando RedisTemplate + TTL + Jackson 3 (sin ObjectMapper legacy).'
        : 'Cliente Redis Cache-Aside con TTL configurable e invalidación explícita.',
      methods: isJavaSpring
        ? ['Optional<OrderResult> findById(OrderId id)', 'void put(OrderResult order)', 'void evict(OrderId id)']
        : ['findById(id)', 'put(order, ttlSec)', 'evict(id)'],
      codeSnippet: isJavaSpring
        ? `@Component\n@RequiredArgsConstructor\npublic class RedisOrderCacheAdapter implements OrderCachePort {\n  private final StringRedisTemplate redis;\n  private final JsonMapper json;\n\n  public void put(OrderResult order) {\n    redis.opsForValue().set("order:" + order.id(), json.writeValueAsString(order), Duration.ofMinutes(5));\n  }\n}`
        : `export class RedisOrderCacheAdapter {\n  async put(order: OrderResult, ttlSec = 300) {\n    await redis.set(\`order:\${order.id}\`, JSON.stringify(order), 'EX', ttlSec);\n  }\n}`,
    });
  }

  if (hasKafka) {
    infraArtifacts.push({
      id: 'inf-kafka-outbox',
      name: isJavaSpring ? 'KafkaOutboxEventPublisher.java' : 'kafka-outbox.publisher.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.out.messaging'
        : 'apps/api/src/modules/orders/infrastructure/messaging',
      clientRole: 'Garantiza que ningún evento se pierda entre la base de datos y Kafka.',
      architectRole:
        'Transactional Outbox Pattern + Relay hacia Apache Kafka con partition key = orderId.',
      methods: isJavaSpring
        ? [
            'public void publish(OrderCreatedDomainEvent event)',
            '@Scheduled public void relayPendingEvents()',
          ]
        : ['publish(event)', 'relayPendingEvents()'],
      codeSnippet: isJavaSpring
        ? `@Component\n@RequiredArgsConstructor\npublic class KafkaOutboxEventPublisher implements OrderEventPublisherPort {\n  private final OutboxJpaRepository outbox;\n  private final KafkaTemplate<String, String> kafka;\n\n  @Override\n  public void publish(OrderCreatedDomainEvent event) {\n    outbox.save(OutboxEntity.pending("orders.events", event.orderId().toString(), event));\n  }\n}`
        : `export class KafkaOutboxPublisher implements OrderEventPublisherPort {\n  async publish(event: OrderCreatedEvent) {\n    await db.outbox.insert({ topic: 'orders.events', key: event.orderId, payload: event });\n  }\n}`,
    });
    infraArtifacts.push({
      id: 'inf-kafka-consumer',
      name: isJavaSpring ? 'KafkaOrderConsumer.java' : 'kafka-order.consumer.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.in.messaging'
        : 'apps/api/src/modules/orders/infrastructure/messaging',
      clientRole: 'Procesa eventos de otros servicios con reintentos seguros.',
      architectRole:
        '@KafkaListener idempotente con Consumer Group, backoff exponencial y Dead-Letter Topic (DLT).',
      methods: isJavaSpring
        ? ['@KafkaListener(topics = "payments.events", groupId = "orders-svc") public void onPayment(ConsumerRecord<String, String> record)']
        : ['onPaymentMessage(message: KafkaMessage)'],
      codeSnippet: isJavaSpring
        ? `@Component\npublic class KafkaOrderConsumer {\n  @RetryableTopic(attempts = "3", dltTopicSuffix = ".dlt")\n  @KafkaListener(topics = "payments.events", groupId = "orders-svc")\n  public void onPayment(ConsumerRecord<String, String> record) {\n    // Verificar idempotencia por eventId antes de mutar estado\n  }\n}`
        : `await consumer.run({ eachMessage: async ({ message }) => { /* check eventId idempotency */ } });`,
    });
  }

  if (hasPayments) {
    infraArtifacts.push({
      id: 'inf-payment-adapter',
      name: isJavaSpring ? 'StripePaymentGatewayAdapter.java' : 'stripe-payment.adapter.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.out.payment'
        : 'apps/api/src/modules/orders/infrastructure/payments',
      clientRole: 'Conector aislado hacia la pasarela de pagos con protección ante caídas.',
      architectRole: isJavaSpring
        ? 'Spring RestClient moderno (no WebClient bloqueante) + Circuit Breaker Resilience4j + timeout.'
        : 'Cliente HTTP con idempotency-key, timeout y reintentos con backoff.',
      methods: isJavaSpring
        ? ['PaymentReceipt charge(OrderId id, Money amount, String idempotencyKey)']
        : ['charge(orderId, amount, idempotencyKey)'],
      codeSnippet: isJavaSpring
        ? `@Component\npublic class StripePaymentGatewayAdapter implements PaymentGatewayPort {\n  private final RestClient restClient;\n\n  @CircuitBreaker(name = "payments")\n  public PaymentReceipt charge(OrderId id, Money amount, String key) {\n    return restClient.post().uri("/v1/charges").header("Idempotency-Key", key).retrieve().body(PaymentReceipt.class);\n  }\n}`
        : `export class StripePaymentAdapter {\n  async charge(orderId: string, amountCents: number, key: string) {\n    return fetch('https://api.stripe.com/v1/charges', { method: 'POST', headers: { 'Idempotency-Key': key } });\n  }\n}`,
    });
  }

  if (hasAi) {
    infraArtifacts.push({
      id: 'inf-ai-adapter',
      name: isJavaSpring ? 'LlmGatewayRagAdapter.java' : 'llm-rag.adapter.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring
        ? 'orders-core/com.archcompass.orders.infrastructure.out.ai'
        : 'apps/api/src/modules/ai/infrastructure',
      clientRole: 'Orquesta consultas a modelos de IA con contexto de documentos propios.',
      architectRole: 'Pipeline RAG (embedding → búsqueda híbrida vectorial → grounded prompt + guardrails).',
      methods: ['retrieveContext(query, topK)', 'streamAnswer(prompt, contextChunks)'],
      codeSnippet: `// 1. Embed query -> 2. Search Vector DB (topK=5) -> 3. Grounded LLM stream with token budget`,
    });
  }

  // =========================================================================
  // 4. PLATFORM LAYER — Contract-First, Liquibase, Security & Deploy
  // =========================================================================
  const platformArtifacts: BlueprintArtifact[] = [
    {
      id: 'plat-openapi',
      name: 'openapi.yaml',
      kind: 'Contract',
      layer: 'platform',
      packagePath: isJavaSpring ? 'api-contract/openapi/v1' : 'contracts/openapi/v1',
      clientRole: 'Acuerdo único entre frontend, backend y clientes externos antes de programar.',
      architectRole:
        'OpenAPI 3.1 contract-first validado con Spectral; genera interfaces OrdersApi y DTOs automáticamente.',
      methods: ['POST /api/v1/orders (201 / 400 / 409 ProblemDetail)', 'GET /api/v1/orders/{id} (200 / 404)'],
      codeSnippet: `openapi: 3.1.0\ninfo:\n  title: ArchCompass Orders API\n  version: 1.0.0\npaths:\n  /api/v1/orders:\n    post:\n      operationId: createOrder\n      responses:\n        '201': { description: Created }\n        '409': { description: Domain conflict (ProblemDetail) }`,
    },
    {
      id: 'plat-liquibase',
      name: isJavaSpring ? '001-create-orders.yaml' : '001_create_orders.sql',
      kind: 'Migration',
      layer: 'platform',
      packagePath: isJavaSpring ? 'infra/liquibase/changelog' : 'deploy/migrations',
      clientRole: 'Historial versionado de cambios en la base de datos sin sobrescribir datos.',
      architectRole:
        'Liquibase dueño del DDL (`spring.jpa.hibernate.ddl-auto: validate`), usando SEQUENCE en Oracle/PostgreSQL.',
      methods: ['createTable: orders', 'createSequence: seq_orders_id', ...(hasKafka ? ['createTable: outbox_events'] : [])],
      codeSnippet: isJavaSpring
        ? `databaseChangeLog:\n  - changeSet:\n      id: 001-create-orders\n      author: archcompass\n      changes:\n        - createTable:\n            tableName: orders\n            columns:\n              - column: { name: id, type: UUID, constraints: { primaryKey: true } }\n              - column: { name: status, type: VARCHAR(24), constraints: { nullable: false } }`
        : `CREATE TABLE orders (\n  id UUID PRIMARY KEY,\n  status VARCHAR(24) NOT NULL,\n  created_at TIMESTAMPTZ NOT NULL DEFAULT now()\n);`,
    },
  ];

  if (hasAuth) {
    platformArtifacts.push({
      id: 'plat-security',
      name: isJavaSpring ? 'SecurityFilterChainConfig.java' : 'auth-guard.config.ts',
      kind: 'Config',
      layer: 'platform',
      packagePath: isJavaSpring
        ? 'platform-bootstrap/com.archcompass.bootstrap.security'
        : 'apps/api/src/config',
      clientRole: 'Protege todos los endpoints por defecto para evitar accesos no autorizados.',
      architectRole:
        'Seguridad Fail-Closed: `anyRequest().authenticated()`, OAuth2 JWT Resource Server stateless y sin CORS abierto.',
      methods: ['SecurityFilterChain securityFilterChain(HttpSecurity http)'],
      codeSnippet: isJavaSpring
        ? `@Configuration\n@EnableMethodSecurity\npublic class SecurityFilterChainConfig {\n  @Bean\n  SecurityFilterChain filterChain(HttpSecurity http) throws Exception {\n    return http\n      .csrf(AbstractHttpConfigurer::disable)\n      .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n      .authorizeHttpRequests(auth -> auth\n        .requestMatchers("/actuator/health/**").permitAll()\n        .anyRequest().authenticated())\n      .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()))\n      .build();\n  }\n}`
        : `export const authGuard = async (req: FastifyRequest) => {\n  await req.jwtVerify(); // fail-closed by default\n};`,
    });
  }

  if (hasContainers) {
    platformArtifacts.push({
      id: 'plat-docker-k8s',
      name: 'Dockerfile & k8s-deployment.yaml',
      kind: 'Config',
      layer: 'platform',
      packagePath: 'infra/deploy/containers',
      clientRole: 'Empaquetado reproducible y escalado automático en la nube (AWS / GCP / Azure).',
      architectRole:
        'Imagen multi-stage Docker no-root + Deployment Kubernetes con HPA, readiness/liveness `/actuator/health` y OTel.',
      methods: [
        'Multi-stage OCI build (usuario no-root)',
        'Readiness & Liveness Probes (/actuator/health)',
        'HorizontalPodAutoscaler (CPU 70% / Memoria)',
      ],
      codeSnippet: isJavaSpring
        ? `FROM eclipse-temurin:21-jre-alpine\nRUN addgroup -S app && adduser -S app -G app\nUSER app\nWORKDIR /app\nCOPY platform-bootstrap/target/*.jar app.jar\nEXPOSE 8080\nENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]`
        : `FROM node:24-alpine\nUSER node\nWORKDIR /app\nCOPY dist ./dist\nEXPOSE 3000\nCMD ["node", "dist/main.js"]`,
    });
  }

  // =========================================================================
  // 5. TESTING PYRAMID — High-Signal Tests (skillsDevV1 / writing-good-tests)
  // =========================================================================
  const testingArtifacts: BlueprintArtifact[] = [
    {
      id: 'test-domain',
      name: isJavaSpring ? 'OrderAggregateTest.java' : 'order.aggregate.test.ts',
      kind: 'Test',
      layer: 'testing',
      packagePath: isJavaSpring
        ? 'orders-core/src/test/java/.../domain/model'
        : 'apps/api/src/modules/orders/domain/model',
      clientRole: 'Verifica las reglas críticas de negocio en milisegundos.',
      architectRole: isJavaSpring
        ? 'Unit test puro (JUnit + AssertJ, sin contexto Spring ni mocks) siguiendo el patrón Prove-It.'
        : 'Unit test puro sin I/O ni mocks, validando invariantes del agregado.',
      methods: ['markAsPaid_whenPending_transitionsToPaid()', 'markAsPaid_whenAlreadyPaid_throwsOrderStateException()'],
      codeSnippet: isJavaSpring
        ? `class OrderAggregateTest {\n  @Test\n  void markAsPaid_whenPending_transitionsToPaid() {\n    var order = OrderAggregate.create(CustomerId.newId(), new Money(new BigDecimal("49.90"), Currency.getInstance("EUR")));\n    var event = order.markAsPaid("TX-001");\n    assertThat(event.paymentRef()).isEqualTo("TX-001");\n  }\n}`
        : `it('rejects double payment confirmation', () => {\n  const order = OrderAggregate.create(new Money(4990, 'EUR'));\n  order.markAsPaid('TX-001');\n  expect(() => order.markAsPaid('TX-002')).toThrow();\n});`,
    },
    {
      id: 'test-webmvc',
      name: isJavaSpring ? 'OrderRestControllerWebMvcTest.java' : 'order.controller.test.ts',
      kind: 'Test',
      layer: 'testing',
      packagePath: isJavaSpring
        ? 'orders-core/src/test/java/.../infrastructure/in/rest'
        : 'apps/api/src/modules/orders/infrastructure/http',
      clientRole: 'Comprueba la API HTTP, validaciones y códigos de error.',
      architectRole: isJavaSpring
        ? 'Slice @WebMvcTest con MockMvcTester + @MockitoBean (API Spring Boot 4, no @MockBean).'
        : 'Test de integración HTTP contra rutas reales con doubles en los puertos.',
      methods: ['createOrder_validRequest_returns201()', 'createOrder_invalidState_returns409ProblemDetail()'],
      codeSnippet: isJavaSpring
        ? `@WebMvcTest(OrderRestController.class)\nclass OrderRestControllerWebMvcTest {\n  @Autowired MockMvcTester mvc;\n  @MockitoBean CreateOrderUseCase createOrder;\n\n  @Test\n  void createOrder_validPayload_returns201() {\n    // Arrange exact contract + assert status 201 and JSON payload\n  }\n}`
        : `it('POST /api/v1/orders returns 201', async () => {\n  const res = await app.inject({ method: 'POST', url: '/api/v1/orders', payload: validBody });\n  expect(res.statusCode).toBe(201);\n});`,
    },
    {
      id: 'test-jpa',
      name: isJavaSpring ? 'OrderPersistenceAdapterDataJpaTest.java' : 'postgres-order.adapter.test.ts',
      kind: 'Test',
      layer: 'testing',
      packagePath: isJavaSpring
        ? 'orders-core/src/test/java/.../infrastructure/out/persistence'
        : 'apps/api/src/modules/orders/infrastructure/persistence',
      clientRole: 'Asegura que las consultas SQL y migraciones funcionan contra BD real.',
      architectRole: isJavaSpring
        ? 'Slice @DataJpaTest (H2 / Testcontainers) sin mockear EntityManager ni repositorios.'
        : 'Test de integración con PostgreSQL real / Testcontainers.',
      methods: ['saveAndFindById_roundTripsAggregateCorrectly()', 'findByCustomer_paginatesWithoutNPlusOne()'],
      codeSnippet: isJavaSpring
        ? `@DataJpaTest\nclass OrderPersistenceAdapterDataJpaTest {\n  @Autowired SpringDataOrderJpaRepository jpa;\n\n  @Test\n  void saveAndFindById_persistsAndReloadsEntity() {\n    // Assert round-trip against real schema (ddl-auto: validate)\n  }\n}`
        : `it('persists and reloads OrderAggregate from PostgreSQL', async () => { /* Testcontainers */ });`,
    },
  ];

  return {
    stackLabel: primaryStack,
    isJavaSpring,
    basePackage: isJavaSpring ? 'com.archcompass.orders' : 'apps/api/src/modules/orders',
    modules,
    layers: [
      {
        id: 'domain',
        title: '1. Dominio (DDD Core)',
        clientSummary: 'El corazón del negocio: reglas, importes y contratos sin ataduras técnicas.',
        architectSummary: 'Aggregate Root, Value Objects (record), Eventos y Outbound Ports puros.',
        artifacts: domainArtifacts,
      },
      {
        id: 'application',
        title: '2. Aplicación (CQRS)',
        clientSummary: 'Coordina las acciones del usuario separando escrituras y lecturas rápidas.',
        architectSummary: 'Commands, Inbound Ports y servicios con @Transactional corto.',
        artifacts: appArtifacts,
      },
      {
        id: 'infrastructure',
        title: '3. Infraestructura (Adapters)',
        clientSummary: 'Conectores reales hacia API REST, BD SQL, Redis, Kafka y pagos.',
        architectSummary: 'REST + RFC 7807, JPA/MapStruct, Redis, Kafka Outbox y RestClient + CB.',
        artifacts: infraArtifacts,
      },
      {
        id: 'platform',
        title: '4. Plataforma, Contrato & Deploy',
        clientSummary: 'Contrato API, migraciones seguras de BD, seguridad y contenedores Cloud.',
        architectSummary: 'OpenAPI 3.1, Liquibase DDL, SecurityFilterChain fail-closed y Docker/K8s.',
        artifacts: platformArtifacts,
      },
      {
        id: 'testing',
        title: '5. Pirámide de Tests',
        clientSummary: 'Pruebas automáticas que evitan regresiones en negocio, API y datos.',
        architectSummary: 'JUnit/AssertJ dominio + @WebMvcTest (MockMvcTester) + @DataJpaTest.',
        artifacts: testingArtifacts,
      },
    ],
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

## 5. Blueprint de Construcción (Capas, Clases e Interfaces)
- **Paquete base:** \`${analysis.blueprint.basePackage}\` (${analysis.blueprint.stackLabel})
${analysis.blueprint.layers
  .map(
    (layer) =>
      `### ${layer.title}\n` +
      layer.artifacts
        .map((a) => `- \`${a.name}\` (${a.kind} — \`${a.packagePath}\`): ${a.architectRole}`)
        .join('\n'),
  )
  .join('\n\n')}

## 6. Estimación de Esfuerzo y FinOps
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
**Copyright (c) 2026 Enmanuel Jesús Ramos Rozalén (Enjerr). Todos los derechos reservados.**  
**GitHub:** https://github.com/Enjerr  
**LinkedIn:** https://www.linkedin.com/in/enmanuel-jesus-ramos-rozalen-5948a5ba
`;
}
