import type { TestInfo } from '@playwright/test';
import * as allure from 'allure-js-commons';

export async function addAllureTestMetadata(testInfo: TestInfo): Promise<void> {
  const featureName = testInfo.titlePath[1] ?? 'OrbisOne UI';
  const testCaseId = testInfo.title.match(/\bTC\d+\b/)?.[0];
  const className = testInfo.titlePath[1] ?? 'OrbisOne UI';
  const testGroup = testInfo.titlePath.slice(2, -1).join(' > ') || 'Tests';

  await allure.epic('OrbisOne');
  await allure.parentSuite('OrbisOne');
  await allure.suite(className);
  await allure.subSuite(testGroup);
  await allure.feature(className);
  await allure.story(testInfo.title);
  await allure.severity(testInfo.tags.includes('@smoke') ? 'critical' : 'normal');
  await allure.description(`Automated UI test: ${testInfo.title}`);

  if (testCaseId) {
    await allure.testCaseId(testCaseId);
  }

  if (testInfo.tags.length > 0) {
    await allure.tags(...testInfo.tags);
  }
}
