"""
Lambda function to process CodeBuild completion events and send Snyk scan summaries
to Slack via Amazon Q Developer (formerly AWS Chatbot).
"""

import json
import os
import zipfile
import io
import boto3
from datetime import datetime, timezone

s3_client = boto3.client('s3')
sns_client = boto3.client('sns')

SNS_TOPIC_ARN = os.environ['SNS_TOPIC_ARN']
S3_BUCKET_NAME = os.environ['S3_BUCKET_NAME']
ARTIFACT_NAME = os.environ['ARTIFACT_NAME']
# AWS_REGION is automatically set by AWS Lambda
AWS_REGION = os.environ.get('AWS_REGION', os.environ.get('AWS_DEFAULT_REGION', 'ap-northeast-1'))


def lambda_handler(event, context):
    """
    Main handler for CodeBuild state change events.
    """
    print(f"Received event: {json.dumps(event)}")

    try:
        # Extract event details
        detail = event.get('detail', {})
        build_status = detail.get('build-status')
        project_name = detail.get('project-name')
        build_id = detail.get('build-id')

        if not all([build_status, project_name, build_id]):
            raise ValueError("Missing required event details")

        print(f"Processing build: {build_id}, Status: {build_status}")

        # Get build results from S3 artifacts
        scan_results = get_scan_results_from_s3(build_id)

        # Create Amazon Q Developer custom notification
        notification = create_custom_notification(
            project_name=project_name,
            build_id=build_id,
            build_status=build_status,
            scan_results=scan_results
        )

        # Publish to SNS
        response = sns_client.publish(
            TopicArn=SNS_TOPIC_ARN,
            Message=json.dumps(notification),
            Subject=f"Snyk Scan: {project_name}"
        )

        print(f"Successfully published notification: {response['MessageId']}")

        return {
            'statusCode': 200,
            'body': json.dumps({
                'message': 'Notification sent successfully',
                'messageId': response['MessageId']
            })
        }

    except Exception as e:
        print(f"Error processing event: {str(e)}")
        return {
            'statusCode': 500,
            'body': json.dumps({'error': str(e)})
        }


def get_scan_results_from_s3(build_id):
    """
    Retrieve and parse Snyk scan results from S3 artifacts.
    CodeBuild stores artifacts as: <bucket>/<uuid>/<artifact-name>
    namespace_type = "BUILD_ID" uses only the UUID portion of the build ID
    """
    try:
        # EventBridge passes ARN format: arn:aws:codebuild:region:account:build/project-name:uuid
        # But namespace_type = "BUILD_ID" uses only the UUID for the folder name
        # Extract UUID from build_id (last part after the last colon)
        if ':' in build_id:
            build_uuid = build_id.split(':')[-1]
        else:
            build_uuid = build_id

        print(f"Original build_id: {build_id}")
        print(f"Extracted UUID: {build_uuid}")

        # S3 path: <uuid>/<artifact-name>
        s3_key = f"{build_uuid}/{ARTIFACT_NAME}"

        print(f"Fetching artifact from S3: s3://{S3_BUCKET_NAME}/{s3_key}")

        # Download artifact from S3
        response = s3_client.get_object(Bucket=S3_BUCKET_NAME, Key=s3_key)
        zip_content = response['Body'].read()

        # Extract JSON files from ZIP
        results = {
            'opensource': {'critical': 0, 'high': 0, 'medium': 0, 'low': 0, 'total': 0},
            'code': {'critical': 0, 'high': 0, 'medium': 0, 'low': 0, 'total': 0}
        }

        with zipfile.ZipFile(io.BytesIO(zip_content)) as zf:
            # List all files in ZIP
            print(f"Files in ZIP: {zf.namelist()}")

            # Find and parse opensource report
            opensource_files = [f for f in zf.namelist() if 'snyk-opensource-report.json' in f]
            if opensource_files:
                print(f"Found opensource report: {opensource_files[0]}")
                with zf.open(opensource_files[0]) as f:
                    opensource_data = json.load(f)
                    print(f"Opensource JSON keys: {list(opensource_data.keys())}")
                    print(f"Opensource JSON sample: {str(opensource_data)[:500]}...")
                    results['opensource'] = parse_snyk_json_report(opensource_data)
                    print(f"Parsed opensource vulnerabilities: {results['opensource']}")
            else:
                print("No opensource report found in ZIP")

            # Find and parse code report
            code_files = [f for f in zf.namelist() if 'snyk-code-report.json' in f]
            if code_files:
                print(f"Found code report: {code_files[0]}")
                with zf.open(code_files[0]) as f:
                    code_data = json.load(f)
                    print(f"Code JSON keys: {list(code_data.keys())}")
                    print(f"Code JSON sample: {str(code_data)[:500]}...")
                    results['code'] = parse_snyk_json_report(code_data)
                    print(f"Parsed code vulnerabilities: {results['code']}")
            else:
                print("No code report found in ZIP")

        return results

    except s3_client.exceptions.NoSuchKey:
        print(f"Artifact not found in S3: {s3_key}")

        # List objects in the UUID directory to help debug
        try:
            list_response = s3_client.list_objects_v2(
                Bucket=S3_BUCKET_NAME,
                Prefix=build_uuid + '/',
                MaxKeys=10
            )

            if 'Contents' in list_response:
                print(f"Available objects in {build_uuid}/:")
                for obj in list_response['Contents']:
                    print(f"  - {obj['Key']}")
            else:
                print(f"No objects found in {build_uuid}/")
        except Exception as list_error:
            print(f"Error listing S3 objects: {str(list_error)}")

        return get_default_results()
    except Exception as e:
        print(f"Error retrieving artifact from S3: {str(e)}")
        import traceback
        print(f"Traceback: {traceback.format_exc()}")
        return get_default_results()


def parse_snyk_json_report(report_data):
    """
    Parse Snyk JSON report to extract vulnerability counts by severity.
    """
    counts = {
        'critical': 0,
        'high': 0,
        'medium': 0,
        'low': 0,
        'total': 0
    }

    try:
        print(f"DEBUG: Report data type: {type(report_data)}")

        # Snyk JSON format can vary, handle multiple structures
        if isinstance(report_data, dict):
            # Check for vulnerabilities array
            vulnerabilities = report_data.get('vulnerabilities', [])
            print(f"DEBUG: Found {len(vulnerabilities)} vulnerabilities in standard format")

            # Check for runs array (SARIF format for code analysis)
            if 'runs' in report_data:
                print(f"DEBUG: SARIF format detected with {len(report_data.get('runs', []))} runs")
                for run in report_data.get('runs', []):
                    results = run.get('results', [])
                    print(f"DEBUG: Processing {len(results)} results in run")
                    for result in results:
                        severity = result.get('level', '').lower()
                        print(f"DEBUG: Found result with level: {severity}")
                        if severity == 'error':
                            counts['high'] += 1
                        elif severity == 'warning':
                            counts['medium'] += 1
                        elif severity == 'note':
                            counts['low'] += 1

            # Standard Snyk vulnerabilities format
            elif vulnerabilities:
                print(f"DEBUG: Processing {len(vulnerabilities)} vulnerabilities")
                for vuln in vulnerabilities:
                    severity = vuln.get('severity', '').lower()
                    print(f"DEBUG: Vulnerability severity: {severity}")
                    if severity == 'critical':
                        counts['critical'] += 1
                    elif severity == 'high':
                        counts['high'] += 1
                    elif severity == 'medium':
                        counts['medium'] += 1
                    elif severity == 'low':
                        counts['low'] += 1

            # Alternative: uniqueCount field
            elif 'uniqueCount' in report_data:
                print(f"DEBUG: Using uniqueCount: {report_data.get('uniqueCount', 0)}")
                counts['total'] = report_data.get('uniqueCount', 0)
            else:
                print("DEBUG: No recognized format found in report")

        # Calculate total if not already set
        if counts['total'] == 0:
            counts['total'] = sum([counts['critical'], counts['high'], counts['medium'], counts['low']])

        print(f"DEBUG: Final counts: {counts}")

    except Exception as e:
        print(f"Error parsing Snyk report: {str(e)}")

    return counts


def get_default_results():
    """
    Return default results structure when artifacts cannot be retrieved.
    """
    return {
        'opensource': {'critical': 0, 'high': 0, 'medium': 0, 'low': 0, 'total': 0},
        'code': {'critical': 0, 'high': 0, 'medium': 0, 'low': 0, 'total': 0}
    }


def create_custom_notification(project_name, build_id, build_status, scan_results):
    """
    Create Amazon Q Developer custom notification in the required format.

    Format specification:
    https://docs.aws.amazon.com/chatbot/latest/adminguide/custom-notifs.html
    """

    # Determine status emoji and color
    status_emoji = "✅" if build_status == "SUCCEEDED" else "❌"
    status_text = "完了" if build_status == "SUCCEEDED" else "失敗"

    # Build description with Slack markdown
    opensource = scan_results.get('opensource', {})
    code = scan_results.get('code', {})

    description_lines = [
        f"{status_emoji} *Snykスキャン{status_text}*",
        "",
        f"*Project:* {project_name}",
        f"*Build ID:* {build_id}",
        "",
        "*📦 OSS:*"
    ]

    description_lines.append(f"  🔴 Critical: {opensource.get('critical', 0)}件")
    description_lines.append(f"  🟠 High: {opensource.get('high', 0)}件")
    description_lines.append(f"  🟡 Medium: {opensource.get('medium', 0)}件")
    description_lines.append(f"  🟢 Low: {opensource.get('low', 0)}件")
    description_lines.append(f"  📊 合計: {opensource.get('total', 0)}件")

    description_lines.extend([
        "",
        "*💻 Code:*"
    ])

    description_lines.append(f"  🔴 Critical: {code.get('critical', 0)}件")
    description_lines.append(f"  🟠 High: {code.get('high', 0)}件")
    description_lines.append(f"  🟡 Medium: {code.get('medium', 0)}件")
    description_lines.append(f"  🟢 Low: {code.get('low', 0)}件")
    description_lines.append(f"  📊 合計: {code.get('total', 0)}件")

    description = "\n".join(description_lines)

    # Build next steps
    # Extract UUID for S3 path
    build_uuid = build_id.split(':')[-1] if ':' in build_id else build_id
    s3_artifact_url = f"https://s3.console.aws.amazon.com/s3/object/{S3_BUCKET_NAME}?prefix={build_uuid}/{ARTIFACT_NAME}"

    next_steps = [
        f"<{s3_artifact_url}|S3でスキャンレポートをダウンロード>"
    ]

    # Build keywords (tags)
    keywords = ["Snyk", "Security", project_name]
    if build_status == "SUCCEEDED":
        keywords.append("Success")
    else:
        keywords.append("Failed")

    # Determine severity level for keyword
    total_critical = opensource.get('critical', 0) + code.get('critical', 0)
    total_high = opensource.get('high', 0) + code.get('high', 0)

    if total_critical > 0:
        keywords.append("Critical")
    elif total_high > 0:
        keywords.append("High")

    # Create Amazon Q Developer custom notification
    notification = {
        "version": "1.0",
        "source": "custom",
        "id": build_id,
        "content": {
            "textType": "client-markdown",
            "title": f"🔍 Snykセキュリティスキャン {status_text}",
            "description": description,
            "nextSteps": next_steps,
            "keywords": keywords
        },
        "metadata": {
            "summary": f"Snykスキャン{status_text}: {opensource.get('total', 0) + code.get('total', 0)}件の脆弱性",
            "additionalContext": {
                "buildStatus": build_status,
                "projectName": project_name,
                "buildId": build_id,
                "opensourceVulnerabilities": str(opensource.get('total', 0)),
                "codeVulnerabilities": str(code.get('total', 0)),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        }
    }

    return notification
