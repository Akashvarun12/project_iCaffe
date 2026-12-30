import { expect, type Locator, type Page, test } from '@playwright/test';

export class OrbisOnePartyPage {
  private readonly page: Page;
  private readonly addRoleButton: Locator;
  private readonly nameTextbox: Locator;
  private readonly addButton: Locator;
  private readonly modifyButton: Locator;
  private readonly clearButton: Locator;
  private readonly generalTab: Locator;
  private readonly addressTab: Locator;
  private readonly contactTab: Locator;
  private readonly roleOption: (role: string) => Locator;
  private readonly customsBranchTextbox: Locator;
  private readonly addressLine1Textbox: Locator;
  private readonly defaultAddressCheckbox: Locator;
  private readonly cityTextbox: Locator;
  private readonly stateDropdown: Locator;
  private readonly countryDropdown: Locator;
  private readonly pinCodeTextbox: Locator;
  private readonly gstTypeDropdown: Locator;
  private readonly gstStateDropdown: Locator;
  private readonly gstRegistrationTextbox: Locator;
  private readonly saveAddressButton: Locator;
  private readonly addressGrid: Locator;
  private readonly departmentDropdown: Locator;
  private readonly contactPersonTextbox: Locator;
  private readonly contactPhoneTextbox: Locator;
  private readonly contactMobileTextbox: Locator;
  private readonly saveContactButton: Locator;
  private readonly contactGrid: Locator;
  private readonly marketingBranch: Locator;
  private readonly marketingPerson: Locator;
  private readonly marketingPersonEmail: Locator;
  private readonly marketingPersonPhone: Locator;
  private readonly marketingdetailsSaveButton: Locator;
  private readonly marketingGrid: Locator;
  private readonly partyTypeFilter: Locator;
  private readonly partySearchTextbox: Locator;
  private readonly partyRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.addRoleButton = page.locator('#addRoleBtn');
    this.nameTextbox = page.locator('#Name');
    this.addButton = page.locator('#Add');
    this.modifyButton = page.locator('#Modify');
    this.clearButton = page.locator('#Clear');
    this.generalTab = page.locator('#general-tab');
    this.addressTab = page.locator('#address-tab');
    this.contactTab = page.locator('#contact-tab');
    this.roleOption = role => page.locator('#roleDropdown .dropdown-item').filter({ hasText: role });
    this.customsBranchTextbox = page.locator('#CustomBranchSrNo');
    this.addressLine1Textbox = page.locator('#AddressLine1');
    this.defaultAddressCheckbox = page.locator('#IsDefault');
    this.cityTextbox = page.locator('#City');
    this.stateDropdown = page.locator('#State');
    this.countryDropdown = page.locator('#Country');
    this.pinCodeTextbox = page.locator('#PinCode');
    this.gstTypeDropdown = page.locator('#CTXType');
    this.gstStateDropdown = page.locator('#CTXState');
    this.gstRegistrationTextbox = page.locator('#CTXRegNo');
    this.saveAddressButton = page.locator('#btnAddAddress');
    this.addressGrid = page.locator('#tblAddress');
    this.departmentDropdown = page.locator('#DepartmentId');
    this.contactPersonTextbox = page.locator('#PartyContactPerson');
    this.contactPhoneTextbox = page.locator('#ContactPhone');
    this.contactMobileTextbox = page.locator('#ContactMobile');
    this.saveContactButton = page.locator('#btnPartyAdd');
    this.contactGrid = page.locator('#tblContact');
    this.marketingBranch = page.locator('#CompanyBranch');
    this.marketingPerson = page.locator('#UserName');
    this.marketingPersonEmail = page.locator('#MarketingEmail');
    this.marketingPersonPhone = page.locator('#MarketingPhone');
    this.marketingdetailsSaveButton = page.locator('#btnServiceAdd');
    this.marketingGrid = page.locator('#tblMarketing');
    this.partyTypeFilter = page.locator('#srcPartyType');
    this.partySearchTextbox = page.locator('#srcParty');
    this.partyRows = page.getByRole('row');
  }

  async expectLoaded(): Promise<void> {
    await test.step('Verify Party page is open', async () => {
      await expect(this.page).toHaveURL(/party/i);
      await expect(this.page.getByPlaceholder('Search Party...')).toBeVisible();
      await expect(this.page.getByRole('grid')).toBeVisible();
      await expect(this.page.getByRole('combobox', { name: 'Party Type' })).toBeVisible();
    });
  }

  async selectRole(role: string): Promise<void> {
    await test.step(`Select Party Role: ${role}`, async () => {
      await this.addRoleButton.click();
      await this.roleOption(role).click();
    });
  }

  async expectNameRequiredValidation1(): Promise<void> {
    await test.step('Validate that party name is required', async () => {
      await this.addButton.click();
      await expect(this.nameTextbox).toHaveClass(/requiredTextbox/);
    });
  }

  async createParty(name: string): Promise<void> {
    await test.step(`Create party record: ${name}`, async () => {
      await this.nameTextbox.fill(name);
      await this.addButton.click();
      await expect(this.page.getByText(/Party saved successfully/i)).toBeVisible();
    });
  }


  async fillAddress(
    address: typeof import('../../test-data/orbisonePartyTestData.json').default.address
  ): Promise<void> {
    await test.step('Enter and save the default party address', async () => {
      await this.addressTab.click();
      await this.customsBranchTextbox.fill(address.customsBranchSrNo);
      await this.addressLine1Textbox.fill(address.addressLine1);
      await this.cityTextbox.fill(address.city);
      await this.stateDropdown.selectOption(address.state);
      await this.countryDropdown.selectOption(address.country);
      await this.pinCodeTextbox.fill(address.pinCode);
      await this.gstTypeDropdown.selectOption(address.gstType);
      await this.gstStateDropdown.selectOption(address.gstState);
      await this.gstRegistrationTextbox.fill(address.gstRegistrationNumber);
      await this.defaultAddressCheckbox.setChecked(address.isDefault);
      await expect(this.defaultAddressCheckbox).toBeChecked({ checked: address.isDefault });

      await this.saveAddressButton.click();
      const escapedAddress = address.addressLine1.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      await expect(this.addressGrid).toContainText(new RegExp(escapedAddress, 'i'));
      await expect(this.page.getByText(/Address saved successfully/i)).toBeVisible();
    });
  }

  async contactTabDetails(
    contact: typeof import('../../test-data/orbisonePartyTestData.json').default.contact 
  ): Promise<void> {
    await test.step('Enter and save contact details', async () => {
      await this.contactTab.click();
      await this.departmentDropdown.selectOption({ label: contact.department });
      await this.contactPersonTextbox.fill(contact.contactPerson);
      await this.contactPhoneTextbox.fill(contact.phone);
      await this.contactMobileTextbox.fill(contact.mobile);
      await this.saveContactButton.click();
      await expect(this.page.getByText(/Contact saved successfully/i)).toBeVisible();
      await this.marketingBranch.selectOption({ label: contact.marketingBranch });
       await this.marketingPerson.selectOption({ label: contact.marketingPerson });
      await this.marketingPersonEmail.fill(contact.marketingEmail);
      await this.marketingPersonPhone.fill(contact.marketingPhone);
      await this.marketingdetailsSaveButton.click();
      await expect(this.page.getByText(/Sales Person saved successfully/i)).toBeVisible();
    });
  }

  async modifyParty(modifyname: string): Promise<void> {
    await test.step(`Modify party record: ${modifyname}`, async () => {
      await this.nameTextbox.fill(modifyname);
      await expect(this.modifyButton).toBeEnabled();
      await this.modifyButton.click();
      await expect(this.page.getByText(/Party updated successfully/i)).toBeVisible();
      await this.generalTab.click();
    });
  }

  async clickClear(): Promise<void> {
    await test.step('Clear the party form', async () => {
      await this.generalTab.click();
      await this.clearButton.click();
      await expect(this.nameTextbox).toHaveValue('');
      await expect(this.modifyButton).toBeDisabled();
    });
  }

  async searchCreatedParty(role: string, modifyname: string): Promise<void> {
    await test.step(`Search for and select ${role}: ${modifyname}`, async () => {
      await this.partyTypeFilter.selectOption({ label: role });
      await this.partySearchTextbox.fill(modifyname);

      const escapedName = modifyname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const partyNameCell = this.page.getByRole('gridcell').filter({
        hasText: new RegExp(`^\\s*${escapedName}\\s*$`, 'i'),
      });
      const partyRow = this.partyRows.filter({ has: partyNameCell });
      await expect(partyRow).toBeVisible();
      await partyRow.getByRole('gridcell').first().click();

      const expectedName = modifyname.replace(/\s+/g, ' ').trim().toLowerCase();
      await expect.poll(async () => {
        const loadedName = await this.nameTextbox.inputValue();
        return loadedName.replace(/\s+/g, ' ').trim().toLowerCase();
      }).toBe(expectedName);
      await expect(this.modifyButton).toBeEnabled();
    });
  }
}
