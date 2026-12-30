import { test, type BrowserContext, type Page } from '@playwright/test';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { InvoicePage } from '../pages/Operation/SalesInvoicePage';
import { Operations } from '../pages/Operation/operationsMenu';
import { QuotationPage } from '../pages/Operation/QuotationPage';
import { ShipmentRegistrationPage } from '../pages/Operation/ShipmentRegistrationPage';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import partyTestData from '../test-data/orbisonePartyTestData.json';
import quotationTestData from '../test-data/quotationTestData.json';
import shipmentRegistrationTestData from '../test-data/shipmentRegistrationTestData.json';

test.describe('Sales Invoice Approval', () => {
  test.describe.configure({ mode: 'serial', timeout: 240_000 });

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

  test('Create invoice from generated shipment docket, approve it, and reopen the approved invoice', async () => {
    const operations = new Operations(page);
    await operations.openQuotationPage();

    const quotationPage = new QuotationPage(page);
    await quotationPage.expectLoaded();
    await quotationPage.createQuotation(quotationTestData, partyTestData.name);
    const quotationNumber = await quotationPage.getQuotationNumber();
    await quotationPage.searchAndSelectQuotation(quotationNumber);
    await quotationPage.markAcceptedAndVerify();

    const adminPage = new AdminPage(page);
    await adminPage.openApprovalSystem();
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

    await operations.openSalesInvoicePage();
    const invoicePage = new InvoicePage(page);
    await invoicePage.expectLoaded();
    const invoiceNumber = await invoicePage.createInvoiceFromDocket(
      docketNumber,
      quotationTestData.partyType
    );

    await adminPage.openApprovalSystem();
    await approvalSystemPage.expectLoaded();
    await approvalSystemPage.openSalesInvoiceMaster();
    const invoiceRow = await approvalSystemPage.searchSalesInvoice(invoiceNumber);
    await approvalSystemPage.openReview(invoiceRow);
    const approvedInvoiceNumber = await approvalSystemPage.approveSalesInvoice(invoiceRow);
    await approvalSystemPage.verifyApprovedSalesInvoice(approvedInvoiceNumber);

    await operations.openSalesInvoicePage();
    await invoicePage.expectLoaded();
    await invoicePage.searchAndSelectInvoice(
      approvedInvoiceNumber,
      docketNumber
    );
  });



  
});