import { test, type BrowserContext, type Page } from '@playwright/test';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { LedgerAccountPage } from '../pages/Accounting/LedgerAccountPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import partyTestData from '../test-data/orbisonePartyTestData.json';

test.describe('Ledger Account Creation', () => {
  test.describe.configure({ mode: 'serial', timeout: 60_000 });

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let ledgerAccountPage: LedgerAccountPage;

  test.beforeEach(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    await page.goto(OrbisOneLoginConfig.baseURL);
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.loginWithSessionConflictHandling(
      OrbisOneLoginConfig.validUsername,
      OrbisOneLoginConfig.validPassword
    );

    const divisionSelectionPage = new DivisionSelectionPage(page);
    await divisionSelectionPage.expectSelectionControlsVisible();
    await divisionSelectionPage.selectDivision('Export Sea');
    await divisionSelectionPage.expectSelectedDivision('Export Sea');

    const accountingPage = new AccountingPage(page);
    await accountingPage.openLedgerAccountPage();
    ledgerAccountPage = new LedgerAccountPage(page);
    await ledgerAccountPage.expectLoaded();
  });

  test.afterEach(async () => {
    await loginPage.logout();
    await context.close();
  });

  test('Create ledger account for Shipper', async () => {
    await ledgerAccountPage.createLedgerAccount(
      partyTestData.modifyname,
      'Current Liabilities'
    );
  });

  test('Create ledger account for Consignee', async () => {
    await ledgerAccountPage.createLedgerAccount(
      partyTestData.modifyname1,
      'Current Liabilities'
    );
  });

  test('Create ledger account for Overseas Agent', async () => {
    await ledgerAccountPage.createLedgerAccount(
      partyTestData.name2,
      'Sundry Creditors'
    );
  });
});