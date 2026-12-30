import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { AdminPage } from '../pages/Admin/AdminPage';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { ReceiptVoucherPage } from '../pages/Accounting/ReceiptVoucherPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import receiptVoucherData from '../test-data/receiptVoucherTestData.json';

function validateReceiptVoucherData(): void {
  const amount = String(receiptVoucherData.amount).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
    throw new Error('Set a positive receipt amount in test-data/receiptVoucherTestData.json before running this live test.');
  }
  if (!String(receiptVoucherData.accountName).trim()) {
    throw new Error('Set accountName in test-data/receiptVoucherTestData.json before running this live test.');
  }
}

test.describe('Receipt Voucher Creation, Approval and Settlement', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let accountingPage: AccountingPage;
  let receiptVoucherPage: ReceiptVoucherPage;

  // Shared across the serial tests
  let createdVoucherNumber = '';
  let approvedVoucherNumber = '';

  test.beforeEach(async ({ browser }) => {
    validateReceiptVoucherData();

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

    accountingPage = new AccountingPage(page);
    await accountingPage.openReceiptVoucherPage();
    receiptVoucherPage = new ReceiptVoucherPage(page);
    await receiptVoucherPage.expectLoaded();
  });

  test.afterEach(async () => {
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

  test('TC-01 - Create a receipt voucher', async () => {
    createdVoucherNumber = await receiptVoucherPage.createReceiptVoucher(receiptVoucherData);
    expect(createdVoucherNumber).not.toBe('');
  });

  test('TC-02 - Approve the created receipt voucher', async () => {
    if (!createdVoucherNumber) {
      throw new Error('The receipt voucher number was not captured in TC-01.');
    }

    await new AdminPage(page).openApprovalSystem();
    await receiptVoucherPage.expectApprovalDashboardLoaded();
    await receiptVoucherPage.openBankReceiptApprovals();

    approvedVoucherNumber = await receiptVoucherPage.approveVoucher(createdVoucherNumber);
    expect(approvedVoucherNumber).not.toBe('');
  });

  test('TC-03 - Settle the approved receipt voucher against an invoice', async () => {
    if (!approvedVoucherNumber) {
      throw new Error('The approved receipt voucher number was not captured in TC-02.');
    }

    await receiptVoucherPage.searchAndSelectVoucher(approvedVoucherNumber);
    await receiptVoucherPage.allocateAgainstReference({
      paymentPurpose: receiptVoucherData.paymentPurpose,
      amount: String(receiptVoucherData.amount).trim(),
      invoiceNumber: String(receiptVoucherData.invoiceNumber).trim(),
    });
  });

  test('TC-04 - Re-approve the settled receipt voucher', async () => {
    if (!approvedVoucherNumber) {
      throw new Error('The approved receipt voucher number was not captured in TC-02.');
    }

    await new AdminPage(page).openApprovalSystem();
    await receiptVoucherPage.expectApprovalDashboardLoaded();
    await receiptVoucherPage.openBankReceiptApprovals();

    approvedVoucherNumber = await receiptVoucherPage.approveVoucher(approvedVoucherNumber);
    expect(approvedVoucherNumber).not.toBe('');
  });
});