# Infrastructure as Code (Terraform)

このディレクトリには、Backlog Webhook → Snyk スキャンパイプラインのTerraformコードが含まれています。

## アーキテクチャ

```
Backlog Git (push)
  ↓ Webhook
API Gateway (POST /webhook)
  ↓ (29秒以内に即座にレスポンス)
Lambda (CodeBuild起動)
  ↓
CodeBuild (タイムアウトなし)
  ├─ git clone
  ├─ npm install
  ├─ snyk test (依存関係スキャン)
  └─ snyk code test (コードスキャン)
  ↓
CloudWatch Logs (結果保存)
```

## ファイル構成

```
infra/
├── api-gateway.tf       # Webhook受信エンドポイント
├── lambda.tf            # CodeBuild起動用Lambda
├── codebuild.tf         # Snykスキャン実行
├── iam.tf               # IAM権限設定
├── ssm-parameters.tf    # Parameter Store (SecureString)
├── cloudwatch.tf        # ログ・アラート
├── variables.tf         # 変数定義
├── outputs.tf           # 出力値定義
├── terraform.tfvars.example
├── lambda/
│   └── trigger.py       # Lambda関数コード
├── buildspec.yml        # CodeBuild実行定義
└── README.md
```

## 使用方法

### 1. 初期化

```bash
cd infra
terraform init
```

### 2. 変数ファイルの作成

```bash
cp terraform.tfvars.example terraform.tfvars
# terraform.tfvars を編集（特にgit_repo_url）
```

### 3. Terraformでインフラ作成

```bash
terraform plan
terraform apply
```

### 4. Snyk APIトークンの設定

```bash
# Snykコンソールから取得したAPIトークンを設定
aws ssm put-parameter \
  --name "/snyk-cicd-test/snyk-api-token" \
  --value "YOUR_SNYK_API_TOKEN" \
  --type SecureString \
  --overwrite
```

### 5. Backlog Git SSH鍵の設定

```bash
# SSH鍵ペアを生成（まだ持っていない場合）
ssh-keygen -t rsa -b 4096 -C "your_email@example.com" -f ~/.ssh/id_rsa_backlog -N ""

# 公開鍵をBacklogに登録
# Backlog → 個人設定 → 公開鍵 → 「公開鍵を追加」
cat ~/.ssh/id_rsa_backlog.pub

# 秘密鍵をParameter Storeに保存
aws ssm put-parameter \
  --name "/snyk-cicd-test/backlog-git-ssh-key" \
  --value "$(cat ~/.ssh/id_rsa_backlog)" \
  --type SecureString \
  --overwrite
```

### 6. Backlog Webhookシークレットの設定

```bash
# 任意の強力なシークレット文字列を生成して設定
aws ssm put-parameter \
  --name "/snyk-cicd-test/backlog-webhook-secret" \
  --value "$(openssl rand -hex 32)" \
  --type SecureString \
  --overwrite
```

### 7. Webhook URLの確認

```bash
terraform output webhook_url
```

### 8. Backlogでの設定

1. Backlogプロジェクト設定 → Webhook
2. Webhook URLを追加（terraform outputで取得したURL）
3. HTTPメソッド: POST
4. 署名シークレット: Parameter Storeに設定した値と同じ
5. イベント: Pushイベントを選択

## 作成されるAWSリソース

### サーバーレス構成（VPC不要）

- **API Gateway (REST API)** - Webhook受信エンドポイント（IP制限付き）
- **Lambda** - CodeBuild起動用関数（Python 3.11）
- **CodeBuild** - Snykスキャン実行環境
- **SSM Parameter Store** - Snyk APIトークン、Webhookシークレット（SecureString）
- **CloudWatch Logs** - API Gateway、Lambda、CodeBuildのログ
- **CloudWatch Alarms** - Lambda/CodeBuildの失敗アラート
- **IAM Roles/Policies** - 最小権限の原則

### コスト見積もり（月間）

- API Gateway: 月100リクエスト → 無料枠内
- Lambda: 月100実行、各5秒 → 無料枠内
- CodeBuild: 月100ビルド、各5分 → 約$0.50
- Parameter Store: 無料
- CloudWatch Logs: 1GB以下 → 無料枠内

**合計: 月$1以下**

## セキュリティ対策

✅ **API Gateway IP制限** - Backlog公式IPアドレスからのみアクセス許可（リソースポリシー）
✅ **Webhook署名検証（必須）** - Lambda内でBacklogの署名を検証
✅ **SecureString** - Parameter StoreでKMS暗号化
✅ **IAM最小権限** - 必要最小限の権限のみ付与
✅ **API Gatewayタイムアウト対応** - Lambda即座完了
✅ **VPC不要** - 全てサーバーレスで構成
✅ **ログ監視** - CloudWatch Alarmsで異常検知

### IP制限の仕組み

API Gatewayのリソースポリシーで、Backlog公式IPアドレス（36個）からのアクセスのみを許可しています。
これにより、Lambda関数が実行される前にIP制限が適用され、不正なアクセスをブロックします。

## トラブルシューティング

### Lambda実行ログの確認

```bash
aws logs tail /aws/lambda/snyk-cicd-test-webhook-handler --follow
```

### CodeBuildログの確認

```bash
aws logs tail /aws/codebuild/snyk-cicd-test-snyk-scan --follow
```

### CodeBuildの手動実行

```bash
aws codebuild start-build --project-name snyk-cicd-test-snyk-scan
```

## インフラの削除

```bash
terraform destroy
```

## 注意事項

- AWSクレデンシャルは環境変数またはAWS CLIの設定を使用
- `terraform.tfvars`はGitにコミットしない
- Parameter Storeの値は手動で設定が必要
- Snyk APIトークンは定期的にローテーション推奨

