import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { NonTradeInvoicePage } from '../pages/Accounting/NonTradeInvoice';
import { PurchaseInvoicePage } from '../pages/Accounting/PurchaseInvoice';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import NonTradeInvoiceTestData from '../test-data/NonTradeInvoiceTestData.json';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';

test.describe.configure({ mode: 'serial' });

test.describe('Non-Trade Invoice end-to-end flow', () => {
  test.setTimeout(360_000);

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let voucherNumber = '';
  let approvedVoucherNumber = '';
  let vendorInvoiceNumber = '';

  test.beforeAll(async ({ browser }) => {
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

  test.afterAll(async () => {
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

  test('TC1: Create a Non-Trade Invoice', async () => {
    await new AccountingPage(page).openNonTradeInvoicePage();
    const invoicePage = new NonTradeInvoicePage(page);
    await invoicePage.expectLoaded();

    vendorInvoiceNumber = `${NonTradeInvoiceTestData.vendorInvoiceNumber}-${Date.now()}`;
    const result = await invoicePage.createNonTradeInvoice({
      ...NonTradeInvoiceTestData,
      vendorInvoiceNumber,
    });
    voucherNumber = result.voucherNumber;
    expect(voucherNumber, 'voucher no generated').not.toBe('');
    console.log(`TC1 voucher=${voucherNumber} vendorInvoice=${vendorInvoiceNumber} total=${result.totalAmount}`);
  });

  test('TC2: Approve the Non-Trade Invoice', async () => {
    expect(voucherNumber, 'TC1 must have generated a voucher number').not.toBe('');

    await new AdminPage(page).openApprovalSystem();
    const approvalPage = new ApprovalSystemPage(page);
    await approvalPage.expectLoaded();
    await approvalPage.openPurchaseBookingMaster();
    const purchaseBookingRow = await approvalPage.searchPurchaseBooking(voucherNumber);
    await approvalPage.openReview(purchaseBookingRow);
    approvedVoucherNumber = await approvalPage.approvePurchaseBooking(purchaseBookingRow);
    expect(approvedVoucherNumber).not.toBe(voucherNumber);
    console.log(`TC2 approved voucher=${approvedVoucherNumber}`);
  });

  test('TC3: Reopen the approved voucher in the Trade Invoice page', async () => {
    expect(approvedVoucherNumber, 'TC2 must have generated an approved voucher number').not.toBe('');

    await new AccountingPage(page).openNonTradeInvoicePage();
    const invoicePage = new NonTradeInvoicePage(page);
    await invoicePage.expectLoaded();
    await invoicePage.searchAndSelectInvoice(
      approvedVoucherNumber,
      vendorInvoiceNumber
    );
  });
});