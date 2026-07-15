/**
 * 静的ページからのPOSTリクエストを受け付けるAPIエンドポイント
 */
function doPost(e) {
  let responseData = {};

  try {
    // フロントエンドから送られてきたJSONパース
    const jsonString = e.postData.contents;
    const requestData = JSON.parse(jsonString);
    const action = requestData.action; // 'send' または 'verify'
    const email = requestData.email;

    if (action === 'send') {
      // --- OTP送信処理 ---
      if (!email) throw new Error('メールアドレスが必要です。');
      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      const cache = CacheService.getScriptCache();
      cache.put(email, otp, 600); // 10分

      const subject = '【ログイン】ワンタイムパスワードのご案内';
      const body = `パスワード: ${otp}\n\n※有効期限は10分間です。`;
      MailApp.sendEmail(email, subject, body);

      responseData = { success: true, message: 'OTPを送信しました。' };

    } else if (action === 'verify') {
      // --- OTP検証処理 ---
      const inputOtp = requestData.otp;
      const cache = CacheService.getScriptCache();
      const savedOtp = cache.get(email);

      if (!savedOtp || savedOtp !== inputOtp) {
        responseData = { success: false, message: 'OTPが正しくないか、有効期限切れです。' };
      } else {
        cache.remove(email); // 使い捨て
        responseData = { success: true, data: 'ログインに成功しました！' };
      }

    } else {
      throw new Error('無効なアクションです。');
    }

  } catch (error) {
    responseData = { success: false, message: error.toString() };
  }

  // ★超重要: CORS（クロスドメイン制限）を回避し、プレーンなJSONを返却する
  return ContentService.createTextOutput(JSON.stringify(responseData))
    .setMimeType(ContentService.MimeType.JSON);
}