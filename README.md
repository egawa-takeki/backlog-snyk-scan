# Snyk Backlog Git CI/CD Test Project

このプロジェクトは、**Backlog Git + Snyk自動スキャン**のテスト用に作成された**意図的に脆弱性を含む**アプリケーションです。

⚠️ **警告**: このコードには重大なセキュリティ脆弱性が含まれています。**すべてのシークレットはダミー値です。**本番環境では絶対に使用しないでください！

## アーキテクチャ

```
Backlog Git (push)
  ↓ Webhook (IP制限: Backlog公式IPのみ)
API Gateway (POST /webhook)
  ↓ IP検証（リソースポリシー）
Lambda (Python 3.12)
  ↓ ペイロード解析 + CodeBuild起動
CodeBuild (BUILD_GENERAL1_MEDIUM)
  ├─ git clone via SSH (Backlog Git)
  ├─ cd app/
  ├─ npm install
  ├─ snyk test (依存関係スキャン)
  ├─ snyk monitor (結果をSnyk Web UIに送信)
  └─ snyk code test (コードスキャン)
  ↓ JSONレポート生成
S3 Bucket (アーティファクト保存)
  ↓ (完了時)
EventBridge Rule
  ↓ CodeBuild State Change
Lambda (Notification Handler)
  ↓ S3からJSONレポート取得・解析
SNS Topic
  ↓
Amazon Q Developer (旧AWS Chatbot)
  ↓
Slack Channel (簡易サマリー通知)

詳細結果: CloudWatch Logs + Snyk Web UI + S3アーティファクト
```

### セキュリティ設計

**認証方式**:
- ✅ **API Gateway IP制限**: Backlog公式IP（15個）のみ許可
- ⚠️ **Webhook署名検証**: Backlogは署名機能を提供していないため未実装

**制限事項**:
- Backlogの公式IPレンジからの不正リクエストは完全には防げません
- より高いセキュリティが必要な場合は、VPCエンドポイントやWAFの追加を推奨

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
    ├── provider.tf             # Terraformプロバイダー設定
    ├── api-gateway.tf          # Webhook受信エンドポイント（IP制限付き）
    ├── lambda.tf               # Lambda関数（Webhook + 通知）
    ├── codebuild.tf            # Snykスキャン実行
    ├── iam.tf                  # IAM権限設定
    ├── ssm-parameters.tf       # Parameter Store (SecureString)
    ├── cloudwatch.tf           # ログ・アラート
    ├── eventbridge.tf          # CodeBuild完了イベント処理
    ├── sns.tf                  # Slack通知用SNSトピック
    ├── variables.tf            # 変数定義
    ├── outputs.tf              # アウトプット定義
    ├── terraform.tfvars.example
    ├── lambda/
    │   ├── trigger.py          # Webhook処理Lambda
    │   └── notification_handler.py  # 通知処理Lambda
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
# terraform.tfvars を編集:
#   - aws_region: デプロイ先リージョン
#   - project_name: プロジェクト名
#   - git_repo_url: Backlog GitのSSH URL
#   - snyk_org_id: Snyk組織ID（Web UIから取得）

# インフラ作成
terraform apply

# Snyk APIトークンを設定
# Snyk Web UI → Settings → General → Service accounts から取得
aws ssm put-parameter \
  --name "/YOUR_PROJECT_NAME/snyk-api-token" \
  --value "YOUR_SNYK_TOKEN" \
  --type SecureString \
  --overwrite

# Backlog Git SSH秘密鍵を設定
# 事前にSSH鍵ペアを生成し、公開鍵をBacklogに登録しておく
ssh-keygen -t rsa -b 4096 -f ~/.ssh/id_rsa_backlog -N ""
# 公開鍵をBacklog → 個人設定 → 公開鍵 に登録

aws ssm put-parameter \
  --name "/YOUR_PROJECT_NAME/backlog-git-ssh-key" \
  --value "$(cat ~/.ssh/id_rsa_backlog)" \
  --type SecureString \
  --overwrite

# Webhook URLを確認
terraform output webhook_url
```

### 3. Backlogでの設定

1. Backlogプロジェクト設定 → Git → Webhook
2. Webhook URLを追加（terraform outputで取得したURL）
3. HTTPメソッド: POST
4. イベント: Pushイベントを選択
5. 保存

### 4. Amazon Q Developer (Slack通知) の設定

Snykスキャン結果の簡易サマリーをSlackで受け取るために、Amazon Q Developerを設定します。

```bash
# SNSトピックARNを確認
terraform output sns_topic_arn
```

**手動設定手順**:

1. **Amazon Q Developerコンソールを開く**
   - URL: https://console.aws.amazon.com/chatbot/

2. **Slackワークスペースを接続**
   - 「Configure new client」をクリック
   - 「Slack」を選択
   - Slackワークスペースで認証

3. **チャンネル設定を作成**
   - 「Configure new channel」をクリック
   - 設定項目:
     * **Configuration name**: `snyk-cicd-notifications`
     * **Slack channel**: 通知を受け取りたいチャンネルを選択
     * **IAM role**: 新規作成または既存のReadOnlyAccessロールを使用
     * **Channel guardrails**: デフォルトのまま
     * **SNS topics**: 上記で確認したSNSトピックARNを追加
     * **Region**: デプロイしたリージョン (例: ap-northeast-1)

4. **設定を保存**

5. **テスト実行**
   ```bash
   # CodeBuildを手動実行してテスト
   aws codebuild start-build --project-name YOUR_PROJECT_NAME-snyk-scan
   ```

6. **Slackで通知を確認**
   - ビルド完了後、Slackチャンネルに通知が届きます
   - 通知には以下が含まれます:
     * 📦 依存関係スキャン結果（重要度別カウント）
     * 💻 コードスキャン結果（重要度別カウント）
     * 🔗 CloudWatch LogsとCodeBuildへのリンク

**通知フォーマット例**:
```
🔍 Snykセキュリティスキャン 完了

プロジェクト: snyk-cicd-test-snyk-scan
ビルドID: 12345678-abcd-1234-efgh-123456789012

📦 依存関係スキャン結果:
  🔴 Critical: 3件
  🟠 High: 5件
  🟡 Medium: 12件
  🟢 Low: 8件
  📊 合計: 28件

💻 コードスキャン結果:
  🟠 High: 7件
  🟡 Medium: 10件
  🟢 Low: 15件
  📊 合計: 32件

Next Steps:
• CodeBuildで詳細を確認
• CloudWatch Logsで完全なログを表示
• Snyk Web UIで詳細な脆弱性情報を確認してください

Tags: Snyk | Security | snyk-cicd-test-snyk-scan | Success | High

📬 Custom notification delivered by Amazon Q Developer in chat applications.
```

## Snykスキャン

### 自動スキャン（Backlog Webhook連携）

Backlog Gitにプッシュすると、自動的にSnykスキャンが実行されます。

- **対象**: `app/` ディレクトリのみ
- **スキャン内容**:
  - 依存関係の脆弱性スキャン (`snyk test`)
  - Snyk Web UIへの結果送信 (`snyk monitor`)
  - コードの脆弱性スキャン (`snyk code test`)
- **結果**:
  - CloudWatch Logsにスキャン結果を保存
  - Snyk Web UIで結果を確認可能（Projects画面）

### 手動スキャン

```bash
cd app
snyk auth YOUR_SNYK_TOKEN
snyk test                  # 依存関係スキャン
snyk code test            # コードスキャン
```

### CodeBuildの手動実行

```bash
# プロジェクト名はterraform.tfvarsのproject_nameで決まります
aws codebuild start-build --project-name YOUR_PROJECT_NAME-snyk-scan
```

### ログの確認

```bash
# Lambda実行ログ
aws logs tail /aws/lambda/YOUR_PROJECT_NAME-webhook-handler --follow

# CodeBuild実行ログ
aws logs tail /aws/codebuild/YOUR_PROJECT_NAME-snyk-scan --follow

# API Gateway実行ログ
aws logs tail /aws/apigateway/YOUR_PROJECT_NAME-webhook-api --follow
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

| リソース | 仕様 | 用途 |
|---------|------|------|
| **API Gateway** | REST API v1 | Webhook受信（IP制限付き） |
| **Lambda (Webhook)** | Python 3.12, 256MB | CodeBuild起動 |
| **Lambda (Notification)** | Python 3.12, 256MB, 60s timeout | S3からレポート取得・解析・通知 |
| **CodeBuild** | BUILD_GENERAL1_MEDIUM | Snykスキャン実行 |
| **S3 Bucket** | バージョニング有効、30日保持 | スキャンレポート保存（JSON） |
| **EventBridge** | CodeBuild State Change | ビルド完了イベント検知 |
| **SNS Topic** | Standard | Slack通知配信 |
| **Amazon Q Developer** | Slack統合 | カスタム通知表示 |
| **Parameter Store** | SecureString | トークン/SSH鍵保存（KMS暗号化） |
| **CloudWatch Logs** | 7日保持 | ログ保存 |
| **CloudWatch Alarms** | Lambda/CodeBuild | 失敗アラート |
| **IAM** | 最小権限 | アクセス制御 |


### セキュリティ対策

| 対策 | 実装方法 | 備考 |
|------|---------|------|
| ✅ **IP制限** | API Gatewayリソースポリシー | Backlog公式15個のIPのみ許可 |
| ✅ **認証情報保護** | Parameter Store SecureString | KMS暗号化 |
| ✅ **最小権限** | IAM Roles/Policies | リソース単位で制限 |
| ✅ **SSH認証** | Git clone via SSH | HTTPS + API keyより安全 |
| ✅ **VPCレス** | サーバーレス構成 | 攻撃面を最小化 |

**注意**: IP制限はAPI Gateway層で実施されるため、Lambda実行前にブロックされます。

## トラブルシューティング

### Webhook が動作しない（403 Forbidden）

**原因**: IP制限により、許可されていないIPからのアクセスがブロックされています。

**確認方法**:
```bash
# 現在のIPを確認
curl https://checkip.amazonaws.com

# API Gateway実行ログを確認
aws logs tail /aws/apigateway/YOUR_PROJECT_NAME-webhook-api --follow
```

**解決方法**:
- Backlog公式IPからのリクエストのみが許可されます
- テスト用に一時的にIPを追加する場合は `infra/api-gateway.tf` を編集

### CodeBuild が失敗する

**1. Git clone エラー**:
```bash
# SSH鍵が正しく設定されているか確認
aws ssm get-parameter --name "/YOUR_PROJECT_NAME/backlog-git-ssh-key" --with-decryption

# Backlogに公開鍵が登録されているか確認
```

**2. Snyk認証エラー**:
```bash
# Snyk APIトークンが正しく設定されているか確認
aws ssm get-parameter --name "/YOUR_PROJECT_NAME/snyk-api-token" --with-decryption
```

**3. CodeBuildログを確認**:
```bash
aws logs tail /aws/codebuild/YOUR_PROJECT_NAME-snyk-scan --follow
```

### CodeBuild がQUEUEDで止まる

**原因**: リージョンの`BUILD_GENERAL1_MEDIUM`容量不足

**解決方法**:
- 数分待つ
- または `infra/codebuild.tf` で `compute_type = "BUILD_GENERAL1_LARGE"` に変更

### Snykスキャンで脆弱性が検出されない

このプロジェクトは意図的に脆弱性を含んでいます。正常に動作していれば**17種類以上のコード脆弱性**と**8個の依存関係脆弱性**が検出されます。

### Terraform apply エラー

**MFA/認証エラー**:
```bash
# AWS認証状態を確認
aws sts get-caller-identity
```

**State lock エラー**:
```bash
# ロックファイルを削除
cd infra
rm -f .terraform.tfstate.lock.info
```

## クリーンアップ

```bash
cd infra
terraform destroy
```

## ライセンス

このプロジェクトは教育・テスト目的でのみ使用してください。

