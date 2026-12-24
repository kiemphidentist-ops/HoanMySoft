import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const rounds = [];

function run(name, cmd, args) {
  const started = Date.now();
  const res = spawnSync(cmd, args, { encoding: 'utf8', stdio: 'pipe' });
  const ok = res.status === 0;
  rounds.push({
    name,
    ok,
    ms: Date.now() - started,
    output: `${res.stdout || ''}${res.stderr || ''}`.slice(-4000)
  });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) console.log(rounds.at(-1).output);
  return ok;
}

const results = [];
results.push(run('Round 1 static/unit/secret', 'npm', ['test']));
results.push(run('Round 1 secret scan', 'npm', ['run', 'scan:secrets']));
results.push(run('Round 2-9 e2e', 'npx', ['playwright', 'test']));
results.push(run('Round 10 regression unit', 'npm', ['test']));
results.push(run('Round 10 regression e2e', 'npx', ['playwright', 'test']));

fs.writeFileSync('tests/last-round-log.json', JSON.stringify(rounds, null, 2));
if (results.some((x) => !x)) process.exit(1);
console.log('All automated rounds passed');
