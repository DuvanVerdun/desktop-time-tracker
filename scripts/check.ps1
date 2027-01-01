param(
    [ValidateSet('style', 'cpp', 'ui', 'all')][string]$Part = 'all',
    [string]$ChangedSince
)
. "$PSScriptRoot\env.ps1"
. "$PSScriptRoot\changes.ps1"
. "$PSScriptRoot\structure.ps1"

function Test-Style {
    Enter-CppEnvironment
    $files = Get-SourceFiles 'src/*.cpp' 'src/*.h' 'tests/*.cpp' 'tests/*.h'
    Invoke-Tool clang-format --dry-run --Werror @files

    $sources = @($files) + @(Get-SourceFiles 'ui/*.ts' 'ui/*.tsx' 'extension/*.js')
    $comments = Select-String -Path $sources -CaseSensitive -Pattern '(?<![:/"])//(?!/)', '(?<!\*)/\*(?!\*)' |
        Where-Object { $_.Line -notmatch '// NOLINT(NEXTLINE)?\([a-z.,-]+\)$' }
    if ($comments) {
        $comments | ForEach-Object { Write-Output "$($_.Path):$($_.LineNumber): $($_.Line.Trim())" }
        throw 'Only doc comments are allowed. See AGENTS.md.'
    }
}

function Test-Cpp {
    Enter-CppEnvironment
    Invoke-Tool cmake --preset debug
    Invoke-Tool cmake --build --preset debug
    Invoke-Tool ctest --preset debug
}

function Test-Ui {
    if (-not (Test-Path ui/node_modules)) { Invoke-Tool npm.cmd --prefix ui ci }
    Invoke-Tool npm.cmd --prefix ui run check
}

if ($ChangedSince -and $Part -in 'cpp', 'ui' -and (Test-OnlyDocs (Get-ChangedFiles $ChangedSince))) {
    Write-Output "Check skipped, only docs changed: $Part"
    exit 0
}

if ($Part -in 'style', 'all') { Test-Style; Test-Structure }
if ($Part -in 'ui', 'all') { Test-Ui }
if ($Part -in 'cpp', 'all') { Test-Cpp }
Write-Output "Checks passed: $Part"
