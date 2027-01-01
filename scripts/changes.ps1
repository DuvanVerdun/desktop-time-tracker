function Get-ChangedFiles {
    param([Parameter(Mandatory)][string]$Since)
    Invoke-Tool git diff --cached --name-only --no-renames $Since
}

function Test-OnlyDocs {
    param([string[]]$Files)
    $others = @($Files | Where-Object { $_ -cnotmatch '^(docs/)?[^/]+\.md$' })
    return $Files.Count -gt 0 -and $others.Count -eq 0
}
