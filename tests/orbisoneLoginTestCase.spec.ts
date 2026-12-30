import { test, expect } from '@playwright/test';
import { OrbisOneLoginPage } from '../pages/orbisoneLoginPage';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';


test.describe('OrbisOne login page full coverage', () => {
  let loginPage: OrbisOneLoginPage;
  test.beforeEach(async ({ page }, testInfo) => {
    await page.goto(OrbisOneLoginConfig.baseURL);
    loginPage = new OrbisOneLoginPage(page);
  });


  test.describe('Smoke', { tag: '@smoke' }, () => {
    test('TC01 - Positive: login with valid user name and password', async ({ page }) => {
      await loginPage.loginWithSessionConflictHandling(
        OrbisOneLoginConfig.validUsername,
        OrbisOneLoginConfig.validPassword);
      await expect(page).not.toHaveURL(/\/Access\/Auth\/Login$/);
      await loginPage.logout();
    });
  });


  test.describe('Regression', { tag: '@regression' }, () => {
    test('TC02 - Positive: login with valid credentials and remember me enabled', async ({ page }) => {
      await loginPage.loginWithSessionConflictHandling(
        OrbisOneLoginConfig.validUsername,
        OrbisOneLoginConfig.validPassword,
        true
      );
      await expect(page).not.toHaveURL(/\/Access\/Auth\/Login$/);
      await loginPage.logout();

    });


    test('TC03 - Negative: invalid password', async () => {
      await loginPage.login(
        OrbisOneLoginConfig.validUsername,
        'WrongPassword@123'
      );
      await expect.poll(() => loginPage.getFormErrorText()).toMatch(/invalid/i);
    });


    test('TC04 - Negative: invalid user name', async () => {
      await loginPage.login(
        'invalidUser',
        OrbisOneLoginConfig.validPassword);
      await expect.poll(() => loginPage.getFormErrorText()).toMatch(/invalid/i);
    });


    test('TC05 - Negative: blank user name', async () => {
      await loginPage.enterUsername('');
      await loginPage.enterPassword(OrbisOneLoginConfig.validPassword);
      await loginPage.clickLogin();
      await expect.poll(() => loginPage.getUsernameErrorText()).toContain('User Name Required');
    });


    test('TC06 - Negative: blank password', async () => {
      await loginPage.enterUsername(OrbisOneLoginConfig.validUsername);
      await loginPage.enterPassword('');
      await loginPage.clickLogin();
      await expect.poll(() => loginPage.getPasswordErrorText()).toContain('Password Required');
    });



    test('TC07 - Negative: forgot password link navigation', async ({ page }) => {
      await loginPage.clickForgotPassword();
      await expect(page).toHaveURL(/\/Access\/Auth\/ForgotPassword/);
    });


    test('TC08 - Positive: refresh captcha button changes image', async ({ page }) => {
      const captchaImage = page.locator('#imgcaptcha');
      const initialSource = await captchaImage.getAttribute('src');
      await expect(captchaImage).toHaveAttribute('src', /GetCaptchaImage/);

      await loginPage.clickRefreshCaptcha();
      await expect(captchaImage).toHaveAttribute('src', /_=/);
      await expect(captchaImage).not.toHaveAttribute('src', initialSource ?? '');
    });

  });

});
