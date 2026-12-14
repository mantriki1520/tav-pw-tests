pipeline {
  agent any
  parameters {
    choice(name: 'TEST_ENV', choices: ['qa', 'dev', 'uat'], description: 'Target environment')
  }
  environment {
    CI = 'true'
    TEST_ENV = "${params.TEST_ENV}"
    // Bind credentials from the Jenkins credential store; they are masked in the console.
    USER_USERNAME = credentials('pw-user-username')
    USER_PASSWORD = credentials('pw-user-password')
  }
  tools { nodejs 'node-22' }
  stages {
    stage('Install') {
      steps {
        sh 'npm ci'
        sh 'npx playwright install --with-deps chromium'
      }
    }
    stage('Validate') {
      steps { sh 'npm run validate' }
    }
    stage('Test') {
      steps { sh 'npx playwright test --project=unit --project=chromium --project=api' }
    }
  }
  post {
    failure { sh 'npm run analyze:failures || true' }
    always {
      junit allowEmptyResults: true, testResults: 'reports/junit.xml'
      archiveArtifacts allowEmptyArchive: true, artifacts: 'playwright-report/**, test-results/**, allure-results/**, reports/**'
    }
  }
}
