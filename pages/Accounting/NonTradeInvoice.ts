import { expect, type Dialog, type Locator, type Page, test } from '@playwright/test';

export interface NonTradeInvoiceData {
  costCenter: string;
  vendor: string;
  vendorInvoiceNumber: string;
  item: string;
  quantity: string;
  rate: string;
  narration: string;
}

const ERROR_TEXT = /required|mandatory|invalid|please (enter|select|fill)|error|fail|already|mismatch|cannot|not allowed|exceed/i;

export class NonTradeInvoicePage {
  private readonly page: Page;
  private readonly formTab: Locator;
  private readonly searchTab: Locator;
  private readonly costCenter: Locator;
  private readonly vendor: Locator;
  private readonly vendorInvoiceNumber: Locator;
  private readonly invoiceAmount: Locator;
  private readonly item: Locator;
  private readonly expenseAccount: Locator;
  private readonly quantity: Locator;
  private readonly rate: Locator;
  private readonly insertButton: Locator;
  private readonly lineCostCenter: Locator;
  private readonly lineNarration: Locator;
  private readonly narration: Locator;
  private readonly addButton: Locator;
  private readonly voucherNumber: Locator;
  private readonly suggestions: Locator;
  private readonly popup: Locator;
  private readonly dialogMessages: string[] = [];
  private readonly searchRows: Locator;
  private readonly modifyButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.formTab = page.locator('#invoiceMainTabs button[data-bs-target="#invoiceFormTab"]');
    this.searchTab = page.locator('#invoiceMainTabs').getByRole('tab', { name: /Search\s*\/\s*Register/i });
    this.costCenter = page.locator('#HeaderCostCenter');
    this.vendor = page.locator('#PartyName');
    this.vendorInvoiceNumber = page.locator('#InvoiceNo');
    this.invoiceAmount = page.locator('#InvoiceAmount');
    this.item = page.locator('#ItemName');
    this.expenseAccount = page.locator('#ExpenseAccountName');
    this.quantity = page.locator('#Quantity');
    this.rate = page.locator('#Rate');
    this.insertButton = page.locator('#itemInsert');
    this.lineCostCenter = page.locator('#LineCostCenter');
    this.lineNarration = page.locator('#LineNarration');
    this.narration = page.locator('#Narration');
    this.addButton = page.locator('#Add');
    this.voucherNumber = page.locator('#ReceiptId, #SearchVoucherNumber').filter({ visible: true });
    this.suggestions = page.locator(
      '.ui-autocomplete:visible li, ul.ui-menu:visible li, [role="listbox"]:visible li, ' +
      '[role="listbox"]:visible [role="option"], .autocomplete-items:visible div, .dropdown-menu.show li'
    );
    this.popup = page
      .locator('.swal2-popup, .modal.show, [role="alertdialog"]')
      .filter({ visible: true })
      .last();
    this.searchRows = page.getByRole('row');
    this.modifyButton = page.locator('#Modify');

    page.on('dialog', async (dialog: Dialog) => {
      this.dialogMessages.push(dialog.message());
      await dialog.accept();
    });
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Non-Trade Invoice page is open', async () => {
      await expect(this.page).toHaveURL(/\/Account\/NonTrade\/NonTrade/i);
      await expect(this.page.getByRole('heading', { name: /Non Trade Invoice Entry/i })).toBeVisible();
      await expect(this.formTab).toBeVisible();
      await expect(this.searchTab).toBeVisible();
    });
  }

  async createNonTradeInvoice(
    data: NonTradeInvoiceData
  ): Promise<{ voucherNumber: string; totalAmount: string }> {
    return test.step('Create and save a Non-Trade Invoice', async () => {
      await this.formTab.click();
      await expect(this.formTab).toHaveAttribute('aria-selected', 'true');

      await expect(this.costCenter).toBeVisible();
      await expect(this.costCenter.locator('option')).not.toHaveCount(1);
      await this.costCenter.selectOption({ label: data.costCenter });

      await this.selectAutocomplete(this.vendor, data.vendor);
      await this.clickOkOnPopup(5_000);
      await this.vendorInvoiceNumber.fill(data.vendorInvoiceNumber);
      await this.page.waitForLoadState('networkidle');
      await this.clickOkOnPopup(1_500);

      await this.selectAutocomplete(this.item, data.item);
      await this.item.press('Tab');
      await expect(this.expenseAccount).toHaveValue(/\S+/, { timeout: 15_000 });
      await this.quantity.fill(data.quantity);
      await this.rate.fill(data.rate);
      await this.selectDropdownOption(this.lineCostCenter, data.costCenter);
      await this.lineNarration.fill(data.narration);
      await this.insertButton.click();
      await expect(this.page.getByText('No Item Added')).toBeHidden();

      const totalAmount = await this.readGrandTotal();
      await this.invoiceAmount.fill(totalAmount);
      await expect(this.invoiceAmount).toHaveValue(new RegExp(`^${this.escapeRegExp(totalAmount)}$`));
      await this.narration.fill(data.narration);

      this.dialogMessages.length = 0;
      await this.addButton.click();
      await this.assertNoValidationError();

      await expect(this.voucherNumber).not.toHaveValue('', { timeout: 30_000 });
      const voucherNumber = (await this.voucherNumber.inputValue()).trim();
      if (!voucherNumber) {
        throw new Error('Non-Trade Invoice save completed without generating a voucher number.');
      }
      return { voucherNumber, totalAmount };
    });
  }

  async searchAndSelectInvoice(voucherNumber: string, expectedVendorInvoiceNo: string): Promise<void> {
    await test.step(`Search and reopen Non-Trade Invoice ${voucherNumber}`, async () => {
      await expect(this.searchTab).toBeVisible();
      await expect(this.searchTab).toBeEnabled();
      await this.searchTab.click();
      await expect(this.searchTab).toHaveAttribute('aria-selected', 'true');
      const searchPanel = this.page.getByRole('tabpanel').filter({ visible: true });
      const searchVoucherType = searchPanel.getByRole('combobox').first();
      const searchVoucherNumber = searchPanel.getByRole('textbox').nth(2);
      const searchButton = searchPanel.getByRole('button', { name: /Search/i });
      await expect(searchVoucherType).toBeVisible();
      await searchVoucherType.selectOption({ label: 'Non Trade' });
      await this.selectAutocomplete(searchVoucherNumber, voucherNumber);
      await expect(searchButton).toBeEnabled();
      await searchButton.click();

      const invoiceRow = this.searchRows.filter({
        hasText: new RegExp(`^.*${this.escapeRegExp(voucherNumber)}.*$`, 'i'),
      }).last();
      await expect(invoiceRow).toBeVisible();
      await expect(invoiceRow).toContainText(/Approved/i);
      await invoiceRow.click();

      await this.formTab.click();
      await expect(this.formTab).toHaveAttribute('aria-selected', 'true');
      await expect(this.page.locator('#ReceiptId')).toHaveValue(voucherNumber);
      await expect(this.vendorInvoiceNumber).toHaveValue(expectedVendorInvoiceNo);
    });
  }

  private async selectDropdownOption(select: Locator, text: string): Promise<void> {
    const options = await select.locator('option').evaluateAll((elements: Element[]) =>
      elements.map(element => ({
        value: (element as HTMLOptionElement).value,
        label: (element.textContent ?? '').trim(),
      }))
    );
    const wanted = text.trim().toLowerCase();
    const option = options.find(item => item.label.toLowerCase() === wanted)
      ?? options.find(item => item.label.toLowerCase().includes(wanted));
    if (!option) {
      throw new Error(`Option "${text}" not found. Available: ${options.map(item => item.label).join(', ')}`);
    }
    await select.selectOption({ value: option.value });
  }

  private async selectAutocomplete(field: Locator, value: string): Promise<void> {
    const expectedValue = new RegExp(this.escapeRegExp(value), 'i');
    await expect(field).toBeVisible();
    await expect(field).toBeEnabled();
    await field.fill(value);

    const suggestion = this.suggestions.filter({ hasText: expectedValue }).first();
    await expect(suggestion).toBeVisible();
    await suggestion.click();
    await expect(field).toHaveValue(expectedValue);
  }

  private async clickOkOnPopup(timeout: number): Promise<void> {
    const visible = await this.popup.waitFor({ state: 'visible', timeout })
      .then(() => true, () => false);
    if (!visible) return;

    await this.popup.getByRole('button', { name: /^(OK|Yes|Continue)$/i }).last().click();
    await this.popup.waitFor({ state: 'hidden' });
  }

  private async assertNoValidationError(): Promise<void> {
    const popupVisible = await this.popup.waitFor({ state: 'visible', timeout: 8_000 })
      .then(() => true, () => false);
    const popupText = popupVisible ? (await this.popup.innerText()).trim() : '';
    if (popupVisible) {
      const button = this.popup.getByRole('button', { name: /^(OK|Yes|Continue)$/i }).last();
      if (await button.isVisible()) await button.click();
    }

    const errors = this.page
      .locator('.toast-message, .toast-error, .alert-danger, .field-validation-error, .text-danger')
      .filter({ visible: true });
    const errorText = (await errors.allInnerTexts()).join(' | ');
    const messages = [...this.dialogMessages, popupText, errorText].filter(Boolean).join(' | ');
    if (ERROR_TEXT.test(messages)) {
      throw new Error(`Non-Trade Invoice validation failed after Add: ${messages}`);
    }
  }

  private async readGrandTotal(): Promise<string> {
    await expect.poll(async () => {
      const total = await this.page.locator('#GrandTotal').inputValue();
      return Number(total.replace(/[^\d.-]/g, ''));
    }, { message: 'Grand Total did not populate after inserting the invoice item' }).toBeGreaterThan(0);
    return this.normalizeAmount(await this.page.locator('#GrandTotal').inputValue());
  }

  private normalizeAmount(value: string): string {
    const amount = Number(value.replace(/[^\d.-]/g, ''));
    if (!Number.isFinite(amount)) throw new Error(`Invalid amount: "${value}"`);
    return amount.toFixed(2);
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
