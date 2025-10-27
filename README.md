# Snyk CI/CD Test Project

> 🔒 **SECURITY NOTICE**: This is a **vulnerable demo application** for security testing.  
> **ALL SECRETS AND API KEYS ARE DUMMY/FAKE VALUES** - They have no actual functionality.  
> This project demonstrates Snyk security scanning with Backlog Git webhooks.

このプロジェクトは、**Backlog Git + Snyk自動スキャン**のテスト用に作成された**意図的に脆弱性を含む**アプリケーションです。

⚠️ **警告**: このコードには重大なセキュリティ脆弱性が含まれています。**すべてのシークレットはダミー値です。**本番環境では絶対に使用しないでください！

## アーキテクチャ

```
Backlog Git (push)
  ↓ Webhook
API Gateway (POST /webhook)
  ↓ (29秒以内に即座にレスポンス)
Lambda (Webhook署名検証 + CodeBuild起動)
  ↓
CodeBuild (タイムアウトなし)
  ├─ git clone (Backlog Git)
  ├─ cd app/
  ├─ npm install
  ├─ snyk test (依存関係スキャン)
  └─ snyk code test (コードスキャン)
  ↓
CloudWatch Logs (スキャン結果保存)
```

## プロジェクト構成

```
snyk-cicd-test/
├── app/                         # アプリケーションコード（Snykスキャン対象）
│   ├── app.js                  # 脆弱なExpressアプリケーション
│   ├── package.json            # 脆弱な依存関係を含む
│   ├── auth.js                 # 脆弱な認証モジュール
│   ├── vulnerable-crypto.js    # 脆弱な暗号化モジュール
│   ├── config-secrets.js       # ハードコードされた機密情報
│   └── node_modules/
│
└── infra/                      # インフラストラクチャコード（Terraform）
    ├── api-gateway.tf          # Webhook受信エンドポイント
    ├── lambda.tf               # CodeBuild起動用Lambda
    ├── codebuild.tf            # Snykスキャン実行
    ├── iam.tf                  # IAM権限設定
    ├── ssm-parameters.tf       # Parameter Store (SecureString)
    ├── cloudwatch.tf           # ログ・アラート
    ├── variables.tf            # 変数定義
    ├── outputs.tf              # アウトプット定義
    ├── terraform.tfvars.example
    ├── lambda/
    │   └── trigger.py          # Lambda関数コード
    ├── buildspec.yml           # CodeBuild実行定義
    └── README.md               # インフラドキュメント
```

## 含まれる脆弱性

### コードレベルの脆弱性 (17種類)

1. **SQLインジェクション** - ユーザー入力を直接SQLクエリに埋め込み
2. **XSS (クロスサイトスクリプティング)** - サニタイズなしでHTMLに出力
3. **コマンドインジェクション** - exec()でユーザー入力を実行
4. **パストラバーサル** - ファイルパスの検証なし
5. **RCE (リモートコード実行)** - eval()の使用
6. **SSRF (Server-Side Request Forgery)** - 検証なしでURLリクエスト
7. **弱い暗号化** - MD5ハッシュの使用
8. **認証バイパス** - クエリパラメータのみで認証チェック
9. **ReDoS** - 脆弱な正規表現
10. **HTTPヘッダーインジェクション** - ヘッダー値の検証なし
11. **XXE (XML External Entity)** - 安全でないXMLパーサー
12. **オープンリダイレクト** - リダイレクト先の検証なし
13. **IDOR (Insecure Direct Object Reference)** - 権限チェックなし
14. **NoSQLインジェクション** - オブジェクトインジェクション
15. **Prototype Pollution** - 安全でないマージ操作
16. **情報漏洩** - 環境変数と機密情報の露出
17. **Mass Assignment** - ユーザー制御可能な管理者フラグ

### 依存関係の脆弱性 (8パッケージ)

- `lodash@4.17.15` - Prototype Pollution
- `request@2.88.0` - 非推奨、複数の脆弱性
- `xmldom@0.1.27` - XXE脆弱性 (CVE-2021-21366)
- `serialize-javascript@2.1.0` - RCE脆弱性
- `moment@2.19.1` - ReDoS脆弱性
- `jquery@2.1.4` - XSS脆弱性
- `node-fetch@1.7.3` - 情報漏洩
- `tar@4.4.1` - 任意ファイル上書き

### 機密情報のハードコード

- APIキー（Stripe, Twilio, SendGrid, OpenAI等）
- AWS認証情報
- データベースパスワード
- JWT秘密鍵
- OAuth認証情報
- プライベートキー

## セットアップ

### 1. ローカルでのアプリケーション起動

```bash
cd app
npm install
npm start
```

アプリケーションは `http://localhost:3000` で起動します。

### 2. AWS インフラのデプロイ

詳細は `infra/README.md` を参照してください。

```bash
cd infra

# 初期化
terraform init

# 変数ファイル作成
cp terraform.tfvars.example terraform.tfvars
# terraform.tfvars を編集（git_repo_urlを設定）

# インフラ作成
terraform apply

# Snyk APIトークンを設定
aws ssm put-parameter \
  --name "/snyk-cicd-test/snyk-api-token" \
  --value "YOUR_SNYK_TOKEN" \
  --type SecureString \
  --overwrite

# Backlog Git SSH秘密鍵を設定（プライベートリポジトリの場合）
# 事前にSSH鍵ペアを生成し、公開鍵をBacklogに登録しておく
aws ssm put-parameter \
  --name "/snyk-cicd-test/backlog-git-ssh-key" \
  --value "$(cat ~/.ssh/id_rsa_backlog)" \
  --type SecureString \
  --overwrite

# Webhook シークレットを設定
aws ssm put-parameter \
  --name "/snyk-cicd-test/backlog-webhook-secret" \
  --value "$(openssl rand -hex 32)" \
  --type SecureString \
  --overwrite

# Webhook URLを確認
terraform output webhook_url
```

### 3. Backlogでの設定

1. Backlogプロジェクト設定 → Webhook
2. Webhook URLを追加（terraform outputで取得したURL）
3. HTTPメソッド: POST
4. 署名シークレット: Parameter Storeに設定した値
5. イベント: Pushイベントを選択

## Snykスキャン

### 自動スキャン（Backlog Webhook連携）

Backlog Gitにプッシュすると、自動的にSnykスキャンが実行されます。

- **対象**: `app/` ディレクトリのみ
- **スキャン内容**:
  - 依存関係の脆弱性スキャン (`snyk test`)
  - コードの脆弱性スキャン (`snyk code test`)
- **結果**: CloudWatch Logsに保存

### 手動スキャン

```bash
cd app
snyk auth YOUR_SNYK_TOKEN
snyk test                  # 依存関係スキャン
snyk code test            # コードスキャン
```

### CodeBuildの手動実行

```bash
aws codebuild start-build --project-name snyk-cicd-test-snyk-scan
```

### ログの確認

```bash
# Lambda実行ログ
aws logs tail /aws/lambda/snyk-cicd-test-webhook-handler --follow

# CodeBuild実行ログ
aws logs tail /aws/codebuild/snyk-cicd-test-snyk-scan --follow
```

## 脆弱なエンドポイント一覧

- `GET /user/:id` - SQLインジェクション
- `GET /search?q=` - XSS
- `GET /ping?host=` - コマンドインジェクション
- `GET /download?file=` - パストラバーサル
- `POST /calculate` - RCE (eval)
- `GET /fetch-url?url=` - SSRF
- `POST /hash-password` - 弱い暗号化
- `GET /admin?admin=1` - 認証バイパス
- `GET /validate-email?email=` - ReDoS
- `GET /set-language?lang=` - HTTPヘッダーインジェクション
- `POST /parse-xml` - XXE
- `GET /redirect?url=` - オープンリダイレクト
- `GET /user-profile/:userId` - IDOR
- `POST /login` - NoSQLインジェクション
- `POST /merge-options` - Prototype Pollution
- `GET /debug` - 情報漏洩
- `POST /upload` - 検証なしファイルアップロード
- `POST /create-user` - Mass Assignment

## AWSインフラストラクチャ

### サーバーレス構成（VPC不要）

- **API Gateway (REST API)** - Webhook受信（IP制限付き）
- **Lambda (Python 3.11)** - CodeBuild起動
- **CodeBuild** - Snykスキャン実行
- **SSM Parameter Store** - SecureStringでトークン保存
- **CloudWatch Logs** - ログ保存
- **CloudWatch Alarms** - 失敗アラート
- **IAM Roles/Policies** - 最小権限

### コスト見積もり

- 月$1以下（無料枠内で大部分カバー）

### セキュリティ対策

✅ **API Gateway IP制限**（Backlog公式36個のIPのみ許可）
✅ **Webhook署名検証**（必須化）
✅ **Parameter Store SecureString**（KMS暗号化）
✅ **IAM最小権限**
✅ **VPC不要のサーバーレス構成**

IP制限はAPI Gatewayのリソースポリシーで実施されるため、Lambda実行前にブロックされます。

## トラブルシューティング

### Webhook が動作しない

1. Lambda実行ログを確認
2. Backlogの署名シークレットとParameter Storeの値が一致しているか確認
3. API Gateway URLが正しいか確認

### CodeBuild が失敗する

1. Snyk APIトークンが正しく設定されているか確認
2. git_repo_url が正しいか確認
3. CodeBuildログを確認

### Snykスキャンで脆弱性が検出されない

このプロジェクトは意図的に脆弱性を含んでいます。正常に動作していれば17個以上の脆弱性が検出されます。

## クリーンアップ

```bash
cd infra
terraform destroy
```

## ライセンス

このプロジェクトは教育・テスト目的でのみ使用してください。

