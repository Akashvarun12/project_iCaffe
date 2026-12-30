import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';

test.describe('Division and branch selection', () => {
  test.describe.configure({ mode: 'serial' });
  test.setTimeout(300_000);

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let selectionPage: DivisionSelectionPage;
  let originalDivision: string;
  let originalBranch: string;

  test.beforeEach(async ({ browser }) => {
      context = await browser.newContext();
      page = await context.newPage();
      await page.goto(OrbisOneLoginConfig.baseURL);
      loginPage = new OrbisOneLoginPage(page);
      await loginPage.loginWithSessionConflictHandling(
        OrbisOneLoginConfig.validUsername,
        OrbisOneLoginConfig.validPassword
      );
      selectionPage = new DivisionSelectionPage(page);
      await selectionPage.expectSelectionControlsVisible();
    });
  
  
    test.afterEach(async () => {
      loginPage = new OrbisOneLoginPage(page);
      await loginPage.logout();
      await context.close();
    });

  test('TC-01 - Select Export Air division', async () => {
    await selectionPage.selectDivision('Export Air');
    await selectionPage.expectSelectedDivision('Export Air');
  });

  test('TC-02 - Select Export Sea division', async () => {
    await selectionPage.selectDivision('Export Sea');
    await selectionPage.expectSelectedDivision('Export Sea');
  });

  test('TC-03 - Select Import Air division', async () => {
    await selectionPage.selectDivision('Import Air');
    await selectionPage.expectSelectedDivision('Import Air');
  });

  test('TC-04 - Select Import Sea division', async () => {
    await selectionPage.selectDivision('Import Sea');
    await selectionPage.expectSelectedDivision('Import Sea');
  });

  


});
