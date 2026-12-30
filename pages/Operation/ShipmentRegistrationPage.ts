import { expect, type Page, test } from '@playwright/test';

type ShipmentRegistrationData = typeof import('../../test-data/shipmentRegistrationTestData.json');

export class ShipmentRegistrationPage {

  constructor(private readonly page: Page) { }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Export Sea Shipment Registration is open', async () => {
      await expect(this.page).toHaveURL(/\/Operations\/ShipmentRegistration\/RegistrationES/i);
      const shipmentTab = this.page.locator('#Shipment-tab');
      await expect(shipmentTab).toBeVisible({ timeout: 30_000 });
      await expect(this.page.locator('#Search-tab')).toBeVisible({ timeout: 30_000 });
      await shipmentTab.click();
    });
  }

  async ShipmentRegistrationFromQuotation(
    data: ShipmentRegistrationData,
    grossWeight: string
  ): Promise<string> {
    return test.step('Complete and save Shipment Registration', async () => {
      await this.page.locator('#JobType').selectOption({ label: data.jobType });
      await this.fillCurrentDate('ClearanceDate');
      await this.page.locator('#MovementType').selectOption({ label: data.momentType });
      await this.page.locator('#ShipmentNature').selectOption({ label: data.shipmentNature });
      await this.page.locator('#ShipmentType').selectOption({ label: data.shipmentType });
      await this.clickPartyNextButton();

      await this.selectAutocomplete('#ConsigneeSupplierName', data.consignee);
      // await this.selectFirstAddress('#ConsigneeSupplierAddressId');
      await this.selectAutocomplete('#OverSeasAgent1Name', data.overseasAgent1);
      //await this.selectFirstAddress('#OverSeasAgent1AddressId');
      await this.page.locator('#btnNext').click();
      await this.clickPartyNextButton();

      await this.page.locator('#GrossWeight').fill(grossWeight);
      await this.page.locator('#NetWeight').fill(grossWeight);
      await this.clickPartyNextButton();
      await this.clickPartyNextButton();

      await this.selectAutocomplete('#Vessel', data.vessel);
      await this.fillCurrentDate('ETA');
      await this.fillCurrentDate('ETD');
      await this.page.locator('#btnFinal').click();

      const docketNumber = this.page.locator('#DocketNo');
      await expect(docketNumber).not.toHaveValue('');
      return docketNumber.inputValue();
    });
  }

  async searchAndSelectDocket(docketNumber: string): Promise<void> {
    await test.step(`Search and select docket ${docketNumber}`, async () => {
      await this.page.locator('#Search-tab').click();
      const searchPanel = this.page.locator('#search');
      const docketSearch = searchPanel.locator('#srcDocket');
      await expect(docketSearch).toBeVisible();
      await docketSearch.fill(docketNumber);

      const searchButton = searchPanel.locator('button[onclick="FetchShipmentDetails();"]');
      await expect(searchButton).toBeVisible();
      await expect(searchButton).toBeEnabled();
      await searchButton.click();

      const docketResult = searchPanel.locator('.tabulator-row').filter({
        hasText: docketNumber,
      });
      await expect(docketResult).toBeVisible();
      await docketResult.click();
      await expect(docketResult).toHaveClass(/tabulator-selected/);
    });
  }

  private async selectAutocomplete(selector: string, value: string): Promise<void> {
    const field = this.page.locator(selector);
    await field.fill(value);
    const suggestion = this.page.locator('.ui-autocomplete:visible li').filter({
      hasText: new RegExp(`^\\s*${this.escapeRegExp(value)}\\s*$`, 'i'),
    }).last();
    await suggestion.click();
    await expect(field).toHaveValue(new RegExp(`^${this.escapeRegExp(value)}$`, 'i'));
  }

  private async selectFirstAddress(selector: string): Promise<void> {
    const address = this.page.locator(selector);
    await expect(address).toBeEnabled();
    const availableAddresses = address.locator('option[value]:not([value=""])');
    await expect(availableAddresses.first()).toBeAttached({ timeout: 15_000 });
    const values = await address.locator('option').evaluateAll(options =>
      options.map(option => (option as HTMLOptionElement).value).filter(Boolean)
    );
    if (!values.length) {
      throw new Error(`No address options are available for ${selector}.`);
    }
    await address.selectOption(values[0]);
  }

  async clickPartyNextButton() {
    const nextButton = this.page.locator('#btnNext');
    await nextButton.click();
  }

  private async fillCurrentDate(id: string): Promise<void> {
    const field = this.page.locator(`#${id}`);
    const now = new Date();
    const date = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    if (await field.getAttribute('type') === 'date') {
      const [day, month, year] = date.split('/');
      await field.fill(`${year}-${month}-${day}`);
    } else {
      await field.fill(date);
    }
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
