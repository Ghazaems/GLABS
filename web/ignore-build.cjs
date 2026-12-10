const { execFileSync } = require('node:child_process');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const dataPaths = [
  'backtest_results.csv',
  'data/idx_sector_classification.json',
  'data/rotation_index_history.json',
  'storage/screener.db',
  'web/backtest_data.json',
  'web/dashboard_data.json',
  'web/forward_test_data.json',
  'web/global_indices_data.json',
  'web/ic_data.json',
  'web/ihsg_card_data.json',
  'web/purbaya_activity_data.json',
  'web/radar_data.json',
  'web/radar_snapshot.json',
  'web/rotation_history_data.json',
  'web/sector_rotation_data.json',
  'web/wyckoff_ic_data.json',
];
const releaseFile = 'web/data-release.txt';
const shaPattern = /^[0-9a-f]{40}$/;
const root = path.resolve(__dirname, '..');

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function recordsOnly(files) {
  return files.length > 0 && files.every(file => dataPaths.includes(file));
}

function ignoreBuild(env) {
  const { VERCEL_ENV: target, VERCEL_GIT_COMMIT_REF: branch,
    VERCEL_GIT_PREVIOUS_SHA: previous, VERCEL_GIT_COMMIT_SHA: current } = env;
  if (target !== 'production' || branch !== 'main' ||
      !shaPattern.test(previous || '') || !shaPattern.test(current || '') || previous === current) return false;
  try {
    git(['merge-base', '--is-ancestor', previous, current]);
    const files = git(['diff', '--no-renames', '--name-only', '-z', previous, current]).split('\0').filter(Boolean);
    return recordsOnly(files);
  } catch {
    return false; // Build if the previous successful deployment is outside the shallow clone.
  }
}

if (require.main === module) {
  if (process.argv[2] === '--record-data-release') {
    const sha = git(['log', '-1', '--format=%H', '--', ...dataPaths]).trim();
    if (!shaPattern.test(sha)) throw new Error('No published data commit found');
    const marker = path.join(root, releaseFile);
    const published = existsSync(marker) ? readFileSync(marker, 'utf8').split('\n')[0] : '';
    const { GITHUB_EVENT_NAME, GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT } = process.env;
    if (GITHUB_EVENT_NAME === 'workflow_dispatch') {
      writeFileSync(marker, `${sha}\nmanual ${GITHUB_RUN_ID}.${GITHUB_RUN_ATTEMPT}\n`);
    } else if (published !== sha) {
      writeFileSync(marker, sha + '\n');
    }
  } else {
    const skip = ignoreBuild(process.env);
    console.log(skip ? 'Data will be deployed with the scheduled GLABS release.' : 'Build GLABS.');
    process.exitCode = skip ? 0 : 1; // Vercel ignores a build on exit 0.
  }
}
