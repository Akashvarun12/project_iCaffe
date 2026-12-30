import { expect, test, type Locator, type Page } from '@playwright/test';

export interface DocketData {
  testName?: string;
  search: string;       // partial text typed to trigger autosuggest, e.g. "00140"
  docketNo: string;     // full docket picked from suggestions, e.g. "00140/NDL/ES/D/2627"
  chargeName?: string;  // optional, e.g. "Transport Charges"
}

export class InvoicePage {
  readonly page: Page;

  // ---------- Invoice form ----------
  readonly invoiceFormTab: Locator;
  readonly invoiceType: Locator;
  readonly shipmentReferenceType: Locator;
  readonly partyType: Locator;
  readonly billingPartyName: Locator;
  readonly docketNumber: Locator;
  readonly invoiceNumber: Locator;
  readonly suggestions: Locator;
  readonly receiptPlace: Locator;
  readonly notifySameAsConsignee: Locator;
  readonly addBtn: Locator;

  // ---------- Select Charges popup ----------
  readonly chargesModal: Locator;
  readonly chargesTable: Locator;
  readonly chargeRows: Locator;
  readonly addSelectedBtn: Locator;
  readonly closeBtn: Locator;

  // ---------- Toast ----------
  readonly successToast: Locator;
  readonly searchTab: Locator;
  readonly shipmentSearchType: Locator;
  readonly shipmentReferenceFilter: Locator;
  readonly invoiceSearchButton: Locator;
  readonly invoiceSearchResults: Locator;
 

  constructor(page: Page) {
    this.page = page;

    // Invoice form
    this.invoiceFormTab = page.locator('button[data-bs-target="#invoiceFormTab"]');
    this.invoiceType = page.locator('#InvoiceType');
    this.shipmentReferenceType = page.getByLabel('Shipment Reference');
    this.partyType = page.locator('#PartyType');
    this.billingPartyName = page.locator('#BillingPartyName');
    this.docketNumber = page.locator('#DocketNo');
    this.invoiceNumber = page.locator('#InvoiceNo');
    this.suggestions = page.locator('.ui-autocomplete:visible li');
    this.receiptPlace = page.locator('#ReceiptPlace');
    this.notifySameAsConsignee = page.locator('#Notify1SameAsConsignee');
    this.addBtn = page.locator('#Add');

    // Select Charges popup (Bootstrap modal)
    this.chargesModal = page
      .locator('.modal.show')
      .filter({ hasText: 'Select Charges' });
    this.chargesTable = page.locator('#tblAWBCharges');
    this.chargeRows = this.chargesTable.locator('tbody tr');
    this.addSelectedBtn = this.chargesModal.getByRole('button', { name: 'Add Selected' });
    this.closeBtn = this.chargesModal.getByRole('button', { name: 'Close' });

    // Toast: "Success - 1 charge(s) added."
    this.successToast = page.getByText('charge(s) added');
    this.searchTab = page.locator('button[data-bs-target="#invoiceSearchTab"]');
    this.shipmentSearchType = page.locator('#ShipmentSearchTypeFilter');
    this.shipmentReferenceFilter = page.locator('#ShipmentRefFilter');
    this.invoiceSearchButton = page.locator('button[onclick="refreshInvoiceList()"]');
    this.invoiceSearchResults = page.getByRole('row');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.invoiceFormTab).toBeVisible();
    await expect(this.addBtn).toBeEnabled();
    await expect(this.invoiceType.locator('option')).not.toHaveCount(0, { timeout: 15_000 });
  }
  
  chargeCheckbox(docketNo: string, chargeName?: string): Locator {
    let row = this.chargeRows.filter({ hasText: docketNo });
    if (chargeName) {
      row = row.filter({ hasText: chargeName });
    }
    return row.locator('input.chkAWBCharge');
  }

  // ---------- Actions ----------

  async openInvoiceForm(): Promise<void> {
    await this.invoiceFormTab.click();
    await expect(this.invoiceFormTab).toHaveAttribute('aria-selected', 'true');
  }

  
  async initializeInvoice(partyType: string): Promise<void> {
    await this.invoiceType.selectOption({ label: 'Service' });
    await expect(this.partyType.locator('option')).not.toHaveCount(0, { timeout: 15_000 });
    await this.partyType.selectOption({ label: partyType });
  }

  async selectDocket(search: string, docketNo: string): Promise<void> {
    await this.docketNumber.click();
    await this.docketNumber.clear();
    await this.docketNumber.pressSequentially(search, { delay: 100 });

    const docketSuggestion = this.suggestions.filter({
      hasText: new RegExp(this.escapeRegExp(docketNo), 'i'),
    });
    await expect(docketSuggestion.first()).toBeVisible();
    await docketSuggestion.first().click();
    await expect(this.docketNumber).toHaveValue(docketNo);

    await this.page.locator('#InvoiceDate').click();
    await this.chargesModal.waitFor({ state: 'visible' });
    await this.chargesTable.waitFor({ state: 'visible' });
    await expect(this.billingPartyName).not.toHaveValue('');
  }

  async selectCharge(docketNo: string, chargeName?: string): Promise<void> {
    await this.chargeCheckbox(docketNo, chargeName).check();
  }

  async selectAllCharges(): Promise<void> {
    const chargeCheckboxes = this.chargeRows.locator('input.chkAWBCharge');
    const chargeCount = await chargeCheckboxes.count();
    if (chargeCount === 0) {
      throw new Error('No selectable charges are available for the selected docket.');
    }

    for (let index = 0; index < chargeCount; index += 1) {
      const chargeCheckbox = chargeCheckboxes.nth(index);
      await expect(chargeCheckbox).toBeVisible();
      await chargeCheckbox.check({ force: true });
      await expect(chargeCheckbox).toBeChecked();
    }
  }

  async addSelectedCharges(): Promise<void> {
    await expect(this.addSelectedBtn).toBeEnabled();
    await this.addSelectedBtn.click();
    await expect(this.successToast).toContainText(/charge\(s\) added/i);
    await this.chargesModal.waitFor({ state: 'hidden' });
  }

  async createInvoiceFromDocket(
    docketNumber: string,
    partyType: string
  ): Promise<string> {
    return test.step(`Create sales invoice for docket ${docketNumber}`, async () => {
      await this.openInvoiceForm();
      await this.initializeInvoice(partyType);
      await this.selectDocket(docketNumber, docketNumber);
      await this.selectAllCharges();
      await this.addSelectedCharges();

      await expect(this.addBtn).toBeVisible();
      await expect(this.addBtn).toBeEnabled();
      let browserDialogMessage: string | undefined;
      this.page.once('dialog', async dialog => {
        browserDialogMessage = dialog.message();
        await dialog.accept();
      });
      await this.addBtn.click();

      const generatedMessage = /invoice.*(generated|saved|created)/i;
      if (browserDialogMessage !== undefined) {
        expect(browserDialogMessage).toMatch(generatedMessage);
      } else {
        const generatedPopup = this.page
          .locator('.swal2-popup:visible, .modal.show:visible, [role="alertdialog"]:visible')
          .filter({ hasText: generatedMessage })
          .last();
        await expect(generatedPopup).toBeVisible({ timeout: 15_000 });
        await expect(generatedPopup).toContainText(generatedMessage);
        await generatedPopup.getByRole('button', { name: /^OK$/i }).click();
        await expect(generatedPopup).toBeHidden();
      }

      await expect(this.invoiceNumber).not.toHaveValue('');
      const invoiceNumber = (await this.invoiceNumber.inputValue()).trim();
      if (!invoiceNumber) {
        throw new Error(`Sales invoice number was not generated for docket ${docketNumber}.`);
      }
      return invoiceNumber;
    });
  }

  async searchAndSelectInvoice(
    invoiceNumber: string,
    docketNumber: string
  ): Promise<void> {
    await test.step(`Search and reopen sales invoice ${invoiceNumber}`, async () => {
      await this.searchTab.click();
      await this.shipmentSearchType.selectOption('Invoice');
      await this.shipmentReferenceFilter.click();
      await this.shipmentReferenceFilter.pressSequentially(invoiceNumber, { delay: 100 });

      const invoiceSuggestion = this.suggestions.filter({
        hasText: new RegExp(this.escapeRegExp(invoiceNumber), 'i'),
      });
      await expect(invoiceSuggestion.first()).toBeVisible();
      await invoiceSuggestion.first().click();
      await expect(this.shipmentReferenceFilter).toHaveValue(
        new RegExp(this.escapeRegExp(invoiceNumber), 'i')
      );
      await this.invoiceSearchButton.click();

      const invoiceRow = this.invoiceSearchResults.filter({
        hasText: invoiceNumber,
      });
      await expect(invoiceRow.first()).toBeVisible();
      await expect(invoiceRow.first()).toContainText(docketNumber);
      await expect(invoiceRow.first()).toContainText(/Approved/i);
      await invoiceRow.first().getByRole('button').first().click();
      await this.openInvoiceForm();
      await expect(this.invoiceNumber).toHaveValue(invoiceNumber);
      await expect(this.docketNumber).toHaveValue(docketNumber);
    });
  }

  async closeChargesPopup(): Promise<void> {
    await this.closeBtn.click();
    await this.chargesModal.waitFor({ state: 'hidden' });
  }

  
  async addDocketCharge(
    search: string,
    docketNo: string,
    chargeName?: string
  ): Promise<void> {
    await this.selectDocket(search, docketNo);
    await this.selectCharge(docketNo, chargeName);
    await this.addSelectedCharges();
  }

  
  async addDocketChargeFromData(data: DocketData): Promise<void> {
    await this.addDocketCharge(data.search, data.docketNo, data.chargeName);
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}