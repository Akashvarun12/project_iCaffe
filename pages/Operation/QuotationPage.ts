import { expect, type Locator, type Page, test } from '@playwright/test';

type QuotationData = typeof import('../../test-data/quotationTestData.json');

export class QuotationPage {
  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Quotation page is open', async () => {
      await expect(this.page).toHaveURL(/quotation/i);
      await expect(this.page.locator('#tab-form-btn')).toBeVisible();
    });
  }

  async createQuotation(data: QuotationData, partyName: string): Promise<void> {
    await test.step(`Create quotation for ${partyName}`, async () => {
      await this.page.locator('#tab-form-btn').click();
      await this.page.locator('#PartyType').selectOption({ label: data.partyType });
      await this.selectAutocompleteValue(this.page.locator('#PartyName'), partyName);
      await this.fillDate(this.page.locator('#ValidityFrom'), data.validityFrom);
      await this.fillDate(this.page.locator('#ValidityTo'), data.validityTo);
      await this.selectAutocompleteValue(this.page.locator('#PreparedBy'), data.preparedBy);
      await this.page.locator('#CargoType').selectOption({ label: data.cargoType });
      await this.page.locator('#JobTerm').selectOption({ label: data.shippingTerm });

      // Select POL and POD Value
      await this.page.locator('#ExportSea_ShipmentBasis').selectOption({ label: data.shipmentBasic });
      await this.selectAutocompleteValue(
        this.page.locator('#ExportSea_POL'),
        data.pol,
        data.pol.split(':')[0]
      );
      await this.selectAutocompleteValue(
        this.page.locator('#ExportSea_POD'),
        data.pod,
        data.pod.split(':')[0]
      );

      await this.page.locator('#ExportSea_GrossWeight').fill(data.grossWeight);
      await this.page.locator('#ExportSea_NoOfPackages').fill(data.packageCount);
      await this.page.locator('#ExportSea_Commodity').selectOption({ label: data.commodity });
      await this.selectAutocompleteValue(this.page.locator('#RouteCarrier'), data.carrier);
      await this.page.locator('#btnAddRoute').click();
      
      await expect(this.page.locator('#ChargeRoute')).not.toHaveValue('');
      await this.page.locator('#ChargeType').selectOption({ label: data.chargeType });
      await this.selectAutocompleteValue(this.page.locator('#ChargeName'), data.transportCharge);
      await this.page.locator('#ChargeRoute').selectOption({ index: 0 });
      await this.page.locator('#ChargeStage').selectOption({ label: data.chargeStage });
      await this.selectAutocompleteValue(this.page.locator('#Currency'), data.currency);
      await this.page.locator('#Unit').selectOption({ label: data.chargeUnit });
      await this.page.locator('#ChargeQty').fill(data.grossWeight);
      await this.page.locator('#BuyRate').fill(data.buyRate);
      await this.page.locator('#SalesRate').fill(data.salesRate);
      await this.page.locator('#MinAmount').fill(data.minimumAmount);
      await this.page.locator('#btnAddCharge').click();
      // Click on Save Quotation Button
      await this.page.locator('#btnSaveQuotation').click();
      await expect(this.page.getByText(/Quotation saved successfully/i)).toBeVisible();
    });
  }

  async markAcceptedAndVerify(): Promise<void> {
    await test.step('Accept the Created Quotation', async () => {
      await this.page.locator('#btnMarkAccepted').click();
      await this.page.getByRole('button', { name: 'Yes, Accept', exact: true }).click();
      await expect(this.page.locator('#btnMarkAccepted')).toBeDisabled();
      await expect(this.page.locator('#btnMarkLost')).toBeDisabled();
    });
  }

  async expectAcceptedQuotation(): Promise<void> {
    await test.step('Verify the quotation remains accepted after reopening', async () => {
      await this.expectQuotationActionsDisabled();
      await expect(this.page.locator('#btnCreateJob')).toBeEnabled();
    });
  }

  async expectQuotationActionsDisabled(): Promise<void> {
    await expect(this.page.locator('#btnMarkAccepted')).toBeDisabled();
    await expect(this.page.locator('#btnMarkLost')).toBeDisabled();
  }

  async createJobFromAcceptedQuotation(): Promise<void> {
    await test.step('Create a shipment job from the accepted quotation', async () => {
      await this.page.locator('#btnCreateJob').click();
      await expect(this.page.locator('#createJobRouteModal')).toBeVisible();
      await this.page.locator('#btnConfirmCreateJob').click();
      await expect(this.page).toHaveURL(/\/Operations\/ShipmentRegistration\/RegistrationES/i);
    });
  }

  async getQuotationNumber(): Promise<string> {
    const quotationNumber = this.page.locator('#QuotationNo');
    await expect(quotationNumber).not.toHaveValue('');
    return quotationNumber.inputValue();
  }

  async searchAndSelectQuotation(quotationNumber: string): Promise<void> {
    await test.step(`Search and reopen quotation ${quotationNumber}`, async () => {
      await this.page.locator('#tab-search-btn').click();
      await this.page.locator('#SrchQuoteNo').fill(quotationNumber);
      await this.page.locator('#tab-search button[onclick*="runSearch"]').click();

      const quotationRow = this.page.locator('#SearchBody tr').filter({
        has: this.page.getByRole('cell', { name: quotationNumber, exact: true }),
      });
      await expect(quotationRow).toHaveCount(1);
      await quotationRow.locator('button[title="Select / Edit"]').click();
      await this.page.locator('#tab-form-btn').click();
    });
  }

  async markLostAndVerify(reason: string): Promise<void> {
    await test.step(`Mark quotation lost with reason "${reason}"`, async () => {
      await this.page.locator('#btnMarkLost').click();
      await expect(this.page.locator('#markLostModal')).toBeVisible();
      await this.page.locator('#LostReasonId').selectOption({ label: reason });
      await this.page.locator('#btnConfirmMarkLost').click();
      await expect(this.page.getByText(/Quotation marked as Lost/i)).toBeVisible();
      await expect(this.page.locator('#btnMarkAccepted')).toBeDisabled();
      await expect(this.page.locator('#btnMarkLost')).toBeDisabled();
    });
  }

  private async selectAutocompleteValue(
    field: Locator,
    value: string,
    searchText = value
  ): Promise<void> {
    await field.fill(searchText);
    const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const suggestion = this.page.locator('.ui-autocomplete:visible li').filter({
      hasText: new RegExp(`^\\s*${escapedValue}\\s*$`, 'i'),
    }).last();
    await expect(suggestion).toBeVisible();
    await suggestion.click();
    await expect(field).toHaveValue(new RegExp(`^${escapedValue}$`, 'i'));
  }

  private async fillDate(field: Locator, dateValue: string): Promise<void> {
    let value = dateValue;
    if (dateValue.toLowerCase() === 'today') {
      const now = new Date();
      value = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    }
    if (await field.getAttribute('type') === 'date') {
      const [day, month, year] = value.split('/');
      value = `${year}-${month}-${day}`;
    }
    await field.fill(value);
  }
}
