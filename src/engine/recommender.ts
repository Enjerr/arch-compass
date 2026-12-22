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

export type BlueprintLayerId = 'domain' | 'application' | 'infrastructure';

export interface BlueprintArtifact {
  id: string;
  name: string;
  kind: 'Entity' | 'Interface' | 'Service' | 'Controller' | 'Adapter' | 'Config';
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
  const hasContainers = has('infra-cloud-k8s') || has('time-ent') || has('prod-api');

  const domainArtifacts: BlueprintArtifact[] = [
    {
      id: 'dom-entity',
      name: isJavaSpring ? 'OrderAggregate.java' : 'order.entity.ts',
      kind: 'Entity',
      layer: 'domain',
      packagePath: isJavaSpring ? 'com.archcompass.domain.model' : 'src/domain/model',
      clientRole: 'Modelo central del negocio con las reglas que nunca pueden romperse.',
      architectRole: 'Entidad / Aggregate Root puro sin dependencias de frameworks ni BD.',
      methods: isJavaSpring
        ? [
            'public static OrderAggregate create(CustomerId id, Money total)',
            'public void confirmPayment(TransactionRef ref)',
            'public void cancel(String reason)',
          ]
        : [
            'static create(customerId: string, total: number): OrderEntity',
            'confirmPayment(txRef: string): void',
            'cancel(reason: string): void',
          ],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.domain.model;\n\npublic class OrderAggregate {\n  private final OrderId id;\n  private OrderStatus status;\n  private Money total;\n\n  public void confirmPayment(String txRef) {\n    if (this.status != OrderStatus.PENDING) throw new IllegalStateException();\n    this.status = OrderStatus.PAID;\n  }\n}`
        : `export class OrderEntity {\n  constructor(public readonly id: string, private status: 'PENDING' | 'PAID') {}\n  confirmPayment(txRef: string): void {\n    if (this.status !== 'PENDING') throw new Error('Invalid state');\n    this.status = 'PAID';\n  }\n}`,
    },
    {
      id: 'dom-repo-port',
      name: isJavaSpring ? 'OrderRepositoryPort.java' : 'order-repository.port.ts',
      kind: 'Interface',
      layer: 'domain',
      packagePath: isJavaSpring ? 'com.archcompass.domain.port.out' : 'src/domain/ports',
      clientRole: 'Contrato que define cómo guardar y buscar datos sin atarse a una marca de BD.',
      architectRole: 'Outbound Port (Interface) para invertir la dependencia hacia PostgreSQL/Aurora/Oracle.',
      methods: isJavaSpring
        ? [
            'OrderAggregate save(OrderAggregate order)',
            'Optional<OrderAggregate> findById(OrderId id)',
            'List<OrderAggregate> findPendingByCustomer(CustomerId id)',
          ]
        : [
            'save(order: OrderEntity): Promise<OrderEntity>',
            'findById(id: string): Promise<OrderEntity | null>',
          ],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.domain.port.out;\n\npublic interface OrderRepositoryPort {\n  OrderAggregate save(OrderAggregate order);\n  Optional<OrderAggregate> findById(OrderId id);\n}`
        : `export interface OrderRepositoryPort {\n  save(order: OrderEntity): Promise<OrderEntity>;\n  findById(id: string): Promise<OrderEntity | null>;\n}`,
    },
  ];

  if (hasAsync) {
    domainArtifacts.push({
      id: 'dom-event-port',
      name: isJavaSpring ? 'DomainEventPublisherPort.java' : 'event-publisher.port.ts',
      kind: 'Interface',
      layer: 'domain',
      packagePath: isJavaSpring ? 'com.archcompass.domain.port.out' : 'src/domain/ports',
      clientRole: 'Contrato para avisar al resto del sistema cuando ocurre algo importante.',
      architectRole: hasKafka
        ? 'Puerto de publicación de eventos de dominio hacia Apache Kafka.'
        : 'Puerto de publicación asíncrona hacia cola de mensajes.',
      methods: isJavaSpring
        ? ['void publish(DomainEvent event)', 'void publishBatch(List<DomainEvent> events)']
        : ['publish(event: DomainEvent): Promise<void>'],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.domain.port.out;\n\npublic interface DomainEventPublisherPort {\n  void publish(DomainEvent event);\n}`
        : `export interface DomainEventPublisherPort {\n  publish(event: DomainEvent): Promise<void>;\n}`,
    });
  }

  const appArtifacts: BlueprintArtifact[] = [
    {
      id: 'app-usecase-in',
      name: isJavaSpring ? 'CreateOrderUseCase.java' : 'create-order.usecase.ts',
      kind: 'Interface',
      layer: 'application',
      packagePath: isJavaSpring ? 'com.archcompass.application.port.in' : 'src/application/ports',
      clientRole: 'Puerta de entrada de negocio: qué acciones puede pedir la app.',
      architectRole: 'Inbound Port (Use Case Interface) desacoplado del protocolo HTTP/REST.',
      methods: isJavaSpring
        ? ['OrderResult execute(CreateOrderCommand command)']
        : ['execute(command: CreateOrderCommand): Promise<OrderResult>'],
      codeSnippet: isJavaSpring
        ? `package com.archcompass.application.port.in;\n\npublic interface CreateOrderUseCase {\n  OrderResult execute(CreateOrderCommand command);\n}`
        : `export interface CreateOrderUseCase {\n  execute(cmd: CreateOrderCommand): Promise<OrderResult>;\n}`,
    },
    {
      id: 'app-service',
      name: isJavaSpring ? 'OrderApplicationService.java' : 'order-application.service.ts',
      kind: 'Service',
      layer: 'application',
      packagePath: isJavaSpring ? 'com.archcompass.application.service' : 'src/application/services',
      clientRole: 'Orquesta el paso a paso: valida, guarda en BD, actualiza caché y avisa eventos.',
      architectRole: isJavaSpring
        ? '@Service transaccional (@Transactional) que implementa CreateOrderUseCase.'
        : 'Servicio de aplicación que coordina puertos de salida y transacciones.',
      methods: [
        isJavaSpring
          ? '@Transactional public OrderResult execute(CreateOrderCommand cmd)'
          : 'async execute(cmd: CreateOrderCommand): Promise<OrderResult>',
        ...(hasPayments ? ['void processPaymentCallback(PaymentWebhookDto dto)'] : []),
      ],
      codeSnippet: isJavaSpring
        ? `@Service\npublic class OrderApplicationService implements CreateOrderUseCase {\n  private final OrderRepositoryPort repo;\n  ${hasRedis ? 'private final CachePort cache;\n  ' : ''}${hasAsync ? 'private final DomainEventPublisherPort events;\n  ' : ''}\n  @Transactional\n  public OrderResult execute(CreateOrderCommand cmd) {\n    var saved = repo.save(OrderAggregate.create(cmd.customerId(), cmd.total()));\n    ${hasAsync ? 'events.publish(new OrderCreatedEvent(saved.getId()));\n    ' : ''}return OrderResult.from(saved);\n  }\n}`
        : `export class OrderApplicationService implements CreateOrderUseCase {\n  constructor(private readonly repo: OrderRepositoryPort) {}\n  async execute(cmd: CreateOrderCommand) {\n    const order = OrderEntity.create(cmd.customerId, cmd.total);\n    return this.repo.save(order);\n  }\n}`,
    },
  ];

  const infraArtifacts: BlueprintArtifact[] = [
    {
      id: 'inf-rest-controller',
      name: isJavaSpring ? 'OrderRestController.java' : 'order.controller.ts',
      kind: 'Controller',
      layer: 'infrastructure',
      packagePath: isJavaSpring ? 'com.archcompass.infrastructure.in.rest' : 'src/infrastructure/http',
      clientRole: 'Punto de entrada web (API REST) que recibe peticiones y valida permisos.',
      architectRole: isJavaSpring
        ? '@RestController con @RequestMapping("/api/v1/orders"), DTOs y validación Bean/OpenAPI.'
        : 'Controlador RESTful con validación de esquema y mapeo HTTP.',
      methods: isJavaSpring
        ? [
            '@PostMapping public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest req)',
            '@GetMapping("/{id}") public ResponseEntity<OrderResponse> getById(@PathVariable UUID id)',
          ]
        : ['POST /api/v1/orders -> create(req, res)', 'GET /api/v1/orders/:id -> getById(req, res)'],
      codeSnippet: isJavaSpring
        ? `@RestController\n@RequestMapping("/api/v1/orders")\npublic class OrderRestController {\n  private final CreateOrderUseCase createOrder;\n\n  @PostMapping\n  public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest req) {\n    return ResponseEntity.status(201).body(OrderResponse.from(createOrder.execute(req.toCommand())));\n  }\n}`
        : `router.post('/api/v1/orders', async (req, res) => {\n  const result = await createOrder.execute(req.body);\n  res.status(201).json(result);\n});`,
    },
    {
      id: 'inf-sql-adapter',
      name: isJavaSpring ? 'PostgresOrderRepositoryAdapter.java' : 'postgres-order.adapter.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring ? 'com.archcompass.infrastructure.out.persistence' : 'src/infrastructure/db',
      clientRole: 'Conector real hacia la base de datos relacional (PostgreSQL / Aurora / Oracle).',
      architectRole: isJavaSpring
        ? 'Adaptador JPA/Hibernate que implementa OrderRepositoryPort con Spring Data JpaRepository.'
        : 'Implementación concreta del repositorio sobre PostgreSQL / ORM.',
      methods: isJavaSpring
        ? [
            'public OrderAggregate save(OrderAggregate order)',
            'public Optional<OrderAggregate> findById(OrderId id)',
          ]
        : ['async save(order: OrderEntity)', 'async findById(id: string)'],
      codeSnippet: isJavaSpring
        ? `@Repository\npublic class PostgresOrderRepositoryAdapter implements OrderRepositoryPort {\n  private final SpringDataOrderJpaRepository jpa;\n  @Override public OrderAggregate save(OrderAggregate order) {\n    return jpa.save(OrderJpaEntity.fromDomain(order)).toDomain();\n  }\n}`
        : `export class PostgresOrderRepositoryAdapter implements OrderRepositoryPort {\n  async save(order: OrderEntity) { /* SQL INSERT/UPSERT */ return order; }\n  async findById(id: string) { /* SQL SELECT */ return null; }\n}`,
    },
  ];

  if (hasRedis) {
    infraArtifacts.push({
      id: 'inf-redis-adapter',
      name: isJavaSpring ? 'RedisOrderCacheAdapter.java' : 'redis-cache.adapter.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring ? 'com.archcompass.infrastructure.out.cache' : 'src/infrastructure/cache',
      clientRole: 'Guarda copias en memoria RAM (Redis) para acelerar lecturas repetidas.',
      architectRole: isJavaSpring
        ? 'Adaptador RedisTemplate / @Cacheable con TTL configurable y serialización JSON.'
        : 'Cliente Redis Cache-Aside con TTLs y invalidación por clave.',
      methods: isJavaSpring
        ? [
            'public Optional<OrderResult> getCached(OrderId id)',
            'public void put(OrderId id, OrderResult value, Duration ttl)',
            'public void evict(OrderId id)',
          ]
        : ['get<T>(key: string): Promise<T | null>', 'set(key: string, val: unknown, ttlSec: number)'],
      codeSnippet: isJavaSpring
        ? `@Component\npublic class RedisOrderCacheAdapter {\n  private final StringRedisTemplate redis;\n  public void put(String key, String json, Duration ttl) {\n    redis.opsForValue().set("order:" + key, json, ttl);\n  }\n}`
        : `export class RedisCacheAdapter {\n  async set(key: string, value: unknown, ttlSec = 300) {\n    await redis.set(\`order:\${key}\`, JSON.stringify(value), 'EX', ttlSec);\n  }\n}`,
    });
  }

  if (hasKafka) {
    infraArtifacts.push({
      id: 'inf-kafka-adapter',
      name: isJavaSpring ? 'KafkaOrderEventAdapter.java' : 'kafka-event.adapter.ts',
      kind: 'Adapter',
      layer: 'infrastructure',
      packagePath: isJavaSpring ? 'com.archcompass.infrastructure.out.messaging' : 'src/infrastructure/kafka',
      clientRole: 'Publica y escucha eventos en tiempo real en Apache Kafka sin bloquear al usuario.',
      architectRole: isJavaSpring
        ? 'KafkaTemplate<String, DomainEvent> + @KafkaListener con Consumer Group y Dead-Letter Topic.'
        : 'Productor/Consumidor Kafka con particionado por aggregateId.',
      methods: isJavaSpring
        ? [
            'public void publish(DomainEvent event)',
            '@KafkaListener(topics = "orders.events", groupId = "orders-svc") public void onEvent(ConsumerRecord<String, String> record)',
          ]
        : ['publish(topic: string, key: string, payload: unknown)', 'subscribe(topic: string, handler: Handler)'],
      codeSnippet: isJavaSpring
        ? `@Component\npublic class KafkaOrderEventAdapter implements DomainEventPublisherPort {\n  private final KafkaTemplate<String, Object> kafka;\n  @Override public void publish(DomainEvent event) {\n    kafka.send("orders.events", event.aggregateId(), event);\n  }\n}`
        : `export class KafkaEventAdapter {\n  async publish(event: DomainEvent) {\n    await producer.send({ topic: 'orders.events', messages: [{ key: event.id, value: JSON.stringify(event) }] });\n  }\n}`,
    });
  }

  if (hasContainers) {
    infraArtifacts.push({
      id: 'inf-docker-k8s',
      name: 'Dockerfile & k8s-deployment.yaml',
      kind: 'Config',
      layer: 'infrastructure',
      packagePath: 'deploy/containers',
      clientRole: 'Empaquetado estándar para ejecutar el sistema igual en cualquier nube.',
      architectRole: 'Imagen multi-stage Docker OCI + Deployment/HPA Kubernetes (AWS EKS / GCP GKE / Azure AKS).',
      methods: [
        'Multi-stage build (JRE 21 / Node Alpine)',
        'Readiness & Liveness Probes (/actuator/health)',
        'HorizontalPodAutoscaler (CPU/Memory)',
      ],
      codeSnippet: isJavaSpring
        ? `FROM eclipse-temurin:21-jre-alpine\nWORKDIR /app\nCOPY target/platform-service.jar app.jar\nEXPOSE 8080\nENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]`
        : `FROM node:22-alpine\nWORKDIR /app\nCOPY dist ./dist\nEXPOSE 3000\nCMD ["node", "dist/main.js"]`,
    });
  }

  return {
    stackLabel: primaryStack,
    isJavaSpring,
    basePackage: isJavaSpring ? 'com.archcompass.platform' : 'src/platform',
    layers: [
      {
        id: 'domain',
        title: '1. Dominio (Modelo y Reglas de Negocio)',
        clientSummary: 'El corazón del negocio: qué es un pedido, sus reglas y contratos independientes.',
        architectSummary: 'Entidades, Value Objects y Puertos (Interfaces) sin dependencias externas.',
        artifacts: domainArtifacts,
      },
      {
        id: 'application',
        title: '2. Aplicación (Casos de Uso y Orquestación)',
        clientSummary: 'Coordina las acciones del usuario conectando el negocio con las herramientas.',
        architectSummary: 'Inbound Ports y Application Services transaccionales.',
        artifacts: appArtifacts,
      },
      {
        id: 'infrastructure',
        title: '3. Infraestructura (API, BD, Caché, Kafka y Cloud)',
        clientSummary: 'Los conectores reales hacia internet, bases de datos, Redis, Kafka y la nube.',
        architectSummary: 'Controladores REST, Adaptadores JPA/Redis/Kafka y manifiestos Docker/K8s.',
        artifacts: infraArtifacts,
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
