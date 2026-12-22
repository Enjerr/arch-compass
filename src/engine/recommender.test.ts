import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PRESET_SCENARIOS } from '../data/decisionTree.ts';
import { analyzeArchitecture, generateAdrMarkdown } from './recommender.ts';

describe('analyzeArchitecture — conflict detection', () => {
  it('flags critical over-engineering when a 1-2 dev team chooses microservices', () => {
    const result = analyzeArchitecture(['team-small', 'prod-api']);
    const conflict = result.conflicts.find((c) => c.id === 'conflict-small-team-micro');

    assert.ok(conflict, 'expected conflict-small-team-micro alert');
    assert.equal(conflict.severity, 'critical');
    assert.deepEqual(conflict.involvedNodeIds, ['team-small', 'prod-api']);
  });

  it('flags critical economic infeasibility using budget-scale when sub-50ms is not selected', () => {
    const result = analyzeArchitecture(['budget-tight', 'budget-scale']);
    const conflict = result.conflicts.find((c) => c.id === 'conflict-tight-budget-sub50');

    assert.ok(conflict, 'expected conflict-tight-budget-sub50 alert');
    assert.equal(conflict.severity, 'critical');
    assert.deepEqual(conflict.involvedNodeIds, ['budget-tight', 'budget-scale']);
  });

  it('flags critical relational DB bottleneck when high concurrency has no cache', () => {
    const result = analyzeArchitecture(['cache-none', 'data-relational', 'perf-high-concurrency']);
    const conflict = result.conflicts.find((c) => c.id === 'conflict-nocache-db-bottleneck');

    assert.ok(conflict, 'expected conflict-nocache-db-bottleneck alert');
    assert.equal(conflict.severity, 'critical');
  });

  it('flags critical Kafka over-engineering for a 1-2 dev team', () => {
    const result = analyzeArchitecture(['team-small', 'proc-kafka']);
    const conflict = result.conflicts.find((c) => c.id === 'conflict-small-team-kafka');

    assert.ok(conflict, 'expected conflict-small-team-kafka alert');
    assert.equal(conflict.severity, 'critical');
  });

  it('warns when AI/RAG is selected without a vector database', () => {
    const result = analyzeArchitecture(['prod-ai', 'func-rag']);
    const conflict = result.conflicts.find((c) => c.id === 'conflict-ai-no-vector');

    assert.ok(conflict, 'expected conflict-ai-no-vector warning');
    assert.equal(conflict.severity, 'warning');
  });

  it('does not trigger conflict alerts for a balanced lean MVP stack', () => {
    const result = analyzeArchitecture([
      'prod-webapp',
      'auth-oauth',
      'perf-lat-std',
      'cache-redis',
      'proc-sync',
      'data-relational',
      'team-small',
      'time-mvp',
      'budget-tight',
    ]);

    assert.equal(result.conflicts.length, 0);
  });
});

describe('analyzeArchitecture — recommendations, blueprint & FinOps', () => {
  it('recommends Java 21 / Spring Boot 3 and Event-Driven blueprint when Kafka + API + Enterprise are active', () => {
    const result = analyzeArchitecture([
      'prod-api',
      'proc-kafka',
      'cache-redis',
      'data-relational',
      'team-large',
      'time-ent',
      'infra-cloud-k8s',
    ]);

    assert.equal(result.blueprint.isJavaSpring, true);
    assert.match(result.recommendation.primaryStack, /Java 21/i);
    assert.match(result.recommendation.pattern, /Event-Driven/i);

    const infraArtifacts =
      result.blueprint.layers.find((l) => l.id === 'infrastructure')?.artifacts.map((a) => a.name) ?? [];
    const platformArtifacts =
      result.blueprint.layers.find((l) => l.id === 'platform')?.artifacts.map((a) => a.name) ?? [];
    assert.ok(infraArtifacts.includes('KafkaOutboxEventPublisher.java'));
    assert.ok(infraArtifacts.includes('KafkaOrderConsumer.java'));
    assert.ok(infraArtifacts.includes('RedisOrderCacheAdapter.java'));
    assert.ok(platformArtifacts.includes('openapi.yaml'));
    assert.ok(platformArtifacts.includes('001-create-orders.yaml'));
    assert.ok(platformArtifacts.includes('Dockerfile & k8s-deployment.yaml'));
  });

  it('always returns valid FinOps ranges and clamped 0-100 impact metrics', () => {
    const result = analyzeArchitecture(['prod-webapp', 'data-relational', 'budget-tight']);

    assert.ok(result.finops.capexMin < result.finops.capexMax);
    assert.ok(result.finops.opexMin < result.finops.opexMax);

    for (const value of Object.values(result.metrics)) {
      assert.ok(value >= 8 && value <= 98, `metric out of bounds: ${value}`);
    }
  });

  it('includes copyright footer, blueprint section, and active choices in ADR markdown', () => {
    const selected = ['prod-api', 'proc-kafka', 'cache-redis', 'data-relational'];
    const analysis = analyzeArchitecture(selected);
    const md = generateAdrMarkdown(selected, analysis, 'architect');

    assert.match(md, /# ADR-001:/);
    assert.match(md, /Blueprint de Construcción/);
    assert.match(md, /Copyright \(c\) 2026 Enmanuel Jesús Ramos Rozalén \(Enjerr\)/);
    assert.match(md, /Event Streaming \(Apache Kafka\)/);
  });

  it('produces complete 5-layer industrial blueprints with unique IDs, methods, and code for every preset', () => {
    for (const preset of PRESET_SCENARIOS) {
      const { blueprint } = analyzeArchitecture(preset.nodeIds);
      const layerIds = blueprint.layers.map((l) => l.id);
      assert.deepEqual(
        layerIds,
        ['domain', 'application', 'infrastructure', 'platform', 'testing'],
        preset.id,
      );
      assert.ok(blueprint.modules.length >= 4, `${preset.id} should list industrial modules`);

      const seenIds = new Set<string>();
      for (const layer of blueprint.layers) {
        assert.ok(layer.artifacts.length > 0, `${preset.id}:${layer.id} should not be empty`);
        for (const artifact of layer.artifacts) {
          assert.ok(!seenIds.has(artifact.id), `duplicate artifact id ${artifact.id}`);
          seenIds.add(artifact.id);
          assert.ok(artifact.methods.length > 0, `${artifact.name} should define methods`);
          assert.ok(artifact.codeSnippet.trim().length > 0, `${artifact.name} should include code`);
        }
      }
    }
  });
});
