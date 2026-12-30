import { expect, type Locator, type Page, test } from '@playwright/test';

export interface BillOfLadingData {
  docketNo: string;
  masterBLDate: string;
  masterBLNo: string;
  notifySameAsConsignee: boolean;
  receiptPlace: string;
}

export class BillOfLading {
  private readonly page: Page;
  private readonly blForm: Locator;
  private readonly docketNo: Locator;
  private readonly masterDate: Locator;
  private readonly masterBLNumber: Locator;
  private readonly notifySameAsConsignee: Locator;
  private readonly receiptPlace: Locator;
  private readonly addBtn: Locator;
  private readonly suggestions: Locator;

  constructor(page: Page) {
    this.page = page;
    this.blForm = page.locator('#bl-form-tab');
    this.docketNo = page.locator('#DocketNo');
    this.masterDate = page.locator('#MasterBLDate');
    this.masterBLNumber = page.locator('#MasterBLNo');
    this.notifySameAsConsignee = page.locator('#Notify1SameAsConsignee');
    this.receiptPlace = page.locator('#ReceiptPlace');
    this.addBtn = page.locator('#Add');
    this.suggestions = page.locator('.ui-autocomplete:visible li');
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Bill Of Lading page is open', async () => {
      await expect(this.page).toHaveURL(/\/Operations\/BL/i);
      await expect(this.blForm).toBeVisible();
      await expect(this.addBtn).toBeVisible();
    });
  }

  async createBillOfLading(data: BillOfLadingData): Promise<void> {
    await test.step('Create Bill of Lading Record', async () => {
      await this.blForm.click();
      await this.selectAutocomplete(this.docketNo, data.docketNo);
      await this.masterDate.fill(data.masterBLDate);
      await this.masterDate.press('Tab');
      await this.masterBLNumber.fill(data.masterBLNo);
      await this.notifySameAsConsignee.setChecked(data.notifySameAsConsignee);
      await this.selectAutocomplete(this.receiptPlace, data.receiptPlace);
      await this.addBtn.click();
    });

  }



  private async selectAutocomplete(field: Locator, value: string): Promise<void> {
    await field.click();
    await field.clear();
    await field.pressSequentially(value, { delay: 50 });
    await expect(this.suggestions.first()).toBeVisible();
    const exact = this.suggestions.filter({
      hasText: new RegExp(`^\\s*${this.escapeRegExp(value)}\\s*$`, 'i'),
    });
    const partial = this.suggestions.filter({
      hasText: new RegExp(this.escapeRegExp(value), 'i'),
    });
    const option = (await exact.count()) > 0 ? exact.first() : partial.first();
    await option.click();
    await expect(field).not.toHaveValue('');
    await expect(this.suggestions.first()).toBeHidden();
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

}