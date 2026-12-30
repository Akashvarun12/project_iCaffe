import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { AdminPage } from '../pages/Admin/AdminPage';
import { ApprovalSystemPage } from '../pages/Admin/ApprovalSystemPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { PurchaseInvoicePage } from '../pages/Accounting/PurchaseInvoice';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import TradeInvoiceTestData from '../test-data/TradeInvoiceTestData.json';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';


// Test 1 and Test 2 are linked: they run in order and share these values.
test.describe.configure({ mode: 'serial' });

test.describe('Trade Invoice end-to-end flow', () => {
  test.setTimeout(360_000);

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;

  let voucherNumber = '';
  let approvedVoucherNumber = '';
  let totalAmount = '';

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
        if (await page.locator('.user-name').isVisible()) await loginPage.logout();
      } finally {
        await context.close();
      }
    }
  });

  test('TC1: Create a Trade Invoice', async () => {
    await new AccountingPage(page).openTradeInvoicePage();
    const invoicePage = new PurchaseInvoicePage(page);
    await invoicePage.expectLoaded();

    const result = await invoicePage.createTradeInvoice(TradeInvoiceTestData);
    voucherNumber = result.voucherNumber;
    totalAmount = result.totalAmount;
    expect(voucherNumber, 'voucher no generated').not.toBe('');
    console.log(`TC1 voucher=${voucherNumber} total=${totalAmount}`);
  });

  test('TC2: Approve the invoice and reopen it', async () => {
    expect(voucherNumber, 'TC1 must have generated a voucher number').not.toBe('');

    // Admin > Approval System > Purchase Booking > approve -> new voucher no
    await new AdminPage(page).openApprovalSystem();
    const approvalPage = new ApprovalSystemPage(page);
    await approvalPage.expectLoaded();
    await approvalPage.openPurchaseBookingMaster();
    const purchaseBookingRow = await approvalPage.searchPurchaseBooking(voucherNumber);
    await approvalPage.openReview(purchaseBookingRow);
    approvedVoucherNumber = await approvalPage.approvePurchaseBooking(purchaseBookingRow);
    expect(approvedVoucherNumber).not.toBe(voucherNumber);
    console.log(`TC2 approved voucher=${approvedVoucherNumber}`);

    // Reopen Trade Invoice > Search tab > voucher no > Search > Select
    await new AccountingPage(page).openTradeInvoicePage();
    const invoicePage = new PurchaseInvoicePage(page);
    await invoicePage.expectLoaded();
    await invoicePage.searchAndSelectInvoice(approvedVoucherNumber, TradeInvoiceTestData.vendorInvoiceNumber);
  });
});