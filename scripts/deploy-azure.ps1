# One-time Azure provisioning for College Tracker. Run from build-2023 (natively, not via a bridge):
#   cd C:\git\college-tracker
#   powershell -ExecutionPolicy Bypass -File scripts\deploy-azure.ps1
#
# Needs: az CLI (winget install Microsoft.AzureCLI), git, C:\git\.env with GITHUB_PAT=...,
# and scripts\family.local.json (gitignored) holding the real FAMILY_JSON roster.
# Idempotent: every az create is safe to re-run.
#
# Creates: resource group + Static Web App (Free, GitHub-linked) + Cosmos DB (NoSQL, free tier),
# then sets COSMOS_CONNECTION_STRING + FAMILY_JSON on the SWA. Does NOT send invitations —
# do those in the portal when the family is ready (SWA -> Role management).

$ErrorActionPreference = 'Stop'
$Rg       = 'rg-college-tracker'
$Loc      = 'westus2'          # SWA regions: westus2, centralus, eastus2, westeurope, eastasia
$Swa      = 'college-tracker'
$Cosmos   = 'college-tracker-db'   # must be globally unique; change if taken
$Repo     = 'https://github.com/karlman/college-tracker'
$RepoDir  = Split-Path $PSScriptRoot -Parent

# --- inputs -----------------------------------------------------------------
$envFile = 'C:\git\.env'
$pat = (Get-Content $envFile | Where-Object { $_ -match '^GITHUB_PAT=' }) -replace '^GITHUB_PAT=', ''
if (-not $pat) { throw "GITHUB_PAT not found in $envFile" }

$familyFile = Join-Path $PSScriptRoot 'family.local.json'
if (-not (Test-Path $familyFile)) { throw "Missing $familyFile (see family.sample.json for the shape)" }
# PS 5.1 gotcha: ConvertFrom-Json emits a top-level array as ONE pipeline object,
# so chaining straight into ConvertTo-Json (or using -InputObject) serializes it as
# {"value":[...],"Count":N} — which the API can't .find() over. Assigning first and
# then piping from the variable enumerates the elements, giving a real JSON array.
$familyArr = Get-Content $familyFile -Raw | ConvertFrom-Json
$familyJson = $familyArr | ConvertTo-Json -Compress
# az.cmd goes through cmd.exe, which strips unescaped embedded double quotes from an
# argument -- backslash-escape them so the JSON survives the PowerShell -> cmd.exe -> az hop.
$familyJson = $familyJson -replace '"', '\"'

# --- login ------------------------------------------------------------------
# Native-command stderr (even redirected to $null) becomes a terminating error
# under $ErrorActionPreference = 'Stop' in PowerShell 5.1, so relax it around
# calls that legitimately write to stderr on the expected/success path
# ("not logged in yet", "extension already installed").
$ErrorActionPreference = 'Continue'
$loggedIn = az account show 2>$null
$ErrorActionPreference = 'Stop'
if (-not $loggedIn) { az login --use-device-code | Out-Null }
Write-Host "Subscription: $(az account show --query name -o tsv)"
$ErrorActionPreference = 'Continue'
az extension add --name cosmosdb-preview --upgrade --yes 2>$null | Out-Null
$ErrorActionPreference = 'Stop'

# --- resource group ---------------------------------------------------------
az group create --name $Rg --location $Loc --output none

# --- static web app (Free) linked to GitHub ---------------------------------
# Azure commits its own workflow file + repo secret. Our pinned workflow would
# double-deploy, so we delete it afterwards.
# `az ... show` intentionally errors when the resource doesn't exist yet; under
# $ErrorActionPreference = 'Stop' that turns the expected "not found" into a
# terminating error even with 2>$null, so relax it just for these existence checks.
$ErrorActionPreference = 'Continue'
$swaExists = az staticwebapp show --name $Swa --resource-group $Rg 2>$null
$ErrorActionPreference = 'Stop'
if (-not $swaExists) {
  az staticwebapp create --name $Swa --resource-group $Rg --location $Loc --sku Free `
    --source $Repo --branch main --token $pat `
    --app-location app --api-location api --output-location dist --output none
}
$host_ = az staticwebapp show --name $Swa --resource-group $Rg --query defaultHostname -o tsv
Write-Host "SWA: https://$host_"

# --- cosmos db (NoSQL, free tier) -------------------------------------------
$ErrorActionPreference = 'Continue'
$cosmosExists = az cosmosdb show --name $Cosmos --resource-group $Rg 2>$null
$ErrorActionPreference = 'Stop'
if (-not $cosmosExists) {
  # Free-tier discount (1000 RU/s + 25GB free) only applies to provisioned-throughput
  # accounts, not serverless ones (the two are mutually exclusive) -- omit
  # --capabilities EnableServerless so the account stays provisioned and free-tier-eligible.
  az cosmosdb create --name $Cosmos --resource-group $Rg --locations regionName=$Loc `
    --enable-free-tier true --kind GlobalDocumentDB --default-consistency-level Session `
    --output none
}
$conn = az cosmosdb keys list --name $Cosmos --resource-group $Rg --type connection-strings `
  --query "connectionStrings[0].connectionString" -o tsv

# --- app settings -----------------------------------------------------------
# --setting-names takes space-separated key=value args directly -- it does not
# accept a JSON file via @file (that syntax is for ARM --parameters, not this).
az staticwebapp appsettings set --name $Swa --resource-group $Rg `
  --setting-names "COSMOS_CONNECTION_STRING=$conn" "FAMILY_JSON=$familyJson" --output none

# --- retire our pinned workflow (Azure's replaces it) -----------------------
Push-Location $RepoDir
git pull --rebase -q
if (Test-Path .github\workflows\azure-static-web-apps.yml) {
  git rm -q .github\workflows\azure-static-web-apps.yml
  git commit -q -m "ci: use Azure-generated SWA workflow"
  git push -q
}
Pop-Location

Write-Host ""
Write-Host "Done. App: https://$host_"
Write-Host "Next: wait for the GitHub Action to finish, then Portal -> $Swa -> Role management -> invite (role: family, provider: Microsoft Entra ID) when ready."
