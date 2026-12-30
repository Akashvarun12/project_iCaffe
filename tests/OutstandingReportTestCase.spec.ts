import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { OutstandingReportPage } from '../pages/Reports/outstandingReport';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import partyTestData from '../test-data/orbisonePartyTestData.json';

test.describe('Outstanding Report', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;

  test.beforeEach(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    await page.goto(OrbisOneLoginConfig.baseURL);
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.loginWithSessionConflictHandling(
      OrbisOneLoginConfig.validUsername,
      OrbisOneLoginConfig.validPassword
    );

    const divisionPage = new DivisionSelectionPage(page);
    await divisionPage.expectSelectionControlsVisible();
    await divisionPage.selectDivision('Export Sea');
    await divisionPage.expectSelectedDivision('Export Sea');
  });

  test.afterEach(async () => {
    if (page && !page.isClosed()) {
      try {
        if (await page.locator('.user-name').isVisible()) {
          await loginPage.logout();
        }
      } finally {
        await context.close();
      }
    }
  });

  test('Search payable outstanding all bills', async () => {
    const outstandingReport = new OutstandingReportPage(page);
    await outstandingReport.open();
    await outstandingReport.search('Payable', partyTestData.name.trim());
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding/i);
  });

  test('Search receivable outstanding all bills', async () => {
    const outstandingReport = new OutstandingReportPage(page);
    await outstandingReport.open();
    await outstandingReport.search('Receivable', partyTestData.name.trim());
    await expect(page).toHaveURL(/\/Reports\/ReportsAccount\/Outstanding/i);
  });
});