import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { AccountingPage } from '../pages/Accounting/AccountingPage';
import { AdminPage } from '../pages/Admin/AdminPage';
import { PaymentVoucherPage } from '../pages/Accounting/PaymentVoucherPage';
import { DivisionSelectionPage } from '../pages/DivisionSelection';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import paymentVoucherData from '../test-data/paymentVoucherTestData.json';

function validatePaymentVoucherData(): void {
  const amount = String(paymentVoucherData.amount).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
    throw new Error('Set a positive payment amount in test-data/paymentVoucherTestData.json before running this live test.');
  }
  if (!String(paymentVoucherData.accountName).trim()) {
    throw new Error('Set accountName in test-data/paymentVoucherTestData.json before running this live test.');
  }
}

test.describe('Payment Voucher Creation, Approval and Trade Invoice Settlement', () => {
  test.describe.configure({ mode: 'serial' });
  test.setTimeout(360_000);

  let context: BrowserContext;
  let page: Page;
  let loginPage: OrbisOneLoginPage;
  let paymentVoucherPage: PaymentVoucherPage;
  let createdVoucherNumber = '';
  let approvedVoucherNumber = '';

  test.beforeAll(async ({ browser }) => {
    validatePaymentVoucherData();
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

  test('TC-01 - Create a payment voucher', async () => {
    await new AccountingPage(page).openPaymentVoucherPage();
    paymentVoucherPage = new PaymentVoucherPage(page);
    await paymentVoucherPage.expectLoaded();
    createdVoucherNumber = await paymentVoucherPage.createPaymentVoucher(paymentVoucherData);
    expect(createdVoucherNumber).not.toBe('');
  });

  test('TC-02 - Approve the payment voucher and reopen it', async () => {
    if (!createdVoucherNumber) {
      throw new Error('The payment voucher number was not captured in TC-01.');
    }

    await new AdminPage(page).openApprovalSystem();
    await paymentVoucherPage.expectApprovalDashboardLoaded();
    await paymentVoucherPage.openBankPaymentApprovals();
    approvedVoucherNumber = await paymentVoucherPage.approveVoucher(createdVoucherNumber);

    await new AccountingPage(page).openPaymentVoucherPage();
    await paymentVoucherPage.expectLoaded();
    await paymentVoucherPage.searchAndSelectVoucher(approvedVoucherNumber);
    await expect(page.locator('#PaymentId, #ReceiptId').filter({ visible: true }))
      .toHaveValue(approvedVoucherNumber);
  });

  test('TC-03 - Settle the approved payment voucher against the top due invoice', async () => {
    if (!approvedVoucherNumber) {
      throw new Error('The approved payment voucher number was not captured in TC-02.');
    }

    await new AccountingPage(page).openPaymentVoucherPage();
    await paymentVoucherPage.expectLoaded();
    await paymentVoucherPage.searchAndSelectVoucher(approvedVoucherNumber);
    await paymentVoucherPage.allocateAgainstReference({
      paymentPurpose: paymentVoucherData.paymentPurpose,
      amount: String(paymentVoucherData.amount).trim(),
    });
  });

  test('TC-04 - Re-approve the settled payment voucher', async () => {
    if (!approvedVoucherNumber) {
      throw new Error('The approved payment voucher number was not captured in TC-02.');
    }

    await new AdminPage(page).openApprovalSystem();
    await paymentVoucherPage.expectApprovalDashboardLoaded();
    await paymentVoucherPage.openBankPaymentApprovals();
    approvedVoucherNumber = await paymentVoucherPage.approveVoucher(approvedVoucherNumber);
    expect(approvedVoucherNumber).not.toBe('');
  });
});
