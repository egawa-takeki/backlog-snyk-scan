resource "aws_lambda_function" "webhook_handler" {
  filename         = data.archive_file.lambda_zip.output_path
  function_name    = "${var.project_name}-webhook-handler"
  role             = aws_iam_role.lambda_role.arn
  handler          = "trigger.lambda_handler"
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
  runtime          = "python3.12"
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      CODEBUILD_PROJECT_NAME = aws_codebuild_project.snyk_scan.name
    }
  }

  tags = {
    Name        = "${var.project_name}-webhook-handler"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

data "archive_file" "lambda_zip" {
  type        = "zip"
  source_file = "${path.module}/lambda/trigger.py"
  output_path = "${path.module}/lambda/trigger.zip"
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${var.project_name}-webhook-handler"
  retention_in_days = var.log_retention_days

  tags = {
    Name        = "${var.project_name}-lambda-logs"
    Environment = var.environment
  }
}

# Notification Handler Lambda Function
resource "aws_lambda_function" "notification_handler" {
  filename         = data.archive_file.notification_lambda_zip.output_path
  function_name    = "${var.project_name}-notification-handler"
  role             = aws_iam_role.notification_lambda_role.arn
  handler          = "notification_handler.lambda_handler"
  source_code_hash = data.archive_file.notification_lambda_zip.output_base64sha256
  runtime          = "python3.12"
  timeout          = 60
  memory_size      = 256

  environment {
    variables = {
      SNS_TOPIC_ARN  = aws_sns_topic.snyk_notifications.arn
      S3_BUCKET_NAME = aws_s3_bucket.codebuild_artifacts.bucket
      ARTIFACT_NAME  = "snyk-scan-reports.zip"
    }
  }

  tags = {
    Name        = "${var.project_name}-notification-handler"
    Environment = var.environment
    ManagedBy   = "Terraform"
    Purpose     = "Process Snyk scan results and send notifications"
  }
}

data "archive_file" "notification_lambda_zip" {
  type        = "zip"
  source_file = "${path.module}/lambda/notification_handler.py"
  output_path = "${path.module}/lambda/notification_handler.zip"
}

resource "aws_cloudwatch_log_group" "notification_lambda" {
  name              = "/aws/lambda/${var.project_name}-notification-handler"
  retention_in_days = var.log_retention_days

  tags = {
    Name        = "${var.project_name}-notification-lambda-logs"
    Environment = var.environment
  }
}

