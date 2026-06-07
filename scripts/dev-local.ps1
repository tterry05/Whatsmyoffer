# Start the full local product stack in one terminal (Windows PowerShell).
# Requires: Node/npm, Stripe CLI (stripe), Trigger.dev login (npx trigger login).
# Env: Next.js and Trigger.dev load `.env.local` from the project root automatically.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not (Test-Path ".env.local") -and -not (Test-Path ".env")) {
  Write-Warning "No .env.local or .env found. Copy .env.example to .env.local first."
}

if (-not (Get-Command stripe -ErrorAction SilentlyContinue)) {
  Write-Warning "Stripe CLI not on PATH. Install: https://stripe.com/docs/stripe-cli"
  Write-Warning "Continuing without stripe listen — checkout webhooks will not work locally."
  npm run dev:local:no-stripe
  exit $LASTEXITCODE
}

npm run dev:local
