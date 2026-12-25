# from the root of the site: the game also uses the pages of the notebook and the sounds
Set-Location (Join-Path $PSScriptRoot '..\..\..\..')
Write-Host 'http://127.0.0.1:8000/Args/Phy/Struttura/game/'
python -m http.server 8000 --bind 127.0.0.1
