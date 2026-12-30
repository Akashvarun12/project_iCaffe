import { test, type BrowserContext, type Page } from '@playwright/test';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { Operations } from '../pages/Operation/operationsMenu';
import { QuotationPage } from '../pages/Operation/QuotationPage';
import { ShipmentRegistrationPage } from '../pages/Operation/ShipmentRegistrationPage';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import { BillOfLading } from '../pages/Operation/BillOfLading';
import billOfLadingData from '../test-data/billOfLadingTestData.json';
import partyTestData from '../test-data/orbisonePartyTestData.json';
import quotationTestData from '../test-data/quotationTestData.json';
import shipmentRegistrationTestData from '../test-data/shipmentRegistrationTestData.json';


test.describe('Bill Of LadingRecord Creation', () => {
  test.describe.configure({ timeout: 180_000 });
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

    const divisionSelectionPage = new DivisionSelectionPage(page);
    await divisionSelectionPage.expectSelectionControlsVisible();
    await divisionSelectionPage.selectDivision('Export Sea');
    await divisionSelectionPage.expectSelectedDivision('Export Sea');
  });

  test.afterEach(async () => {
    if (page && !page.isClosed()) {
      if (await page.locator('.user-name').isVisible()) {
        await loginPage.logout();
      }
      await context.close();
    }
  });

  test('Create Bill of Lading for a docket generated from an approved quotation', async () => {
    const operations = new Operations(page);
    await operations.openQuotationPage();
    const quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
    await quotationPage.createQuotation(quotationTestData, partyTestData.modifyname);

    const quotationNumber = await quotationPage.getQuotationNumber();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.markAcceptedAndVerify();

    await new AdminPage(page).openApprovalSystem();
    const approvalSystemPage = new ApprovalSystemPage(page);
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openQuotationMaster();
    const quotationRow = await approvalSystemPage.searchQuotation(quotationNumber);
    await approvalSystemPage.openReview(quotationRow);
    const approvedQuotationNumber = await approvalSystemPage.approveQuotation(quotationRow);

    await operations.openQuotationPage();
    await quotationPage.expectLoaded();
    await quotationPage.searchAndSelectQuotation(approvedQuotationNumber);
    await quotationPage.expectAcceptedQuotation();
    await quotationPage.createJobFromAcceptedQuotation();

    const shipmentRegistrationPage = new ShipmentRegistrationPage(page);
    await shipmentRegistrationPage.expectLoaded();
    const docketNumber = await shipmentRegistrationPage.ShipmentRegistrationFromQuotation(
      shipmentRegistrationTestData,
      quotationTestData.grossWeight
    );
    await shipmentRegistrationPage.searchAndSelectDocket(docketNumber);

    await operations.openBillOfLadingPage();
    const billOfLading = new BillOfLading(page);
    await billOfLading.expectLoaded();
    await billOfLading.createBillOfLading({
      ...billOfLadingData,
      docketNo: docketNumber,
      masterBLNo: `${billOfLadingData.masterBLNo}-${Date.now()}`,
    });
  });

  test('Create Bill of Lading for a specified docket number', async () => {
    const operations = new Operations(page);
    const billOfLading = new BillOfLading(page);

    await operations.openBillOfLadingPage();
    await billOfLading.expectLoaded();
    const docketNo = process.env.BILL_OF_LADING_DOCKET_NO?.trim() || billOfLadingData.docketNo;
    await billOfLading.createBillOfLading({
      ...billOfLadingData,
      docketNo,
      masterBLNo: `${billOfLadingData.masterBLNo}-${Date.now()}`,
    });
  });
});