import { expect, type Dialog, type Locator, type Page, test } from '@playwright/test';

type ReceiptVoucherData = typeof import('../../test-data/receiptVoucherTestData.json');

const SAVE_MESSAGE = /saved|success|voucher/i;
const MODIFY_MESSAGE = /modified|updated|success|voucher/i;

export class ReceiptVoucherPage {
  private readonly page: Page;

  // Tabs
  private readonly formTab: Locator;
  private readonly searchTab: Locator;

  // Receipt form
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

  // Search tab
  private readonly searchVoucherNumber: Locator;
  private readonly searchStatus: Locator;
  private readonly searchButton: Locator;
  private readonly searchResultRows: Locator;

  // Settlement
  private readonly paymentPurpose: Locator;
  private readonly fetchDueBillsButton: Locator;
  private readonly modifyButton: Locator;

  // Shared
  private readonly suggestions: Locator;
  private readonly messageToast: Locator;
  private readonly approvalToast: Locator;

  constructor(page: Page) {
    this.page = page;

    this.formTab = page.locator('button[data-bs-target="#pvFormTab"]');
    this.searchTab = page.locator('button[data-bs-target="#pvSearchTab"]');

    this.voucherNumber = page.locator('#ReceiptId');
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
    this.searchButton = page.locator('button[onclick="LoadReceiptInvoiceList()"]');
    this.searchResultRows = page.locator('#tableInvoice .tabulator-row');

    this.paymentPurpose = page.locator('#PaymentPurpose');
    this.fetchDueBillsButton = page.locator('button[onclick="FetchDueBills()"]');
    this.modifyButton = page.locator('#Modify');

    this.suggestions = page.locator('.ui-autocomplete:visible li');
    this.messageToast = page.locator('.toast, .toast-success, .alert-success, [role="alert"]');
    this.approvalToast = page.locator('#toast-container .toast-success');
  }

  // ---------------------------------------------------------------------------
  // Page state
  // ---------------------------------------------------------------------------

  async expectLoaded(): Promise<void> {
    await test.step('Verify Receipt Voucher page is open', async () => {
      await expect(this.page).toHaveURL(/\/Account\/Receipt/i);
      await expect(this.formTab).toBeVisible();
      await expect(this.searchTab).toBeVisible();
    });
  }

  /** Wait for Receipt tab -> click -> wait until the form (Cost Center) is ready. */
  private async openFormTab(): Promise<void> {
    await expect(this.formTab).toBeEnabled();
    await this.formTab.click();
    await expect(this.formTab).toHaveAttribute('aria-selected', 'true');
    await expect(this.costCenter).toBeEnabled();
  }

  // ---------------------------------------------------------------------------
  // Create
  // ---------------------------------------------------------------------------

  async createReceiptVoucher(data: ReceiptVoucherData): Promise<string> {
    return test.step('Create and save a receipt voucher', async () => {
      await test.step('Open Receipt tab', async () => {
        await this.openFormTab();
      });

      await test.step('Fill receipt details', async () => {
        await this.selectOptionByLabel(this.costCenter, data.costCenter);
        await this.selectAutocomplete(this.bankBook, data.bankBook);
        await this.amount.fill(String(data.amount).trim());
        await this.selectOptionByLabel(this.paymentBy, data.paymentBy);
        await this.transactionNumber.fill(String(data.transactionNumber).trim());
      });

      await test.step('Add account row', async () => {
        await this.selectAutocomplete(this.accountName, String(data.accountName).trim());
        await this.tdsOnAmount.fill(String(data.tdsOnAmount));
        await this.addAccountRow();
      });

      return this.saveVoucher(data.narration);
    });
  }

  private async addAccountRow(): Promise<void> {
    await expect(this.accountName).toBeVisible();
    await expect(this.accountName).not.toHaveValue('');
    await expect(this.tdsOnAmount).toBeVisible();
    await expect(this.addRowButton).toBeVisible();
    await expect(this.addRowButton).toBeEnabled();
    await expect(this.page.locator('#global-loader.active')).toHaveCount(0);
    const rowsBefore = await this.accountRows.count();

    // A dialog after "Add" means validation failed.
    const dialogMessages: string[] = [];
    const onDialog = async (dialog: Dialog) => {
      dialogMessages.push(dialog.message());
      await dialog.accept();
    };
    this.page.on('dialog', onDialog);

    try {
      await expect(this.addRowButton).toBeVisible();
      await this.page.waitForTimeout(2_000);
      await this.addRowButton.click();
      await expect(this.accountRows).toHaveCount(rowsBefore + 1, { timeout: 10_000 });
    } catch (error) {
      if (dialogMessages.length > 0) {
        throw new Error(`Could not add the receipt account row: "${dialogMessages.join('; ')}".`);
      }
      throw error;
    } finally {
      this.page.off('dialog', onDialog);
    }
  }

  private async saveVoucher(narration: string): Promise<string> {
    return test.step('Save voucher', async () => {
      await this.narration.fill(narration);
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
      const voucherNumber = (await this.voucherNumber.inputValue()).trim();
      if (!voucherNumber) {
        throw new Error('Receipt voucher save completed without generating a voucher number.');
      }
      return voucherNumber;
    });
  }

  // ---------------------------------------------------------------------------
  // Search / reopen
  // ---------------------------------------------------------------------------

  async searchAndSelectVoucher(voucherNumber: string, status = 'approve'): Promise<void> {
    await test.step(`Search and open receipt voucher ${voucherNumber}`, async () => {
      await expect(this.searchTab).toBeVisible();
      await expect(this.page.locator('#global-loader.active')).toHaveCount(0);
      await expect(this.searchTab).toBeEnabled();
      await this.searchTab.click();
      await expect(this.searchTab).toHaveAttribute('aria-selected', 'true');

      await expect(this.searchVoucherNumber).toBeVisible();
      await expect(this.searchVoucherNumber).toBeEnabled();
      await this.selectAutocomplete(this.searchVoucherNumber, voucherNumber, false);
      await this.searchStatus.selectOption(status);

      await expect(this.searchButton).toBeEnabled();
      await expect(this.page.locator('#global-loader.active')).toHaveCount(0);
      await this.searchButton.click();

      const voucherRow = this.searchResultRows.filter({
        hasText: new RegExp(this.escapeRegExp(voucherNumber), 'i'),
      });
      await expect(voucherRow).toHaveCount(1, { timeout: 15_000 });
      const selectVoucherButton = voucherRow.locator('[title="Select Voucher"]');
      await expect(selectVoucherButton).toBeVisible();
      await expect(selectVoucherButton).toBeEnabled();
      await selectVoucherButton.click();

      await expect(this.formTab).toBeVisible();
      await expect(this.formTab).toHaveAttribute('aria-selected', 'true');
      await expect(this.costCenter).toBeEnabled();
      await expect(this.voucherNumber).toHaveValue(voucherNumber);
      await expect(this.page.locator('#global-loader.active')).toHaveCount(0, { timeout: 15_000 });
      await expect(this.costCenter).not.toHaveValue('');
      await expect(this.amount).toHaveValue(/\S+/);
      await expect(this.accountRows.first()).toBeVisible();
    });
  }

  // ---------------------------------------------------------------------------
  // Approval dashboard (call AdminPage.openApprovalSystem() first)
  // ---------------------------------------------------------------------------

  async expectApprovalDashboardLoaded(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Approval Dashboard' })).toBeVisible();
  }

  async openBankReceiptApprovals(): Promise<void> {
    await test.step('Open Bank Receipt approvals', async () => {
      const bankReceiptLink = this.page.getByRole('link', { name: /Bank Receipt\s+\d+/i });
      await expect(bankReceiptLink).toBeVisible();
      await bankReceiptLink.click();
      await expect(this.page.getByPlaceholder('Number or party')).toBeVisible();
    });
  }

  /** Approves the voucher and returns the (possibly new) approved voucher number. */
  async approveVoucher(voucherNumber: string): Promise<string> {
    return test.step(`Approve receipt voucher ${voucherNumber}`, async () => {
      const approvalSearch = this.page.getByPlaceholder('Number or party');
      const statusFilter = this.page.locator('select').filter({
        has: this.page.locator('option', { hasText: /^All$/ }),
      });

      await statusFilter.selectOption({ label: 'All' });
      await approvalSearch.fill(voucherNumber);
      await approvalSearch.press('Enter');

      const approvalRow = this.page.getByRole('row').filter({
        hasText: new RegExp(this.escapeRegExp(voucherNumber), 'i'),
      });
      await expect(approvalRow).toHaveCount(1);
      await approvalRow.getByRole('button', { name: 'Review' }).click();

      await this.page.locator('button:visible').filter({ hasText: /Approve/ }).last().click();
      const approvalDialog = this.page.locator('#apModal');
      await expect(approvalDialog).toBeVisible();
      await approvalDialog.getByRole('button', { name: /^Approve$/i }).click();
      await expect(approvalDialog).toBeHidden();

      const toast = this.approvalToast.last();
      await expect(toast).toContainText(
        new RegExp(`${this.escapeRegExp(voucherNumber)}\\s+approved`, 'i')
      );
      const approvedNumber = this.parseApprovedVoucherNumber((await toast.innerText()).trim(), voucherNumber);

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

  private parseApprovedVoucherNumber(message: string, originalNumber: string): string {
    // "RV/001 approved as RV/A/001."  -> new number
    const newNumber = message.match(/\bapproved as\s+(.+?)\.?$/i)?.[1]?.trim();
    if (newNumber) {
      return newNumber;
    }
    // "RV/A/001 approved."            -> number unchanged (re-approval)
    if (new RegExp(`${this.escapeRegExp(originalNumber)}\\s+approved`, 'i').test(message)) {
      return originalNumber;
    }
    throw new Error(`Could not read the approved receipt voucher number from: "${message}"`);
  }

  // ---------------------------------------------------------------------------
  // Settlement against an invoice
  // ---------------------------------------------------------------------------

  async allocateAgainstReference(data: {
    paymentPurpose: string;
    amount: string;
    invoiceNumber: string;
  }): Promise<void> {
    await test.step('Allocate the approved receipt against an invoice', async () => {
      await test.step('Fetch due bills', async () => {
        await expect(this.paymentPurpose).toBeVisible();
        await expect(this.paymentPurpose.locator('option:checked')).toHaveText('On Account');
        await this.selectOptionByLabel(this.paymentPurpose, data.paymentPurpose);
        await expect(this.paymentPurpose.locator('option:checked')).toHaveText(data.paymentPurpose);
        await expect(this.fetchDueBillsButton).toBeEnabled();
        await this.fetchDueBillsButton.click();
      });

      const billRows = this.page.locator('.tabulator-row:visible, table:visible tbody tr').filter({
        has: this.page.locator('input[type="checkbox"]'),
      });
      await expect(billRows.first(), 'Wait for the fetched due-bill grid to load.')
        .toBeVisible({ timeout: 15_000 });
      const matchingBillRows = data.invoiceNumber
        ? billRows.filter({
          hasText: new RegExp(this.escapeRegExp(data.invoiceNumber), 'i'),
        })
        : billRows;
      if (data.invoiceNumber) {
        const matchingBillCount = await matchingBillRows.count();
        if (matchingBillCount !== 1) {
          throw new Error(
            `Expected one due-bill invoice matching "${data.invoiceNumber}", but found ${matchingBillCount}.`
          );
        }
      }
      const billRow = matchingBillRows.first();

      await test.step('Select the invoice', async () => {
        const selectCheckbox = billRow.getByRole('checkbox').first();
        await expect(selectCheckbox).toBeVisible();
        await selectCheckbox.check();
      });

      await test.step('Enter paid amount', async () => {
        await this.fillPaidAmount(billRow, data.amount);
      });

      await test.step('Modify voucher', async () => {
        await expect(this.modifyButton).toBeEnabled();
        const message = await this.clickAndGetConfirmation(
          this.modifyButton,
          this.messageToast,
          MODIFY_MESSAGE
        );
        expect(message).toMatch(MODIFY_MESSAGE);
      });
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
    const dueAmountColumn = headerTexts.findIndex(text => /due/i.test(text));
    const paidAmountColumn = headerTexts.findIndex(text => /paid|receipt amount/i.test(text));
    if (dueAmountColumn === -1 || paidAmountColumn === -1) {
      throw new Error('The fetched due-bill grid must expose Due Amount and Paid Amount columns.');
    }

    const cells = isTabulatorRow ? billRow.locator('.tabulator-cell') : billRow.locator('td');
    const dueAmountCell = cells.nth(dueAmountColumn);
    const dueAmountInput = dueAmountCell.locator('input:not([type="checkbox"])');
    const dueAmountText = (await dueAmountInput.count())
      ? await dueAmountInput.inputValue()
      : await dueAmountCell.innerText();

    const dueAmount = Number(dueAmountText.replace(/[^\d.-]/g, ''));
    const requestedAmount = Number(requested);
    if (!Number.isFinite(dueAmount) || dueAmount <= 0) {
      throw new Error(`Could not read the due amount: "${dueAmountText}".`);
    }
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      throw new Error(`Settlement amount must be positive; received "${requested}".`);
    }

    // Never pay more than what is due.
    const paidAmountText = (
      Math.min(Math.round(requestedAmount * 100), Math.round(dueAmount * 100)) / 100
    ).toFixed(2);

    const paidAmountInput = cells.nth(paidAmountColumn).locator('input:not([type="checkbox"])');
    await expect(paidAmountInput, 'The selected bill must expose an editable Paid Amount field.')
      .toHaveCount(1);
    await paidAmountInput.fill(paidAmountText);
    await paidAmountInput.press('Tab');
    await expect(paidAmountInput).toHaveValue(paidAmountText);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /** Wait until the <option> is loaded (AJAX-populated dropdowns), then select it. */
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

  /**
   * Clicks a button and returns the confirmation text, whether the app shows it
   * as a browser dialog or as a toast. Listeners are registered BEFORE the click
   * so the message is never missed.
   */
  private async clickAndGetConfirmation(
    button: Locator,
    toast: Locator,
    expectedMessage: RegExp,
    timeout = 15_000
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
      }, { timeout }).toMatch(expectedMessage);

      if (dialogMessage !== undefined) {
        return dialogMessage.trim();
      }
      return (await matchingToast.last().innerText()).trim();
    } finally {
      this.page.off('dialog', onDialog);
    }
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}