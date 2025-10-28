resource "aws_sns_topic" "snyk_notifications" {
  name         = "${var.project_name}-snyk-notifications"
  display_name = "Snyk Security Scan Notifications"

  tags = {
    Name        = "${var.project_name}-snyk-notifications"
    Environment = var.environment
    ManagedBy   = "Terraform"
    Purpose     = "Snyk scan results notifications to Slack via Amazon Q Developer"
  }
}

resource "aws_sns_topic_policy" "snyk_notifications" {
  arn = aws_sns_topic.snyk_notifications.arn

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
        Action   = "SNS:Publish"
        Resource = aws_sns_topic.snyk_notifications.arn
        Condition = {
          ArnLike = {
            "aws:SourceArn" = "arn:aws:lambda:${var.aws_region}:*:function:${var.project_name}-notification-handler"
          }
        }
      }
    ]
  })
}

