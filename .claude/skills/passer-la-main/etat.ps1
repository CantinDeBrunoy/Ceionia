# L'état du projet pour une passation de manager (skill passer-la-main). Ne modifie rien.
$ErrorActionPreference = 'Continue'
$root = git rev-parse --show-toplevel
Set-Location $root

$v = Select-String -Path src/version.ts -Pattern "VERSION = '([^']+)'" | ForEach-Object { $_.Matches[0].Groups[1].Value }
"Version : $v"
git fetch -q origin refonte-graphique 2>$null
$ahead = git rev-list --count origin/refonte-graphique..refonte-graphique
$behind = git rev-list --count refonte-graphique..origin/refonte-graphique
"refonte-graphique : $ahead commit(s) pas poussé(s), $behind en retard sur origin"
""
"Fichiers suivis modifiés :"
git status --short --untracked-files=no
""
"Branches pas fusionnées dans refonte-graphique :"
git branch --no-merged refonte-graphique --format='  %(refname:short) (%(objectname:short), %(committerdate:short)) %(subject)' | ForEach-Object { if ($_.Length -gt 160) { $_.Substring(0, 160) + '…' } else { $_ } }
""
"Copies de travail :"
foreach ($l in git worktree list --porcelain) {
  if ($l -like 'worktree *') {
    $p = $l.Substring(9)
    $n = Join-Path $p 'node_modules'
    $j = ''
    if (Test-Path $n) { $i = Get-Item $n -Force; if ($i.LinkType) { $j = "  [jonction $($i.LinkType) -> $($i.Target)]" } }
    "  $p$j"
  }
}
""
$c = Get-Content CLAUDE.md -Encoding UTF8
$start = ($c | Select-String -Pattern '^## Reprise' | Select-Object -First 1).LineNumber
if ($start) {
  $end = ($c[$start..($c.Length - 1)] | Select-String -Pattern '^## ' | Select-Object -First 1).LineNumber
  $len = if ($end) { $end - 1 } else { $c.Length - $start }
  "Section Reprise : $len ligne(s) (20 au plus)"
} else { "Section Reprise : absente" }
