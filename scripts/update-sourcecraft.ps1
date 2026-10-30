param(
    [string]$RepositoryPath = (Join-Path $PSScriptRoot '..'),
    [string]$BundlePath = (Join-Path $PSScriptRoot '../../rnr-1.154.0.bundle')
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
    if (-not (Test-Path -LiteralPath $BundlePath -PathType Leaf)) {
        throw 'Bundle not found. Keep rnr-1.154.0.bundle beside the roll-and-rune-repo folder.'
    }
    $bundle = (Resolve-Path -LiteralPath $BundlePath).Path
    $root = & git rev-parse --show-toplevel
    if ($LASTEXITCODE -ne 0) { throw 'Choose the Roll & Rune Git repository.' }
    if (-not (Test-Path -LiteralPath (Join-Path $root '.sourcecraft/ci.yaml'))) {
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
    Invoke-Git -GitArguments @('fetch', 'origin', 'main')
    Invoke-Git -GitArguments @('merge', '--no-edit', 'FETCH_HEAD')
    Invoke-Git -GitArguments @('fetch', $bundle, 'refs/heads/main')
    Invoke-Git -GitArguments @('merge', '--no-edit', 'FETCH_HEAD')
    Invoke-Git -GitArguments @('push', 'origin', 'main')
    Write-Host ''
    Write-Host 'Code uploaded. In SourceCraft: Code -> CI/CD -> New run -> deploy -> main.'
    Write-Host 'The server updates only after deploy completes successfully.'
} finally {
    Pop-Location
}
