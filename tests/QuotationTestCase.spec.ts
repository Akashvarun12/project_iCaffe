import { test, type BrowserContext, type Page } from '@playwright/test';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { Operations } from '../pages/Operation/operationsMenu';
import { QuotationPage } from '../pages/Operation/QuotationPage';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import partyTestData from '../test-data/orbisonePartyTestData.json';
import quotationTestData from '../test-data/quotationTestData.json';

test.describe('Quotation Creation and Approval', () => {
  test.describe.configure({ mode: 'serial', timeout: 180_000 });

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let quotationPage: QuotationPage;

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

    const operations = new Operations(page);
    await operations.openQuotationPage();
    quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
  });

  test.afterEach(async () => {
    if (page && !page.isClosed()) {
      if (await page.locator('.user-name').isVisible()) {
        await loginPage.logout();
      }
      await context.close();
    }
  });

  test('TC-01 - Create quotation', async () => {
    const partyName = partyTestData.modifyname;
    await quotationPage.createQuotation(quotationTestData, partyName);
  });

  test('TC-02 - Create and mark quotation accepted', async () => {
    await quotationPage.createQuotation(quotationTestData, partyTestData.name);
    const quotationNumber = await quotationPage.getQuotationNumber();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.markAcceptedAndVerify();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.expectAcceptedQuotation();
  });

  test('TC-03 - Create and mark quotation lost', async () => {
    await quotationPage.createQuotation(quotationTestData, partyTestData.name);
    const quotationNumber = await quotationPage.getQuotationNumber();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.markLostAndVerify('Client Rejected');
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.expectQuotationActionsDisabled();
  });

  test('TC-04 - Create, accept, approve, then search and select the approved quotation', async () => {
    await quotationPage.createQuotation(quotationTestData, partyTestData.name);
    const quotationNumber = await quotationPage.getQuotationNumber();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.markAcceptedAndVerify();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.expectAcceptedQuotation();

    await new AdminPage(page).openApprovalSystem();
    const approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openQuotationMaster();
    const quotationRow = await approvalSystemPage.searchQuotation(quotationNumber);
    await approvalSystemPage.openReview(quotationRow);
    const approvedQuotationNumber = await approvalSystemPage.approveQuotation(quotationRow);

    await new Operations(page).openQuotationPage();
    await quotationPage.expectLoaded();
    await quotationPage.searchAndSelectQuotation(approvedQuotationNumber);
    await quotationPage.expectAcceptedQuotation();
  });
});
