import { expect, type Dialog, type Locator, type Page, test } from '@playwright/test';

interface PaymentVoucherData {
  costCenter: string;
  bankBook: string;
  amount: string;
  paymentBy: string;
  transactionNumber: string;
  accountName: string;
  tdsOnAmount: string;
  narration: string;
  paymentPurpose: string;
}

const SAVE_MESSAGE = /saved|success|voucher/i;
const MODIFY_MESSAGE = /modified|updated|success|voucher/i;

export class PaymentVoucherPage {
  private readonly page: Page;
  private readonly formTab: Locator;
  private readonly searchTab: Locator;
  private readonly voucherNumber: Locator;
  private readonly costCenter: Locator;
  private readonly bankBook: Locator;
  private readonly amount: Locator;
  private readonly paymentBy: Locator;
  private readonly transactionNumber: Locator;
  private readonly accountName: Locator;
  private readonly tdsOnAmount: Locator;
  private readonly addRowButton: Locator;
  private readonly accountRows: Locator;
  private readonly narration: Locator;
  private readonly saveButton: Locator;
  private readonly searchVoucherNumber: Locator;
  private readonly searchStatus: Locator;
  private readonly searchButton: Locator;
  private readonly searchResultRows: Locator;
  private readonly paymentPurpose: Locator;
  private readonly fetchDueBillsButton: Locator;
  private readonly tradeInvoiceFilter: Locator;
  private readonly modifyButton: Locator;
  private readonly suggestions: Locator;
  private readonly messageToast: Locator;
  private readonly approvalToast: Locator;

  constructor(page: Page) {
    this.page = page;
    this.formTab = page.locator('button[data-bs-target="#pvFormTab"]');
    this.searchTab = page.locator('button[data-bs-target="#pvSearchTab"]');
    this.voucherNumber = page.locator('#PaymentId, #ReceiptId').filter({ visible: true });
    this.costCenter = page.locator('#CostCenter');
    this.bankBook = page.locator('#BankBook');
    this.amount = page.locator('#Amount');
    this.paymentBy = page.locator('#PaymentMode');
    this.transactionNumber = page.locator('#PaymentModeNo');
    this.accountName = page.locator('#AccountName');
    this.tdsOnAmount = page.locator('#TDSOnAmount');
    this.addRowButton = page.locator('#btnAddRow');
    this.accountRows = page.locator('#tblAccountsInfo .tabulator-row');
    this.narration = page.locator('#Narration');
    this.saveButton = page.locator('#Add');
    this.searchVoucherNumber = page.locator('#SearchVoucherNumber');
    this.searchStatus = page.locator('#SearchStatus');
    this.searchButton = page.locator(
      'button[onclick="LoadPaymentInvoiceList()"], button[onclick="LoadReceiptInvoiceList()"]'
    );
    this.searchResultRows = page.locator('#tableInvoice .tabulator-row');
    this.paymentPurpose = page.locator('#PaymentPurpose');
    this.fetchDueBillsButton = page.locator('button[onclick="FetchDueBills()"]');
    this.tradeInvoiceFilter = page.locator('input[placeholder="All bills"]');
    this.modifyButton = page.locator('#Modify');
    this.suggestions = page.locator('.ui-autocomplete:visible li');
    this.messageToast = page.locator('.toast, .toast-success, .alert-success, [role="alert"]');
    this.approvalToast = page.locator('#toast-container .toast-success');
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Payment Voucher page is open', async () => {
      await expect(this.page).toHaveURL(/\/Account\/Payment/i);
      await expect(this.formTab).toBeVisible();
      await expect(this.searchTab).toBeVisible();
    });
  }

  async createPaymentVoucher(data: PaymentVoucherData): Promise<string> {
    return test.step('Create and save a payment voucher', async () => {
      await this.formTab.click();
      await expect(this.formTab).toHaveAttribute('aria-selected', 'true');
      await expect(this.costCenter).toBeEnabled();

      await this.selectOptionByLabel(this.costCenter, data.costCenter);
      await this.selectAutocomplete(this.bankBook, data.bankBook);
      await this.amount.fill(String(data.amount).trim());
      await this.selectOptionByLabel(this.paymentBy, data.paymentBy);
      await this.transactionNumber.fill(String(data.transactionNumber).trim());
      await this.selectAutocomplete(this.accountName, String(data.accountName).trim());
      await this.tdsOnAmount.fill(String(data.tdsOnAmount));

      const rowsBefore = await this.accountRows.count();
      await expect(this.addRowButton).toBeEnabled();
      await this.addRowButton.click();
      await expect(this.accountRows).toHaveCount(rowsBefore + 1, { timeout: 10_000 });

      await this.narration.fill(data.narration);
      await expect(this.saveButton).toBeEnabled();
      let dialogMessage: string | undefined;
      const onDialog = async (dialog: Dialog) => {
        dialogMessage = dialog.message();
        await dialog.accept();
      };
      this.page.on('dialog', onDialog);
      try {
        await this.saveButton.click();
        await expect(this.saveButton).toBeDisabled();
        await expect(this.modifyButton).toBeEnabled();
      } finally {
        this.page.off('dialog', onDialog);
      }
      if (dialogMessage !== undefined) {
        expect(dialogMessage).toMatch(SAVE_MESSAGE);
      }

      await expect(this.voucherNumber).not.toHaveValue('');
      const number = (await this.voucherNumber.inputValue()).trim();
      if (!number) {
        throw new Error('Payment voucher save completed without generating a voucher number.');
      }
      return number;
    });
  }

  async searchAndSelectVoucher(voucherNumber: string, status = 'approve'): Promise<void> {
    await test.step(`Search and open payment voucher ${voucherNumber}`, async () => {
      await this.searchTab.click();
      await expect(this.searchTab).toHaveAttribute('aria-selected', 'true');
      await this.selectAutocomplete(this.searchVoucherNumber, voucherNumber, false);
      await this.searchStatus.selectOption(status);
      await expect(this.searchButton).toBeEnabled();
      await this.searchButton.click();

      const row = this.searchResultRows.filter({
        hasText: new RegExp(this.escapeRegExp(voucherNumber), 'i'),
      });
      await expect(row).toHaveCount(1, { timeout: 15_000 });
      await row.locator('[title="Select Voucher"]').click();

      await expect(this.formTab).toHaveAttribute('aria-selected', 'true');
      await expect(this.voucherNumber).toHaveValue(voucherNumber);
      await expect(this.costCenter).not.toHaveValue('');
      await expect(this.amount).toHaveValue(/\S+/);
      await expect(this.accountRows.first()).toBeVisible({ timeout: 15_000 });
    });
  }

  async expectApprovalDashboardLoaded(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Approval Dashboard' })).toBeVisible();
  }

  async openBankPaymentApprovals(): Promise<void> {
    await test.step('Open Bank Payment approvals', async () => {
      const approvalLink = this.page.getByRole('link', { name: /Bank Payment\s+\d+/i });
      await expect(approvalLink).toBeVisible();
      await approvalLink.click();
      await expect(this.page.getByPlaceholder('Number or party')).toBeVisible();
    });
  }

  async approveVoucher(voucherNumber: string): Promise<string> {
    return test.step(`Approve payment voucher ${voucherNumber}`, async () => {
      const approvalSearch = this.page.getByPlaceholder('Number or party');
      const statusFilter = this.page.locator('select').filter({
        has: this.page.locator('option', { hasText: /^All$/ }),
      });

      await statusFilter.selectOption({ label: 'All' });
      await approvalSearch.fill(voucherNumber);
      await approvalSearch.press('Enter');
      const row = this.page.getByRole('row').filter({
        hasText: new RegExp(this.escapeRegExp(voucherNumber), 'i'),
      });
      await expect(row).toHaveCount(1);
      await row.getByRole('button', { name: 'Review' }).click();

      await this.page.locator('button:visible').filter({ hasText: /Approve/ }).last().click();
      const dialog = this.page.locator('#apModal');
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: /^Approve$/i }).click();
      await expect(dialog).toBeHidden();

      const toast = this.approvalToast.last();
      await expect(toast).toContainText(
        new RegExp(`${this.escapeRegExp(voucherNumber)}\\s+approved`, 'i')
      );
      const message = (await toast.innerText()).trim();
      const approvedNumber = message.match(/\bapproved as\s+(.+?)\.?$/i)?.[1]?.trim()
        ?? (new RegExp(`${this.escapeRegExp(voucherNumber)}\\s+approved`, 'i').test(message)
          ? voucherNumber
          : '');
      if (!approvedNumber) {
        throw new Error(`Could not read the approved payment voucher number from: "${message}"`);
      }

      await statusFilter.selectOption({ label: 'Approved' });
      await approvalSearch.fill(approvedNumber);
      await approvalSearch.press('Enter');
      const approvedRow = this.page.getByRole('row').filter({
        hasText: new RegExp(this.escapeRegExp(approvedNumber), 'i'),
      });
      await expect(approvedRow).toHaveCount(1);
      await expect(approvedRow).toContainText(/Approved/i);
      return approvedNumber;
    });
  }

  async allocateAgainstReference(data: {
    paymentPurpose: string;
    amount: string;
    invoiceNumber?: string;
  }): Promise<void> {
    await test.step('Settle the payment voucher against a purchase invoice', async () => {
      await expect(this.accountRows.first()).toBeVisible({ timeout: 15_000 });
      await this.selectOptionByLabel(this.paymentPurpose, 'None');
      await this.selectOptionByLabel(this.paymentPurpose, data.paymentPurpose);
      if (data.invoiceNumber) {
        await expect(this.tradeInvoiceFilter).toBeVisible();
        await this.tradeInvoiceFilter.fill(data.invoiceNumber);
        await this.tradeInvoiceFilter.press('Tab');
      }
      await expect(this.fetchDueBillsButton).toBeEnabled();
      await this.fetchDueBillsButton.click();

      const billRows = this.page.locator('.tabulator-row:visible, table:visible tbody tr').filter({
        has: this.page.locator('input[type="checkbox"]'),
      });
      await expect(billRows.first()).toBeVisible({ timeout: 15_000 });
      let billRow = billRows.first();
      if (data.invoiceNumber) {
        const matchingRows = billRows.filter({
          hasText: new RegExp(this.escapeRegExp(data.invoiceNumber), 'i'),
        });
        const matchingCount = await matchingRows.count();
        if (matchingCount !== 1) {
          throw new Error(
            `Expected one due-bill invoice matching "${data.invoiceNumber}", but found ${matchingCount}.`
          );
        }
        billRow = matchingRows.first();
      }
      await billRow.getByRole('checkbox').first().check();
      await this.fillPaidAmount(billRow, data.amount);
      await expect(this.modifyButton).toBeEnabled();

      const message = await this.clickAndGetConfirmation(
        this.modifyButton,
        this.messageToast,
        MODIFY_MESSAGE
      );
      expect(message).toMatch(MODIFY_MESSAGE);
    });
  }

  private async fillPaidAmount(billRow: Locator, requested: string): Promise<void> {
    const isTabulatorRow = await billRow.evaluate(row => row.classList.contains('tabulator-row'));
    const grid = isTabulatorRow
      ? billRow.locator('xpath=ancestor::div[contains(@class, "tabulator")][1]')
      : billRow.locator('xpath=ancestor::table[1]');
    const headers = isTabulatorRow
      ? grid.locator('.tabulator-header .tabulator-col')
      : grid.locator('thead th');
    const headerTexts = (await headers.allInnerTexts()).map(text => text.trim());
    const dueColumn = headerTexts.findIndex(text => /due/i.test(text));
    const paidColumn = headerTexts.findIndex(text => /paid|payment amount/i.test(text));
    if (dueColumn === -1 || paidColumn === -1) {
      throw new Error('The due-bill grid must expose Due Amount and Paid/Payment Amount columns.');
    }

    const cells = isTabulatorRow ? billRow.locator('.tabulator-cell') : billRow.locator('td');
    const dueCell = cells.nth(dueColumn);
    const dueInput = dueCell.locator('input:not([type="checkbox"])');
    const dueText = (await dueInput.count()) ? await dueInput.inputValue() : await dueCell.innerText();
    const dueAmount = Number(dueText.replace(/[^\d.-]/g, ''));
    const requestedAmount = Number(requested);
    if (!Number.isFinite(dueAmount) || dueAmount <= 0) {
      throw new Error(`Could not read a positive due amount: "${dueText}".`);
    }
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      throw new Error(`Settlement amount must be positive; received "${requested}".`);
    }

    const paidAmount = (
      Math.min(Math.round(requestedAmount * 100), Math.round(dueAmount * 100)) / 100
    ).toFixed(2);
    const paidInput = cells.nth(paidColumn).locator('input:not([type="checkbox"])');
    await expect(paidInput).toHaveCount(1);
    await paidInput.fill(paidAmount);
    await paidInput.press('Tab');
    await expect(paidInput).toHaveValue(paidAmount);
  }

  private async selectOptionByLabel(select: Locator, label: string): Promise<void> {
    await expect(select).toBeEnabled();
    await expect(select.locator('option', { hasText: label }).first()).toBeAttached();
    await select.selectOption({ label });
  }

  private async selectAutocomplete(field: Locator, value: string, exact = true): Promise<void> {
    const escaped = this.escapeRegExp(value);
    await expect(field).toBeVisible();
    await expect(field).toBeEnabled();
    await field.fill(value);
    const suggestion = this.suggestions.filter({
      hasText: new RegExp(exact ? `^\\s*${escaped}\\s*$` : escaped, 'i'),
    });
    await expect(suggestion.first()).toBeVisible();
    await suggestion.first().click();
    await expect(field).toHaveValue(new RegExp(exact ? `^${escaped}$` : escaped, 'i'));
  }

  private async clickAndGetConfirmation(
    button: Locator,
    toast: Locator,
    expectedMessage: RegExp
  ): Promise<string> {
    let dialogMessage: string | undefined;
    const onDialog = async (dialog: Dialog) => {
      dialogMessage = dialog.message();
      await dialog.accept();
    };
    const matchingToast = toast.filter({ visible: true, hasText: expectedMessage });
    this.page.on('dialog', onDialog);
    try {
      await button.click();
      await expect.poll(async () => {
        if (dialogMessage !== undefined) {
          return dialogMessage;
        }
        if (await matchingToast.last().isVisible()) {
          return (await matchingToast.last().innerText()).trim();
        }
        return '';
      }, { timeout: 15_000 }).toMatch(expectedMessage);
      return dialogMessage?.trim() ?? (await matchingToast.last().innerText()).trim();
    } finally {
      this.page.off('dialog', onDialog);
    }
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
