import { expect, type Dialog, type Locator, type Page, test } from '@playwright/test';

export interface TradeInvoiceData {
  costCenter: string;
  vendor: string;
  vendorInvoiceNumber: string;
  charge: string;
  unit: string;
  quantity: string;
  rate: string;
  docketNumber: string;
  narration: string;
}

const ERROR_TEXT = /required|mandatory|invalid|please (enter|select|fill)|error|fail|already|mismatch|cannot|not allowed|exceed/i;
const dialogMessagesByPage = new WeakMap<Page, string[]>();

export class PurchaseInvoicePage {
  private readonly page: Page;
  private readonly purchaseTab: Locator;
  private readonly searchTab: Locator;
  private readonly costCenter: Locator;
  private readonly vendor: Locator;
  private readonly vendorInvoiceNumber: Locator;
  private readonly invoiceAmount: Locator;
  private readonly charge: Locator;
  private readonly unit: Locator;
  private readonly quantity: Locator;
  private readonly rate: Locator;
  private readonly docketNumber: Locator;
  private readonly insertButton: Locator;
  private readonly narration: Locator;
  private readonly addButton: Locator;
  private readonly voucherNumber: Locator;
  private readonly suggestions: Locator;
  private readonly popup: Locator;
  private readonly dialogMessages: string[];

  constructor(page: Page) {
    this.page = page;

    let dialogMessages = dialogMessagesByPage.get(page);
    if (!dialogMessages) {
      dialogMessages = [];
      dialogMessagesByPage.set(page, dialogMessages);
      page.on('dialog', async (dialog: Dialog) => {
        dialogMessages?.push(dialog.message());
        await dialog.accept();
      });
    }
    this.dialogMessages = dialogMessages;

    // Tabs: scoped to the tab list. Purchase = 2nd tab (Search/Register is 1st), so never use [1].
    this.purchaseTab = page.locator('#invoiceMainTabs button[data-bs-target="#invoiceFormTab"]');
    this.searchTab = page.locator('#invoiceMainTabs').getByRole('tab', { name: /Search\s*\/\s*Register/i });
    this.costCenter = page.locator('#HeaderCostCenter');

    this.vendor = page.locator('#PartyName');
    this.vendorInvoiceNumber = page.locator('#InvoiceNo');
    this.invoiceAmount = page.locator('#InvoiceAmount');

    this.charge = page.locator('#ChargeName');
    this.unit = page.locator('#Unit');
    this.quantity = page.locator('#Quantity');
    this.rate = page.locator('#Rate');
    this.docketNumber = page.locator('#DocketNo');
    this.insertButton = page.locator('#chargeinsert');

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
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Trade Invoice page is open', async () => {
      await expect(this.page).toHaveURL(/\/Account\/Purchase\/purchase/i);
      await expect(this.purchaseTab).toBeVisible();
      await expect(this.searchTab).toBeVisible();
      await expect(this.voucherNumber).toBeVisible(); // page fully rendered
    });
  }

  async createTradeInvoice(data: TradeInvoiceData): Promise<{ voucherNumber: string; totalAmount: string }> {
    return test.step('Create and save a Trade Invoice', async () => {
      await this.purchaseTab.click();

      // Cost center
      await expect(this.costCenter).toBeVisible();
      await expect(this.costCenter.locator('option')).not.toHaveCount(1);
      await this.costCenter.selectOption({ label: data.costCenter });

      // Vendor (autosuggest) + popup -> OK
      await this.selectAutocomplete(this.vendor, data.vendor);
      await this.clickOkOnPopup(5_000);

      // Vendor invoice no
      await expect(this.vendorInvoiceNumber).toBeVisible();
      await this.vendorInvoiceNumber.fill(data.vendorInvoiceNumber);

      // Let the page finish refreshing after vendor selection before touching charge entry
      await this.page.waitForLoadState('networkidle');
      await this.clickOkOnPopup(1_500); // a second popup can appear after vendor load

      // Charge entry
      await this.selectAutocomplete(this.charge, data.charge);
      await expect(this.unit).toBeVisible();
      await expect(this.unit.locator('option')).not.toHaveCount(1); // FIX: unit was never selected before
      await this.selectDropdownOption(this.unit, data.unit);
      await this.quantity.fill(data.quantity);
      await this.rate.fill(data.rate);
      await this.selectAutocomplete(this.docketNumber, data.docketNumber);

      await this.insertButton.click();
      await expect(this.page.getByText('No Data Available')).toBeHidden(); // row landed in charge list

      // Total Amount -> variable -> Invoice Amt (Invoice Amt = Total Amount)
      const totalAmount = await this.readTotalAmount();
      await this.invoiceAmount.fill(totalAmount);
      await expect(this.invoiceAmount).toHaveValue(new RegExp(`^${this.escapeRegExp(totalAmount)}$`));

      await this.narration.fill(data.narration);

      // FIX: removed the extra "Save" click - flow is Add only
      this.dialogMessages.length = 0;
      await this.addButton.click();
      await this.assertNoValidationError('Add');

      await expect(this.voucherNumber).not.toHaveValue('', { timeout: 30_000 });
      const voucherNumber = (await this.voucherNumber.inputValue()).trim();
      return { voucherNumber, totalAmount };
    });
  }

  async searchAndSelectInvoice(
    voucherNumber: string,
    expectedVendorInvoiceNo: string
  ): Promise<void> {
    await test.step(`Search and reopen Trade Invoice ${voucherNumber}`, async () => {
      await this.searchTab.click();
      await this.selectAutocomplete(this.voucherNumber, voucherNumber);
      await this.page.locator('(//button[@class="btn btn-primary btn-sm"])[3]').click();

      const row = this.page.getByRole('row').filter({ hasText: voucherNumber }).first();
      await expect(row).toBeVisible();
      const selectBtn = row.getByRole('button', { name: /select/i }).or(row.getByRole('link', { name: /select/i })).first();
      if (await selectBtn.count()) {
        await selectBtn.click();
      } else {
        await row.click();
      }

      await this.openPurchaseTab();
      // FIX: was hard-coded '001'
      await expect(this.vendorInvoiceNumber).toHaveValue(expectedVendorInvoiceNo);
    });
  }

  // ---------- helpers ----------

  /** Selects a <select> option by visible text, case-insensitive; reports available options on failure. */
  private async selectDropdownOption(select: Locator, text: string): Promise<void> {
    const options: { value: string; label: string }[] = await select.locator('option').evaluateAll(
      (els: Element[]) => els.map(e => ({ value: (e as HTMLOptionElement).value, label: (e.textContent ?? '').trim() }))
    );
    const wanted = text.trim().toLowerCase();
    const hit =
      options.find(o => o.label.toLowerCase() === wanted) ??
      options.find(o => o.label.toLowerCase().includes(wanted));
    if (!hit) {
      throw new Error(`Option "${text}" not found. Available: ${options.map(o => o.label).join(', ')}`);
    }
    await select.selectOption({ value: hit.value });
  }

  private async openPurchaseTab(): Promise<void> {
    await expect(this.purchaseTab).toBeVisible();
    await this.purchaseTab.click();
    await expect(this.purchaseTab).toHaveAttribute('aria-selected', 'true');
  }

  private async selectAutocomplete(field: Locator, value: string): Promise<void> {
    const re = new RegExp(this.escapeRegExp(value), 'i');
    await expect(field, `Field for "${value}" should be visible`).toBeVisible();
    await expect(field).toBeEnabled();
    await expect(field).toBeEditable();
    await field.scrollIntoViewIfNeeded();
    await field.click();
    await field.fill('');
    await field.pressSequentially(value, { delay: 80 }); // triggers autosuggest

    const match = this.suggestions.filter({ hasText: re }).first();
    let shown = await match.waitFor({ state: 'visible', timeout: 8_000 }).then(() => true, () => false);

    if (!shown) {
      // retrigger the search once (last key re-typed)
      await field.press('Backspace');
      await field.pressSequentially(value.slice(-1), { delay: 80 });
      shown = await match.waitFor({ state: 'visible', timeout: 8_000 }).then(() => true, () => false);
    }

    if (shown) {
      await match.click();
    } else {
      // keyboard fallback: pick first suggestion
      await field.press('ArrowDown');
      await field.press('Enter');
    }

    const seen = (await this.suggestions.allInnerTexts().catch(() => [])).slice(0, 5).join(' | ') || 'none visible';
    await expect(
      field,
      `"${value}" was not selected. Suggestions seen: ${seen}`
    ).toHaveValue(re);
  }

  /** Clicks OK/Yes on a popup if one appears within the timeout. Returns popup text. */
  private async clickOkOnPopup(timeout: number): Promise<string | undefined> {
    try {
      await this.popup.waitFor({ state: 'visible', timeout }); // FIX: old code used count() with no waiting
    } catch {
      return undefined;
    }
    const text = (await this.popup.innerText()).trim();
    await this.popup.getByRole('button', { name: /^(OK|Yes|Continue)$/i }).last().click();
    await this.popup.waitFor({ state: 'hidden' }).catch(() => undefined);
    return text;
  }

  /** After Add: collect native dialog + popup/toast text and fail on validation errors. */
  private async assertNoValidationError(action: string): Promise<void> {
    const popupText = await this.clickOkOnPopup(8_000);
    const toast = this.page.locator('.toast-message, .toast-error, .alert-danger, .field-validation-error, .text-danger')
      .filter({ visible: true });
    const toastText = (await toast.allInnerTexts()).join(' | ');
    const all = [...this.dialogMessages, popupText, toastText].filter(Boolean).join(' | ');
    if (all) console.log(`[${action}] message(s): ${all}`);
    if (ERROR_TEXT.test(all)) {
      throw new Error(`Validation failed after ${action}: ${all}`);
    }
  }

  private async readTotalAmount(): Promise<string> {
    // FIX: old code looked for exact text "Total" (matches nothing / wrong row). Use "Total Amount".
    const label = this.page.getByText(/^\s*Total Amount\s*:?\s*$/i).filter({ visible: true }).last();
    await label.scrollIntoViewIfNeeded();
    await expect(label).toBeVisible();

    let amount = '';
    await expect
      .poll(async () => {
        const raw = await label.evaluate((el: Element) => {
          let node: HTMLElement | null = el as HTMLElement;
          for (let i = 0; i < 4 && node; i++) {
            node = node.parentElement;
            if (!node) break;
            const input = node.querySelector('input') as HTMLInputElement | null;
            if (input && input.value) return input.value;
            const m = (node.innerText || '').replace(/Total Amount/i, '').match(/\d[\d,]*(\.\d+)?/);
            if (m) return m[0];
          }
          return '';
        });
        amount = raw ? this.normalizeAmount(raw) : '';
        return Number(amount) > 0;
      }, { message: 'Total Amount did not populate after Insert' })
      .toBe(true);
    return amount;
  }

  private normalizeAmount(value: string): string {
    const n = Number(value.replace(/[^\d.-]/g, ''));
    if (!Number.isFinite(n)) throw new Error(`Invalid amount: "${value}"`);
    return n.toFixed(2);
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}