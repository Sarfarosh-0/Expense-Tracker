import os from 'node:os';
import { performance } from 'node:perf_hooks';

import bcrypt from 'bcrypt';

const DEFAULT_COST = 12;
const DEFAULT_ROUNDS = 5;
const WARMUP_ROUNDS = 1;
// Fixed dummy input for timing only; never a real credential.
const TIMING_INPUT = 'timing-only-not-a-real-password';

function parsePositiveInteger(value, flag) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${flag} must be a positive integer`);
  }
  return parsed;
}

function parseArgs(argv) {
  let cost = DEFAULT_COST;
  let rounds = DEFAULT_ROUNDS;

  for (const arg of argv) {
    if (arg.startsWith('--cost=')) {
      cost = parsePositiveInteger(arg.slice('--cost='.length), '--cost');
    } else if (arg.startsWith('--rounds=')) {
      rounds = parsePositiveInteger(arg.slice('--rounds='.length), '--rounds');
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (cost < 4 || cost > 15) {
    throw new Error('--cost must be between 4 and 15');
  }

  return { cost, rounds };
}

function round(value) {
  return Math.round(value * 100) / 100;
}

function summarize(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const total = samples.reduce((sum, value) => sum + value, 0);
  return {
    min: round(sorted[0]),
    median: round(sorted[Math.floor(sorted.length / 2)]),
    mean: round(total / samples.length),
    max: round(sorted[sorted.length - 1]),
  };
}

function formatStats(stats) {
  return `min=${stats.min}ms median=${stats.median}ms mean=${stats.mean}ms max=${stats.max}ms`;
}

async function main() {
  const { cost, rounds } = parseArgs(process.argv.slice(2));

  for (let index = 0; index < WARMUP_ROUNDS; index += 1) {
    const warmupHash = await bcrypt.hash(TIMING_INPUT, cost);
    await bcrypt.compare(TIMING_INPUT, warmupHash);
  }

  const hashSamples = [];
  const compareSamples = [];

  for (let index = 0; index < rounds; index += 1) {
    const hashStart = performance.now();
    const hash = await bcrypt.hash(TIMING_INPUT, cost);
    hashSamples.push(round(performance.now() - hashStart));

    const compareStart = performance.now();
    const matches = await bcrypt.compare(TIMING_INPUT, hash);
    compareSamples.push(round(performance.now() - compareStart));

    if (!matches) {
      throw new Error('bcrypt compare failed for timing input');
    }
  }

  const runtime = `node ${process.version}, platform ${process.platform} ${process.arch}, cpus ${os.cpus().length}`;
  console.log('bcrypt login-time measurement (dummy input; not a real credential)');
  console.log(`runtime: ${runtime}`);
  console.log(`cost: ${cost}, rounds: ${rounds} (excludes ${WARMUP_ROUNDS} warm-up round)`);
  console.log(`hash ms: ${hashSamples.join(', ')}`);
  console.log(`compare ms: ${compareSamples.join(', ')}`);
  console.log(`hash stats: ${formatStats(summarize(hashSamples))}`);
  console.log(`compare stats: ${formatStats(summarize(compareSamples))}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
