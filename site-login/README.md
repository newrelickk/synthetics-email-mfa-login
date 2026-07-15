# テスト用ログインサイト

本リポジトリに記載されているSyntheticsテストをテストするためのログインサイトのコードが含まれます。テスト用のサイトを構築しない場合はこちらのフォルダ記載の手順は不要です。

# 必要な環境
- Googleアカウント
  - 既存のGoogleアカウントではなく、独立したGoogleアカウントが推奨されます。
- htmlをPublicに公開できる任意の環境

# 展開手順
1. Google Apps Script(GAS)の展開
   1. Google Driveで、Google Apps Scriptのファイルを新規作成する。![](./images/new-gas.png)
   2. [./src/code.gs](./src/code.gs])のコードをコピーして保存する。
   3. デプロイ > 新しいデプロイを選択。
   4. ギアアイコンから「ウェブアプリ」を選択。 ![デプロイ設定](./images/deploy-settings.png)
   5. アクセスできるユーザを「全員」にしてデプロイする。
      1. 初回デプロイ時は途中セキュリティアラートが表示される。「Advanced」を開き、「Go to <ファイル名> (unsafe)」をクリックしてアクセス権の付与等行いデプロイする。![アラート1](./images/deploy-alert1.png) ![アラート2](./images/deploy-alert2.png)
      2. デプロイが完了するとアクセスのためのURLが表示されるのでコピーしてください。
2. HTMLの編集と展開
   1. [./src/login.html](./src/login.html)を開く。
   2. 36行目の **GAS_API_URL** の変数に先ほどデプロイしたGASのURLを設定する。
   3. 任意のサイトに保存したlogin.htmlをデプロイする。

# 注意事項
GASでHTML自体を公開できますが、本テストサイトではGASはAPIのみの提供となっています。背景として、GASで出力されたHTMLファイルはセキュリティ対策が施されており、Syntheticsテストから操作しようとすると非常にスクリプトが複雑になるため利用していません。


