import { expect, Locator, Page, test } from '@playwright/test';
import { OrbisOneLoginConfig } from '../utils/orbisoneLoginConfig';

export class OrbisOneLoginPage {
  private readonly usernameTextbox: Locator;
  private readonly passwordTextbox: Locator;
  private readonly refreshCaptchaButton: Locator;
  private readonly forgotPasswordLink: Locator;
  private readonly rememberMeCheckbox: Locator;
  private readonly signInButton: Locator;
  private readonly usernameError: Locator;
  private readonly passwordError: Locator;
  private readonly userProfile: Locator;
  private readonly logoutMenuItem: Locator;
  private readonly signOutOtherSessionCheckbox: Locator;
  private readonly alreadySignedInNotice: Locator;
  

  constructor(private readonly page: Page) {
    this.usernameTextbox = page.locator('#UserName');
    this.passwordTextbox = page.locator('#Password');
    this.refreshCaptchaButton = page.locator('#btnRefresh');
    this.forgotPasswordLink = page.locator('a[href="/Access/Auth/ForgotPassword"]');
    this.rememberMeCheckbox = page.locator('#RememberMe');
    this.signInButton = page.locator('button[type="submit"]');
    this.usernameError = page.locator('span[data-valmsg-for="UserName"]');
    this.passwordError = page.locator('span[data-valmsg-for="Password"]');
    this.userProfile = page.locator('.user-name');
    this.logoutMenuItem = page.locator('#user-drop').getByText('Sign Out', { exact: true });
    this.signOutOtherSessionCheckbox = page.getByLabel('Sign out that session and sign in here');
    this.alreadySignedInNotice = page.getByText('Already Signed In Elsewhere', { exact: true });

  }

  

  async enterUsername(username: string): Promise<void> {
    await expect(this.usernameTextbox).toBeVisible();
    await this.usernameTextbox.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await expect(this.passwordTextbox).toBeVisible();
    await this.passwordTextbox.fill(password);
  }

  
  async clickRefreshCaptcha(): Promise<void> {
    await this.refreshCaptchaButton.click();
  }

  async clickForgotPassword(): Promise<void> {
    await this.forgotPasswordLink.click();
  }

  async toggleRememberMe(): Promise<void> {
    await this.rememberMeCheckbox.check();
    await expect(this.rememberMeCheckbox).toBeChecked();
  }

  async clickLogin(): Promise<void> {
    await this.page.waitForTimeout(10000); // Wait for 1 second before clicking the login button
    await this.signInButton.click();
  }

  async login(
    username: string, 
    password: string,
  ): Promise<void> {
    await test.step('Enter username', async () => this.enterUsername(username));
    await test.step('Enter password', async () => this.enterPassword(password));
    await test.step('Submit login form', async () => this.clickLogin());
  }

  async loginWithValidCredentials(): Promise<void> {
    await this.login(OrbisOneLoginConfig.validUsername, OrbisOneLoginConfig.validPassword);
  }

  async loginWithSessionConflictHandling(
    username: string,
    password: string,
    rememberMe = false
  ): Promise<void> {
    await test.step('Handle an existing login session and allow time for CAPTCHA entry', async () => {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (await this.signOutOtherSessionCheckbox.isVisible()) {
          await expect(this.alreadySignedInNotice).toBeVisible();
          await expect(
            this.page.getByText(/This User Id is in use on another computer/i)
          ).toBeVisible();
          await expect(
            this.page.getByText(/Tick it, enter the password and captcha again/i)
          ).toBeVisible();
          await this.signOutOtherSessionCheckbox.check();
          await expect(this.signOutOtherSessionCheckbox).toBeChecked();
        }

        await this.enterUsername(username);
        await this.enterPassword(password);
        if (rememberMe) {
          await this.rememberMeCheckbox.check();
        }
        const captchaTextbox = this.page.getByRole('textbox', { name: /Enter (the code|Captcha)/i });
        await expect(captchaTextbox).toBeVisible();
        await this.page.waitForTimeout(7000);
        if (!(await captchaTextbox.inputValue()).trim()) {
          await this.page.pause();
        }
        await expect(
          captchaTextbox,
          'Enter the CAPTCHA in the headed browser before submitting the login form'
        ).not.toHaveValue('');
        await this.signInButton.click();
        await this.page.waitForTimeout(1500);

        if (!/\/Access\/Auth\/Login(?:\?|$)/i.test(this.page.url())) {
          break;
        }

        if (attempt === 1 || !(await this.signOutOtherSessionCheckbox.isVisible())) {
          break;
        }
      }

      await expect(this.page).not.toHaveURL(/\/Access\/Auth\/Login(?:\?|$)/);
    });
  }

  async getUsernameErrorText(): Promise<string> {
    return (await this.usernameError.textContent()) ?? '';
  }

  async getPasswordErrorText(): Promise<string> {
    return (await this.passwordError.textContent()) ?? '';
  }


  async getFormErrorText(): Promise<string> {
    return (await this.page.locator('[data-valmsg-summary="true"]').textContent()) ?? '';
  }


async logout(): Promise<void> {
    await test.step('Log out of OrbisOne', async () => {
      await expect(this.userProfile).toBeVisible();
      await this.userProfile.click();
      await expect(this.logoutMenuItem).toBeVisible();
      await this.logoutMenuItem.click();
      await expect(this.page).toHaveURL(/\/Access\/Auth\/Login(?:\?|$)/);
    });
  }

}
