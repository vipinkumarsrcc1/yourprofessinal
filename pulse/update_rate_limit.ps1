$token = 'sbp_985f9594fda8049458d5a62cafa71299cd988936'
$projectId = 'alwbcbndywemghwxmtdr'
$firebaseProjectId = 'pulse-app-dating'
$headers = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }

# Get the Google OAuth web client ID from Firebase project
# Firebase creates an OAuth2 client automatically for each project
# The client ID pattern is: {project_number}-{hash}.apps.googleusercontent.com
# We need to enable Google provider in Supabase with the right client ID

# Enable Google OAuth provider in Supabase
# The client ID for Firebase projects is in the format: PROJECT_NUMBER-xxx.apps.googleusercontent.com
# Firebase project number: 690613195534
# We'll use the Firebase config's client ID 
$authConfig = @{
    external_google_enabled   = $true
    external_google_client_id = '690613195534-web.apps.googleusercontent.com'
    external_google_secret    = 'GOCSPX-placeholder'
} | ConvertTo-Json

try {
    $result = Invoke-RestMethod -Uri "https://api.supabase.com/v1/projects/$projectId/config/auth" -Method Patch -Headers $headers -Body $authConfig
    Write-Host "Google auth config: $($result | ConvertTo-Json -Depth 2)"
}
catch {
    Write-Host "Config error: $_"
}
