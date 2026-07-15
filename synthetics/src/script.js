var assert = require('assert');

// =============================================================================
// 設定（環境に応じてここだけ書き換えればよい）
// =============================================================================
const CONFIG = {
  loginUrl: '<TODO ログインページのURL>',
  otpCodeUrl: '<TODO ワンタイムパスワードを取得するAPIのURL>',
  targetEmail: '<TODO ワンタイムパスワード送信先のメールアドレス>',

  timeouts: {
    element: 10000,   // 要素待機のデフォルト（ms）
    newTab: 10000,    // 新規タブ生成待機（ms）
    otpPoll: 60000,   // OTP 監視全体のタイムアウト（ms）
  },

  otp: {
    intervalMs: 10000,      // OTP 照会間隔（ms）
    pattern: /^\d{6}$/,     // 期待する OTP の形式（6桁数字）
  },

  postClickDelayMs: 3000,   // ボタンクリック後の遷移待ち（ms）
  successText: '認証完了！',
};

// =============================================================================
// 補助関数
// =============================================================================

// 指定したミリ秒だけ待機する
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ロガー（プレフィックス付きで出力を統一）
const log = {
  info: (msg) => console.log(`[INFO] ${msg}`),
  otp: (msg) => console.log(`[OTP監視] ${msg}`),
  error: (msg) => console.error(`[ERROR] ${msg}`),
};

// 要素が出現するまで待機して取得する
async function waitForElement(locator, timeout = CONFIG.timeouts.element) {
  return $webDriver.wait($selenium.until.elementLocated(locator), timeout);
}

// id で指定した入力欄にテキストを入力する
async function typeInto(id, text, label = id) {
  const input = await waitForElement($selenium.By.id(id));
  await input.sendKeys(text);
  log.info(`${label} を入力しました。`);
}

// id で指定したボタンをクリックする
async function clickButton(id, label = id) {
  const button = await waitForElement($selenium.By.id(id));
  await button.click();
  log.info(`${label} をクリックしました。`);
}

// =============================================================================
// OTP 取得
// =============================================================================

// OTP 発行用 URL をポーリングし、6桁の OTP を取得する
async function getOtpValue() {
  await $webDriver.get(CONFIG.otpCodeUrl);

  const startTime = Date.now();
  log.otp(`${CONFIG.otpCodeUrl} の監視を開始します...`);

  while (Date.now() - startTime < CONFIG.timeouts.otpPoll) {
    const rawText = (
      await $webDriver.findElement($selenium.By.tagName('body')).getText()
    ).trim();
    log.otp(`取得値: "${rawText}"`);

    if (CONFIG.otp.pattern.test(rawText)) {
      log.otp('成功: 6桁のOTPを発見しました。');
      return rawText;
    }

    await delay(CONFIG.otp.intervalMs);
    await $webDriver.navigate().refresh();
  }

  throw new Error(
    '1分間待機しましたが、有効な6桁のOTPを取得できませんでした（タイムアウト）。'
  );
}

// =============================================================================
// ログインフローの各ステップ
// =============================================================================

// メールアドレスを入力して送信する
async function submitEmail() {
  await $webDriver.get(CONFIG.loginUrl);
  await typeInto('email', CONFIG.targetEmail, `メールアドレス (${CONFIG.targetEmail})`);
  await clickButton('btn-email', 'メール送信ボタン');
  await delay(CONFIG.postClickDelayMs);
}

// 新規タブを開いて OTP を取得し、元のタブに戻る
async function fetchOtpInNewTab(originalWindow, baseWindowCount) {
  await $webDriver.switchTo().newWindow('tab');

  // 新規タブが作成されるのを待つ
  await $webDriver.wait(
    async () =>
      (await $webDriver.getAllWindowHandles()).length === baseWindowCount + 1,
    CONFIG.timeouts.newTab
  );

  const otpValue = await getOtpValue();
  await $webDriver.switchTo().window(originalWindow);
  return otpValue;
}

// OTP を入力して送信する
async function submitOtp(otpValue) {
  await typeInto('otp', otpValue, 'OTP');
  await clickButton('btn-otp', 'OTP送信ボタン');
}

// 認証完了画面を検証する
async function verifySuccess() {
  const successElement = await waitForElement($selenium.By.id('step-success'));
  await $webDriver.wait(
    $selenium.until.elementIsVisible(successElement),
    CONFIG.timeouts.element
  );

  const successText = await successElement.getText();
  assert.strictEqual(
    successText,
    CONFIG.successText,
    '認証完了画面のテキストが一致しません'
  );
  log.info('認証完了を確認しました。');
}

// =============================================================================
// メイン処理
// =============================================================================
try {
  // デフォルトの Window Handle を保持する
  const originalWindow = await $webDriver.getWindowHandle();
  const baseWindowCount = (await $webDriver.getAllWindowHandles()).length;

  await submitEmail();
  const otpValue = await fetchOtpInNewTab(originalWindow, baseWindowCount);
  await submitOtp(otpValue);
  await verifySuccess();

  log.info('ログインフローが正常に完了しました。');
} catch (err) {
  log.error(`ログインフローが失敗しました: ${err.message}`);
  throw err;
}
