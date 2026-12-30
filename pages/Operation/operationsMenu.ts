import { expect, Locator, Page, test } from '@playwright/test';

export class Operations {
    private readonly page: Page;
    private readonly operations: Locator;
    private readonly quotation: Locator;
    private readonly billOfLading: Locator ;
    private readonly salesInvoice: Locator ;


     constructor(page: Page) {
        this.page = page;
        this.operations = page.getByRole('button', { name: 'Operations' });
        this.quotation = page.locator('a.mega-link[href="/Operations/Quotation/Quotation"]');
        this.billOfLading = page.getByRole ('link', {name: 'Bill Of Lading'});
        this.salesInvoice = page.locator('a.mega-link[href*="SalesInvoice?IsDraft=0"]');
    }



    // Open Quotation Page
    async openQuotationPage(): Promise<void> {
      await expect(this.operations).toBeVisible();
      await this.operations.click();
    await test.step('Open Quotation PAge under Operations Menu', async () => {
      await expect(this.quotation).toBeVisible();
      await this.quotation.click();
    });
  }


  // Open Bill Of Lading Page
  async openBillOfLadingPage(): Promise<void> {
      await expect(this.operations).toBeVisible();
      await this.operations.click();
    await test.step('Open Bill Of Lading Page under Shipment Menu', async () => {
      await expect(this.billOfLading).toBeVisible();
      await this.billOfLading.click();
    });
  }



// Open Sales Invoice Page
  async openSalesInvoicePage(): Promise<void> {
      await expect(this.operations).toBeVisible();
      await this.operations.click();
    await test.step('Open Sales Invoice Page Under Operations Menu', async () => {
      await expect(this.salesInvoice).toBeVisible();
      await this.salesInvoice.click();
    });
  }


}