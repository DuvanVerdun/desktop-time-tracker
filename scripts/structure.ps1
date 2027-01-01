$longestFile = 300

$partsOfTheProgram = @{
    core = @()
    activitywatch = @('core')
    db = @('core')
    server = @('core', 'db', 'activitywatch')
    tracker = @('core', 'db', 'activitywatch', 'server')
}

$partsOfThePage = @{
    model = @('api')
    shared = @('model')
    overview = @('api', 'model', 'shared')
    timeline = @('api', 'model', 'shared')
    settings = @('api', 'model', 'shared')
    search = @('api', 'model', 'shared')
    page = @('api', 'model', 'shared')
    sample = @('api', 'model')
    testing = @('api', 'model', 'App')
}

function Get-SourceFiles {
    param([Parameter(ValueFromRemainingArguments)][string[]]$Patterns)
    git ls-files --cached --others --exclude-standard @Patterns | Where-Object { Test-Path $_ }
}

function Find-ForbiddenUse {
    param([string]$Root, [string]$Pattern, [hashtable]$MayUse, [string[]]$Files)
    foreach ($file in $Files) {
        if ($file -notmatch "^$Root/(\w+)/") { continue }
        $part = $Matches[1]
        if (-not $MayUse.ContainsKey($part)) {
            "${file}: add the folder `"$part`" to scripts/structure.ps1"
            continue
        }
        $allowed = @($part) + $MayUse[$part]
        if ($file -match '\.test\.tsx?$') { $allowed += 'testing', 'App' }
        Select-String -Path $file -CaseSensitive -Pattern $Pattern |
            Where-Object { $_.Matches[0].Groups[1].Value -cnotin $allowed } |
            ForEach-Object { "${file}:$($_.LineNumber): `"$part`" may not use `"$($_.Matches[0].Groups[1].Value)`"" }
    }
}

function Find-LongFile {
    param([string[]]$Files)
    foreach ($file in $Files) {
        $lines = @(Get-Content $file).Count
        if ($lines -gt $longestFile) { "${file}: $lines lines, and the most is $longestFile" }
    }
}

function Test-Structure {
    $program = Get-SourceFiles 'src/*.cpp' 'src/*.h'
    $page = Get-SourceFiles 'ui/src/*.ts' 'ui/src/*.tsx'
    $others = Get-SourceFiles 'tests/*.cpp' 'tests/*.h' 'ui/src/*.css' 'ui/extension/*.ts' 'extension/*.js'
    $problems = @(
        Find-ForbiddenUse 'src' '^#include "(\w+)/' $partsOfTheProgram $program
        Find-ForbiddenUse 'ui/src' '(?:from|import) "\.\./(\w+)' $partsOfThePage $page
        Find-LongFile ($program + $page + $others)
    )
    if ($problems) {
        $problems | Write-Output
        throw 'The structure of the project is broken. See docs/architecture.md.'
    }
}
