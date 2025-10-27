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
  EOT
}

