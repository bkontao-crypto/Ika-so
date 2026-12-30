@echo off
setlocal
title IKA SO - sauvegarde des fichiers
set "DOSSIER=%USERPROFILE%\ika-so-transfert"

where git >nul 2>nul || (echo Installez Git : https://git-scm.com/download/win & pause & exit /b 1)
where node >nul 2>nul || (echo Installez Node.js 22 : https://nodejs.org & pause & exit /b 1)

if not exist "%DOSSIER%\.git" git clone --quiet https://github.com/bkontao-crypto/Ika-so.git "%DOSSIER%" || (echo Copie du depot impossible. & pause & exit /b 1)
cd /d "%DOSSIER%" || (pause & exit /b 1)
chore/sauvegarde-fichiers
git fetch --quiet origin && git checkout --quiet -B chore/sauvegarde-fichiers origin/chore/sauvegarde-fichiers || (echo Mise a jour impossible. & pause & exit /b 1)

git fetch --quiet origin && git checkout --quiet -B chore/transfert-anciens-fichiers origin/chore/transfert-anciens-fichiers || (echo Mise a jour impossible. & pause & exit /b 1)
main
echo Installation des modules...
call npm ci --omit=dev --no-audit --no-fund || (echo Installation impossible. & pause & exit /b 1)

node scripts\sauvegarde-interactive.mjs
echo.
pause
endlocal
