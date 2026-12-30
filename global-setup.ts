
import fs from 'node:fs';
import path from 'node:path';

async function globalSetup() {
  const resultsDir = path.resolve(
    process.env.ALLURE_RESULTS_DIR ?? 'allure-results'
  );

  fs.rmSync(resultsDir, {
    recursive: true,
    force: true,
  });

  fs.mkdirSync(resultsDir, {
    recursive: true,
  });
}

export default globalSetup;
