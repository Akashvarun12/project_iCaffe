import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { Operations } from '../pages/Operation/operationsMenu';



test.describe('Operations Menu Tests', () => {
  test.describe.configure({ mode: 'serial', timeout: 60_000 });

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let divisionSelectionPage: DivisionSelectionPage;
  let operation: Operations;

  test.beforeEach(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    await page.goto(OrbisOneLoginConfig.baseURL);
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.loginWithSessionConflictHandling(
      OrbisOneLoginConfig.validUsername,
      OrbisOneLoginConfig.validPassword
    );

    // Select the division "Export Sea" before running the tests
    divisionSelectionPage = new DivisionSelectionPage(page);
    await divisionSelectionPage.expectSelectionControlsVisible();
    await divisionSelectionPage.selectDivision('Export Sea');
    await divisionSelectionPage.expectSelectedDivision('Export Sea');

    // Initialize the AccountingPage
    operation = new Operations(page);

  });


  test.afterEach(async () => {
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.logout();
    await context.close();
  });



  test('Open Quotation Page', async () => {
    await operation.openQuotationPage();
  });

});

 


  
