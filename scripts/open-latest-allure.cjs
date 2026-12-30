const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const reportsRoot = path.resolve(__dirname, '..', 'test-reports');
if (!fs.existsSync(reportsRoot)) {
  console.error('No test reports found. Run npm test first.');
  process.exit(1);
}

const latestReport = fs.readdirSync(reportsRoot, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => path.join(reportsRoot, entry.name, 'allure-report'))
  .filter(reportDirectory => fs.existsSync(path.join(reportDirectory, 'index.html')))
  .sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0];

if (!latestReport) {
  console.error('No generated Allure report found. Run npm test first.');
  process.exit(1);
}

const projectRoot = path.resolve(__dirname, '..');
const result = spawnSync(
  process.execPath,
  [
    path.join(projectRoot, 'node_modules', 'allure-commandline', 'bin', 'allure'),
    'open',
    latestReport,
  ],
  { cwd: projectRoot, stdio: 'inherit' }
);

if (result.error) {
  console.error('Failed to open the Allure report:', result.error.message);
  process.exit(1);
}

process.exitCode = result.status ?? 1;
