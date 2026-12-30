import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { LedgerReports } from '../pages/Reports/LedgerReports';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import partyTestData from '../test-data/orbisonePartyTestData.json';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';

test.describe('Ledger Account Opening Report', () => {
  test.describe.configure({ timeout: 120_000 });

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
      if (await page.locator('.user-name').isVisible()) {
        await loginPage.logout();
      }
      await context.close();
    }
  });

  test('Search ledger account opening by the shipper party name', async () => {
    const partyName = partyTestData.name.trim();
    const ledgerReports = new LedgerReports(page);
    await ledgerReports.open();
    await ledgerReports.searchAccount(partyName);
  });
});