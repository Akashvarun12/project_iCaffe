import { test, type BrowserContext, type Page } from '@playwright/test';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { Operations } from '../pages/Operation/operationsMenu';
import { QuotationPage } from '../pages/Operation/QuotationPage';
import { ShipmentRegistrationPage } from '../pages/Operation/ShipmentRegistrationPage';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import partyTestData from '../test-data/orbisonePartyTestData.json';
import quotationTestData from '../test-data/quotationTestData.json';
import shipmentRegistrationTestData from '../test-data/shipmentRegistrationTestData.json';

test.describe('Create shipment registration from accepted quotation', () => {
  test.describe.configure({ mode: 'serial', timeout: 180_000 });

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let quotationPage: QuotationPage;
  let shipmentRegistrationPage: ShipmentRegistrationPage;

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

    await new Operations(page).openQuotationPage();
    quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
    shipmentRegistrationPage = new ShipmentRegistrationPage(page);
  });

  test.afterEach(async () => {
    if (page && !page.isClosed()) {
      if (await page.locator('.user-name').isVisible()) {
        await loginPage.logout();
      }
      await context.close();
    }
  });

  test('Approve quotation, create shipment registration, search and select docket, then logout', async () => {
    await quotationPage.createQuotation(quotationTestData, partyTestData.name);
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

    await new Operations(page).openQuotationPage();
    await quotationPage.expectLoaded();
    await quotationPage.searchAndSelectQuotation(approvedQuotationNumber);
    await quotationPage.expectAcceptedQuotation();
    await quotationPage.createJobFromAcceptedQuotation();
    await shipmentRegistrationPage.expectLoaded();

    const docketNumber = await shipmentRegistrationPage.ShipmentRegistrationFromQuotation(
      shipmentRegistrationTestData,
      quotationTestData.grossWeight
    );
    await shipmentRegistrationPage.searchAndSelectDocket(docketNumber);
  });
});
