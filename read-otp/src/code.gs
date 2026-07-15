/**
 * 静的ページからのGETリクエストを受け付け、最新のOTPをJSONで返却する
 */
function doGet(e) {
    let responseData = '------';

    try {
        // 過去1分間のタイムスタンプを計算
        const oneMinuteAgo = Math.floor((Date.now() - 60 * 1000) / 1000);
        const searchQuery = `is:unread subject:"【ログイン】ワンタイムパスワードのご案内" after:${oneMinuteAgo}`;

        // Gmailを検索
        const threads = GmailApp.search(searchQuery, 0, 1);

        if (threads.length === 0) {
            console.log('過去1分以内に届いた未読のOTPメールは見つかりませんでした。');
        } else {
            const messages = threads[0].getMessages();
            const latestMessage = messages[messages.length - 1];
            const body = latestMessage.getPlainBody();

            const otpMatch = body.match(/\d{6}/);

            if (!otpMatch) {
                console.log('メールは見つかりましたが、OTPコードを抽出できませんでした。');
            } else {
                const otpCode = otpMatch[0];

                // ★OTPが見つかったので、対象のメールを既読にする
                latestMessage.markRead();

                responseData = otpCode;
            }
        }
    } catch (error) {
        console.log('error: ' + error.toString());
        responseData = { success: false, message: error.toString() };
    }

    return ContentService.createTextOutput(responseData)
        .setMimeType(ContentService.MimeType.TEXT);
}