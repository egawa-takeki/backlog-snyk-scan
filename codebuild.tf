resource "aws_codebuild_project" "snyk_scan" {
  name          = "${var.project_name}-snyk-scan"
  description   = "Snyk security scanning for vulnerable app"
  service_role  = aws_iam_role.codebuild_role.arn
  build_timeout = 60

  artifacts {
    type                   = "S3"
    location               = aws_s3_bucket.codebuild_artifacts.bucket
    path                   = ""
    namespace_type         = "BUILD_ID"
    name                   = "snyk-scan-reports.zip"
    packaging              = "ZIP"
    override_artifact_name = false
  }

  environment {
    compute_type                = "BUILD_GENERAL1_MEDIUM"
    image                       = "aws/codebuild/standard:7.0"
    type                        = "LINUX_CONTAINER"
    image_pull_credentials_type = "CODEBUILD"

    environment_variable {
      name  = "SNYK_TOKEN"
      type  = "PARAMETER_STORE"
      value = aws_ssm_parameter.snyk_api_token.name
    }

    environment_variable {
      name  = "BACKLOG_GIT_SSH_KEY"
      type  = "PARAMETER_STORE"
      value = aws_ssm_parameter.backlog_git_ssh_key.name
    }

    environment_variable {
      name  = "APP_DIR"
      value = "app"
    }

    environment_variable {
      name  = "GIT_REPO_URL"
      value = var.git_repo_url
    }

    environment_variable {
      name  = "SNYK_ORG"
      value = var.snyk_org_id
    }
  }

  source {
    type      = "NO_SOURCE"
    buildspec = file("${path.module}/buildspec.yml")
  }

  logs_config {
    cloudwatch_logs {
      group_name  = aws_cloudwatch_log_group.codebuild.name
      stream_name = "build-log"
    }
  }

  tags = {
    Name        = "${var.project_name}-snyk-scan"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

resource "aws_cloudwatch_log_group" "codebuild" {
  name              = "/aws/codebuild/${var.project_name}-snyk-scan"
  retention_in_days = var.log_retention_days

  tags = {
    Name        = "${var.project_name}-codebuild-logs"
    Environment = var.environment
  }
}

