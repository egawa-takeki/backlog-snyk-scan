resource "aws_cloudwatch_event_rule" "codebuild_state_change" {
  name        = "${var.project_name}-codebuild-completion"
  description = "Capture CodeBuild state changes for Snyk scan notifications"

  event_pattern = jsonencode({
    source      = ["aws.codebuild"]
    detail-type = ["CodeBuild Build State Change"]
    detail = {
      build-status = ["SUCCEEDED", "FAILED"]
      project-name = [aws_codebuild_project.snyk_scan.name]
    }
  })

  tags = {
    Name        = "${var.project_name}-codebuild-completion"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

resource "aws_cloudwatch_event_target" "notification_lambda" {
  rule      = aws_cloudwatch_event_rule.codebuild_state_change.name
  target_id = "NotificationHandler"
  arn       = aws_lambda_function.notification_handler.arn
}

resource "aws_lambda_permission" "allow_eventbridge" {
  statement_id  = "AllowExecutionFromEventBridge"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.notification_handler.function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.codebuild_state_change.arn
}

