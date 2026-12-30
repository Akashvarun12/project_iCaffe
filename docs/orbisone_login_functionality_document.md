# OrbisOne Login Functional Document

## 1. Objective

This document defines the complete OrbisOne login functionality that must be automated and validated in the Playwright project. It covers:

- login page URL
- page object class structure
- utility class for storing URL and credentials
- positive and negative login scenarios
- failures, issue highlighting, and expected messages

## 2. Application URL

The login page URL must be stored centrally in a utility/config class.

Shared URL:

http://orbisone.in/Access/Auth/Login

Implementation reference:

`utils/orbisoneLoginConfig.ts`

```ts
export class OrbisOneLoginConfig {
  public static readonly baseURL: string = 'http://orbisone.in/Access/Auth/Login';
  public static readonly validUsername: string = 'shivam';
  public static readonly validPassword: string = 'Shivam@123';
}
```

## 3. Page Object Class

The page class must start with `OrbisOne` and encapsulate all login page locators and user actions.

Implemented reference:

`pages/orbisoneLoginPage.ts`

### Page locators

| UI Component | Locator |
| --- | --- |
| Login form | `#loginForm` |
| Username textbox | `#UserName` |
| Password textbox | `#Password` |
| Captcha textbox | `#Captcha` |
| Captcha refresh button | `#btnRefresh` |
| Forgot password link | `a[href="/Access/Auth/ForgotPassword"]` |
| Remember me checkbox | `#RememberMe` |
| Sign in button | `button[type="submit"]` |
| Username field error message | `span[data-valmsg-for="UserName"]` |
| Password field error message | `span[data-valmsg-for="Password"]` |
| Captcha field error message | `span[data-valmsg-for="Captcha"]` |

### Actions

The page object must expose:

- `openLoginPage()`
- `enterUsername(username)`
- `enterPassword(password)`
- `enterCaptcha(captcha)`
- `clickRefreshCaptcha()`
- `clickForgotPassword()`
- `toggleRememberMe()`
- `clickLogin()`
- `login(username, password, captcha)`
- `getUsernameErrorText()`
- `getPasswordErrorText()`
- `getCaptchaErrorText()`
- `getFormErrorText()`

## 4. Valid Credentials

The valid credentials requested for the scenario are:

```text
Username: shivam
Password: Shivam@123
```

These values must be stored in the utility/config file and reused by the test suite.

## 5. Test Suite Design

The test suite file for the login scenario should be named in the OrbisOne pattern and start with `orbisone`.

Implemented reference:

`tests/orbisoneLoginTestCase.spec.ts`

## 6. Positive scenarios

### TC01 - Valid login

Input:

- username: `shivam`
- password: `Shivam@123`
- captcha: valid captcha from page

Expected Result:

- User is redirected to the post-login page or application dashboard.
- The login page form disappears or session is created successfully.

### TC02 - Remember me enabled

Input:

- username: `shivam`
- password: `Shivam@123`
- captcha: valid captcha
- remember me enabled

Expected Result:

- Login success is not blocked.
- Session remains safe and persistent after the browser session check.

## 7. Negative scenarios

### TC03 - Invalid password

Input:

- username: `shivam`
- password: `WrongPassword@123`
- captcha: valid captcha

Expected Result:

- Login fails.
- Validation summary or form error message should report an authentication mismatch.

### TC04 - Invalid username

Input:

- username: `invalidUser`
- password: `Shivam@123`
- captcha: valid captcha

Expected Result:

- Login fails.
- Validation summary should reveal invalid user or authentication error.

### TC05 - Blank username

Input:

- username: empty string
- password: `Shivam@123`
- captcha: valid captcha

Expected Result:

- Username validation error appears.
- Login should not proceed.

Exact validation field message from the HTML:

`User Name Required`

### TC06 - Blank password

Input:

- username: `shivam`
- password: empty string
- captcha: valid captcha

Expected Result:

- Password validation error appears.
- Login should not proceed.

Exact validation field message from HTML:

`Password Required`

### TC07 - Blank captcha

Input:

- username: `shivam`
- password: `Shivam@123`
- captcha: empty string

Expected Result:

- Captcha validation error appears.
- Login should not proceed.

Exact validation field message from HTML:

`CaptchaText Required`

### TC08 - Invalid captcha

Input:

- username: `shivam`
- password: `Shivam@123`
- captcha: wrong value

Expected Result:

- Login fails.
- Validation feedback should mention captcha is invalid or wrong.

### TC09 - Forgot password link

Action:

- clicking the forgot password link

Expected Result:

- Browser navigates to `/Access/Auth/ForgotPassword`.

### TC10 - Captcha refresh

Action:

- clicking `#btnRefresh`

Expected Result:

- New captcha image should be loaded from `/Access/Auth/GetCaptchaImage?_=` without page crash.

## 8. Functional Behavior to Validate

The following behavior must be validated as part of the login workflow:

1. Login page opens from the configured URL.
2. Username field is visible and enters user id.
3. Password field is visible and masked.
4. Captcha field is visible and required.
5. Refresh captcha button updates the CAPTCHA source.
6. Remember-me checkbox remains UI-visible.
7. Forgot password anchor leads to correct page.
8. Invalid credential attempt displays validation or auth error.
9. Blank field attempts show field-level validation messages.
10. Login attempt should be blocked when captcha is blank or wrong.
11. Successful login enters the application without leaving the same login page URL.

## 9. Error and Issue Highlighting

Issues should be captured as test evidence and mapped to the right UI area.

### Issue categories

#### 1. Locator issue

If the test fails because a locator could not be found, highlight:

- `#UserName`
- `#Password`
- `#Captcha`
- `#btnRefresh`
- `#RememberMe`
- `#loginForm`
- `button[type="submit"]`

#### 2. Field validation issue

If validation messages are missing, highlight:

- `span[data-valmsg-for="UserName"]`
- `span[data-valmsg-for="Password"]`
- `span[data-valmsg-for="Captcha"]`

Expected messages:

- `User Name Required`
- `Password Required`
- `CaptchaText Required`

#### 3. Authentication issue

If valid credentials are supplied but login fails, highlight:

- incorrect password
- invalid username
- server authentication response
- incorrect captcha
- blocked account / 7 invalid attempts logic

#### 4. Captcha issue

If the captcha reload or captcha validation fails, highlight:

- captcha image source `/Access/Auth/GetCaptchaImage`
- image refresh button `#btnRefresh`
- field `#Captcha`
- captcha server-side validator

#### 5. Navigation issue

If forgot password link does not navigate correctly, highlight:

- link href `/Access/Auth/ForgotPassword`
- route mismatch
- redirect chain issue

#### 6. Session issue

If after successful login, the user is not redirected, highlight:

- form action `/Access/Auth/Login`
- response status
- session cookie
- app redirect target

## 10. Recommended Evidence Collection

For every test case, capture:

- browser screenshot on failure
- page URL before and after submit
- relevant field errors
- response status
- validation summary message
- captcha refresh image URL
- login route or dashboard route

## 11. Execution Guidance

Do not run tests in this repository step unless requested by the user. The page object and test suite are ready to extend with a real captcha answer and validation assertions once the site is accessible in the test environment.

## 12. Summary

The OrbisOne login functionality should be implemented through a central URL utility, one OrbisOne-specific page class, and one OrbisOne-specific test suite. The coverage should include valid login, remember me, invalid credentials, required field validation, forced captcha handling, captcha refresh, and forgot password navigation.
