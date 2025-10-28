output "webhook_url" {
  description = "Backlog Webhook URL (POST this from Backlog)"
  value       = "${aws_api_gateway_stage.webhook.invoke_url}/webhook"
}

output "api_gateway_id" {
  description = "API Gateway ID"
  value       = aws_api_gateway_rest_api.webhook.id
}

output "lambda_function_name" {
  description = "Lambda function name"
  value       = aws_lambda_function.webhook_handler.function_name
}

output "codebuild_project_name" {
  description = "CodeBuild project name"
  value       = aws_codebuild_project.snyk_scan.name
}

output "snyk_token_parameter_name" {
  description = "SSM Parameter name for Snyk API token"
  value       = aws_ssm_parameter.snyk_api_token.name
}

output "sns_topic_arn" {
  description = "SNS Topic ARN for Snyk notifications"
  value       = aws_sns_topic.snyk_notifications.arn
}

output "s3_bucket_name" {
  description = "S3 bucket for CodeBuild artifacts"
  value       = aws_s3_bucket.codebuild_artifacts.bucket
}

output "notification_lambda_function_name" {
  description = "Notification handler Lambda function name"
  value       = aws_lambda_function.notification_handler.function_name
}

output "eventbridge_rule_name" {
  description = "EventBridge rule name for CodeBuild state changes"
  value       = aws_cloudwatch_event_rule.codebuild_state_change.name
}

output "setup_instructions" {
  description = "Setup instructions"
  value       = <<-EOT
    1. Update Snyk API token:
       aws ssm put-parameter --name "${aws_ssm_parameter.snyk_api_token.name}" --value "YOUR_SNYK_TOKEN" --type SecureString --overwrite

    2. Update Backlog Git SSH private key:
       aws ssm put-parameter --name "${aws_ssm_parameter.backlog_git_ssh_key.name}" --value "$(cat ~/.ssh/id_rsa_backlog)" --type SecureString --overwrite

    3. Configure Backlog webhook:
       URL: ${aws_api_gateway_stage.webhook.invoke_url}/webhook
       Method: POST
       Event: Push

    4. Configure Amazon Q Developer for Slack notifications:
       a. Open Amazon Q Developer console: https://console.aws.amazon.com/chatbot/
       b. Click "Configure new client" → Select "Slack"
       c. Authorize your Slack workspace
       d. Create a channel configuration:
          - Channel name: Select your Slack channel
          - IAM Role: Create a new role or use existing (ReadOnlyAccess recommended)
          - SNS Topics: Add ${aws_sns_topic.snyk_notifications.arn}
          - Region: ${var.aws_region}
       e. Save the configuration
       f. Test by running: aws codebuild start-build --project-name ${aws_codebuild_project.snyk_scan.name}
  EOT
}

output "amazon_q_developer_setup_details" {
  description = "Detailed Amazon Q Developer setup information"
  value = {
    console_url          = "https://console.aws.amazon.com/chatbot/"
    sns_topic_arn        = aws_sns_topic.snyk_notifications.arn
    region               = var.aws_region
    recommended_iam_role = "ReadOnlyAccess"
    test_command         = "aws codebuild start-build --project-name ${aws_codebuild_project.snyk_scan.name}"
  }
}

