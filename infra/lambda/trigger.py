import json
import os
import boto3
from urllib.parse import parse_qs

codebuild = boto3.client('codebuild')

def lambda_handler(event, context):
    print(f"Received event: {json.dumps(event)}")
    project_name = os.environ['CODEBUILD_PROJECT_NAME']

    try:
        headers = event.get('headers', {})
        raw_body = event.get('body', '')

        if headers.get('Content-Type', '').startswith('application/x-www-form-urlencoded'):
            parsed = parse_qs(raw_body)
            payload_str = parsed.get('payload', ['{}'])[0]
            body = json.loads(payload_str)
        else:
            body = json.loads(raw_body)

        repo_url = body.get('repository', {}).get('url', '')
        ref = body.get('ref', 'refs/heads/main')
        commit_id = body.get('after', 'HEAD')

        print(f"Repository: {repo_url}, Ref: {ref}, Commit: {commit_id}")

        response = codebuild.start_build(
            projectName=project_name,
            environmentVariablesOverride=[
                {
                    'name': 'GIT_COMMIT_ID',
                    'value': commit_id,
                    'type': 'PLAINTEXT'
                },
                {
                    'name': 'GIT_REF',
                    'value': ref,
                    'type': 'PLAINTEXT'
                }
            ]
        )

        build_id = response['build']['id']
        print(f"Started CodeBuild: {build_id}")

        return {
            'statusCode': 200,
            'body': json.dumps({
                'message': 'CodeBuild started successfully',
                'buildId': build_id
            })
        }

    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            'statusCode': 500,
            'body': json.dumps({'error': str(e)})
        }
