param(
    [string]$RepositoryPath = (Join-Path $PSScriptRoot '..'),
    [string]$BundlePath = '',
    [switch]$CheckOnly
)

$ErrorActionPreference = 'Stop'

function Invoke-Git {
    param([string[]]$GitArguments)
    & git @GitArguments
    if ($LASTEXITCODE -ne 0) {
        throw 'Git failed. Upload stopped. Review the message above; no force push is used.'
    }
}

Push-Location -LiteralPath $RepositoryPath
try {
    if (-not $BundlePath) {
        $metadata = Get-Content -LiteralPath 'site/package.json' -Raw | ConvertFrom-Json
        if ($metadata.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid application version in site/package.json.' }
        $BundlePath = Join-Path $PSScriptRoot "../../rnr-$($metadata.version).bundle"
    }
    if (-not (Test-Path -LiteralPath $BundlePath -PathType Leaf)) {
        throw "Bundle not found: $BundlePath. Keep the matching bundle beside the repository or pass -BundlePath."
    }
    $bundle = (Resolve-Path -LiteralPath $BundlePath).Path
    # Windows PowerShell can decode Git's UTF-8 paths using a legacy code page.
    # Keep filesystem paths in PowerShell and read only ASCII metadata from Git.
    $inside = & git rev-parse --is-inside-work-tree
    if ($LASTEXITCODE -ne 0 -or $inside -ne 'true') {
        throw 'Choose the Roll & Rune Git repository.'
    }
    $prefix = & git rev-parse --show-prefix
    if ($LASTEXITCODE -ne 0 -or $prefix) {
        throw 'Choose the root folder of the Roll & Rune repository.'
    }
    if (-not (Test-Path -LiteralPath '.sourcecraft/ci.yaml')) {
        throw 'This is not the expected Roll & Rune repository.'
    }
    $changes = & git status --porcelain
    if ($LASTEXITCODE -ne 0) { throw 'Cannot read repository status.' }
    if ($changes) { throw 'Uncommitted changes found. Save them before uploading.' }
    $branch = & git branch --show-current
    if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') {
        throw 'Switch the repository to main before uploading.'
    }
    $remote = & git remote get-url origin
    if ($LASTEXITCODE -ne 0 -or $remote -notmatch '(?:[/:@])(?:git\.|ssh\.)?sourcecraft\.dev[/:]') {
        throw 'origin must point to your SourceCraft repository. No changes were uploaded.'
    }
    Invoke-Git -GitArguments @('bundle', 'verify', $bundle)
    if ($CheckOnly) {
        Write-Host 'Checks passed. Nothing was uploaded or merged.'
        return
    }
    Invoke-Git -GitArguments @('fetch', 'origin', 'main')
    Invoke-Git -GitArguments @('merge', '--no-edit', 'FETCH_HEAD')
    Invoke-Git -GitArguments @('fetch', $bundle, 'refs/heads/main')
    Invoke-Git -GitArguments @('merge', '--no-edit', 'FETCH_HEAD')
    Invoke-Git -GitArguments @('push', 'origin', 'main')
    Write-Host ''
    Write-Host 'Code uploaded. In SourceCraft: Code -> CI/CD -> New run -> deploy -> main.'
    Write-Host 'The server updates only after deploy completes successfully.'
    Write-Host 'For the owned-v1 storage upgrade, first follow docs/OWNED-STORAGE.md: verify cloud, back up data and stop old writers.'
} finally {
    Pop-Location
}
