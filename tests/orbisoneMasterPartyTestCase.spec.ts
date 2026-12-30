import { test, type BrowserContext, type Page } from '@playwright/test';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOnePartyPage } from '../pages/Master/orbisonePartyPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';
import { Master } from '../pages/Master/MasterMenu';
import partyTestData from '../test-data/orbisonePartyTestData.json';
import { DivisionSelectionPage } from '../pages/DivisionSelection';

test.describe('Create, clear, and search for a party', () => {
  test.describe.configure({ mode: 'serial' });

  let context: BrowserContext;
  let page: Page;
  let partyPage: OrbisOnePartyPage;
  let loginPage: OrbisOneLoginPage;
  let master: Master;
  let divisionSelectionPage: DivisionSelectionPage;

  test.beforeEach(async ({ browser }) => {
    context = await browser.newContext();
    page = await context.newPage();
    await page.goto(OrbisOneLoginConfig.baseURL);
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.loginWithSessionConflictHandling(
      OrbisOneLoginConfig.validUsername,
      OrbisOneLoginConfig.validPassword
    );

    divisionSelectionPage = new DivisionSelectionPage(page);
    await divisionSelectionPage.expectSelectionControlsVisible();
    await divisionSelectionPage.selectDivision('Export Sea');
    await divisionSelectionPage.expectSelectedDivision('Export Sea');

    master = new Master(page);
    await master.openPartyPage();
    partyPage = new OrbisOnePartyPage(page);
    await partyPage.expectLoaded();
  });

  test.afterEach(async () => {
    loginPage = new OrbisOneLoginPage(page);
    await loginPage.logout();
    await context.close();
  });

  test('Create a Shipper Record', async () => {
    await partyPage.selectRole(partyTestData.role);
    await partyPage.expectNameRequiredValidation1();
    await partyPage.createParty(partyTestData.name);
    await partyPage.fillAddress(partyTestData.address);
    //  await partyPage.contactTabDetails(partyTestData.contact);
  });

  // test('Modify the Shipper Record', async () => {
  //   await partyPage.searchCreatedParty(partyTestData.role, partyTestData.name);
  //   await partyPage.modifyParty(partyTestData.modifyname);
  //   await partyPage.searchCreatedParty(partyTestData.role, partyTestData.modifyname);
  // });


  // test('Search Shipper Record in the Page', async () => {
  //   await partyPage.searchCreatedParty(partyTestData.role, partyTestData.modifyname);
  // });


  test('Create a Consignee Record', async () => {
    await partyPage.selectRole(partyTestData.role1);
    await partyPage.expectNameRequiredValidation1();
    await partyPage.createParty(partyTestData.name1);
    await partyPage.fillAddress(partyTestData.address1C);
    await partyPage.contactTabDetails(partyTestData.contact1C);
  });


  // test('Modify the Consignee Record', async () => {
  //   await partyPage.searchCreatedParty(partyTestData.role1, partyTestData.name1);
  //   await partyPage.modifyParty(partyTestData.modifyname1);
  //   await partyPage.searchCreatedParty(partyTestData.role1, partyTestData.modifyname1);
  // });


  // test('Search Consignee Record in the Page', async () => {
  //   await partyPage.searchCreatedParty(partyTestData.role1, partyTestData.modifyname1);
  // });


  test('Create a OverSeas Agent Record', async () => {
    await partyPage.selectRole(partyTestData.role2);
    await partyPage.expectNameRequiredValidation1();
    await partyPage.createParty(partyTestData.name2);
    await partyPage.fillAddress(partyTestData.address2C);
    await partyPage.contactTabDetails(partyTestData.contact2C);
  });



  // test('Clear the Page after creating the Record', async () => {
  //   await partyPage.searchCreatedParty(partyTestData.role, partyTestData.modifyname);
  //   await partyPage.clickClear();
  // });


});
