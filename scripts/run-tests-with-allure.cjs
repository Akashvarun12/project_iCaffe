const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '..');
const startedAt = new Date();
const timestamp = startedAt.toISOString().replace(/[:.]/g, '-');
const runDirectory = path.join(projectRoot, 'test-reports', `run-${timestamp}`);
const resultsDirectory = path.join(runDirectory, 'allure-results');
const reportDirectory = path.join(runDirectory, 'allure-report');

fs.mkdirSync(resultsDirectory, { recursive: true });

const testArgs = process.argv.slice(2);
const testRun = spawnSync(
  process.execPath,
  [path.join(projectRoot, 'node_modules', '@playwright', 'test', 'cli.js'), 'test', ...testArgs],
  {
    cwd: projectRoot,
    env: { ...process.env, ALLURE_RESULTS_DIR: resultsDirectory },
    stdio: 'inherit',
  }
);

let testExitCode = testRun.status;
if (testRun.error) {
  console.error('Failed to start Playwright:', testRun.error.message);
  testExitCode = 1;
} else if (testExitCode === null) {
  testExitCode = 1;
}

const reportRun = spawnSync(
  process.execPath,
  [
    path.join(projectRoot, 'node_modules', 'allure-commandline', 'bin', 'allure'),
    'generate',
    resultsDirectory,
    '--clean',
    '-o',
    reportDirectory,
  ],
  { cwd: projectRoot, stdio: 'inherit' }
);

if (reportRun.error) {
  console.error('Failed to generate the Allure report:', reportRun.error.message);
  process.exitCode = testExitCode || 1;
} else if (reportRun.status !== 0) {
  console.error(`Allure report generation failed with exit code ${reportRun.status}.`);
  process.exitCode = testExitCode || reportRun.status || 1;
} else {
  fs.writeFileSync(
    path.join(runDirectory, 'run-info.txt'),
    [
      `Started: ${startedAt.toISOString()}`,
      `Report generated: ${new Date().toISOString()}`,
      `Test command: npx playwright test ${testArgs.join(' ')}`.trim(),
      `Test exit code: ${testExitCode}`,
      `Allure report: ${path.relative(projectRoot, reportDirectory)}`,
    ].join('\n'),
    'utf8'
  );
  console.log(`Allure report: ${path.relative(projectRoot, reportDirectory)}\\index.html`);
  console.log('Opening the Allure report. Press Ctrl+C in this terminal to stop its web server.');
  const reportLauncher = spawnSync(
    process.execPath,
    [path.join(__dirname, 'open-latest-allure.cjs')],
    {
      cwd: projectRoot,
      stdio: 'inherit',
    });

  if (reportLauncher.error) {
    console.error('Failed to open the Allure report:', reportLauncher.error.message);
  } else if (reportLauncher.status !== 0 && reportLauncher.signal !== 'SIGINT') {
    console.error(`Allure report server exited with code ${reportLauncher.status}.`);
  }

  process.exitCode = testExitCode;
}
