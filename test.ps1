# Find Git Bash from the git executable — Git for Windows bundles bash at <git-root>\bin\bash.exe
$git = (Get-Command git -ErrorAction Stop).Source        # e.g. C:\Program Files\Git\cmd\git.exe
$gitRoot = Split-Path (Split-Path $git -Parent) -Parent  # C:\Program Files\Git
$bash = Join-Path $gitRoot "bin\bash.exe"

if (-not (Test-Path $bash)) {
    Write-Error "Git Bash not found at $bash. Is Git for Windows installed?"
    exit 1
}

& $bash -l ./test.sh
