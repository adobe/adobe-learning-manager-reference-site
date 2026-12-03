'use strict';

/**
 * PR build pipeline — runs prettier check, then the test/coverage gate, then
 * the production build, stopping at the first failure (mirrors the previous
 * "a && b && c" package.json script).
 *
 * This has to be a single Node process rather than a shell `&&` chain so that
 * --skip-test-gate reliably reaches the coverage:ci step, however it's passed
 * to `npm run pr.build`:
 *   - `npm run pr.build --skip-test-gate`    → npm sets npm_config_skip_test_gate
 *                                               for this whole process tree.
 *   - `npm run pr.build -- --skip-test-gate` → npm appends the raw arg to the
 *                                               end of the pr.build command
 *                                               instead, landing in this
 *                                               script's own argv.
 * In a shell `&&` chain, a trailing appended arg only ever lands on the last
 * subcommand — so the second form would silently never reach coverage:ci.
 */

const { spawnSync } = require('child_process');

const SKIP_TEST_GATE = process.env.npm_config_skip_test_gate === 'true' || process.argv.includes('--skip-test-gate');

function run(args, env) {
  const result = spawnSync('npm', args, { stdio: 'inherit', env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(['run', 'prettier:check'], process.env);
run(
  ['run', 'coverage:ci'],
  SKIP_TEST_GATE ? { ...process.env, npm_config_skip_test_gate: 'true' } : process.env
);
run(['run', 'build:skip-tests'], { ...process.env, CI: 'true' });
