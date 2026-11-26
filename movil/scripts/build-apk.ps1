# Compila el APK debug de la aplicacion movil y lo copia a movil/output.
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot

$jdkCandidates = @(
  (Join-Path $env:USERPROFILE '.gradle\jdks\eclipse_adoptium-17-amd64-windows.2'),
  $env:JAVA_HOME
)

$jdk = $jdkCandidates |
  Where-Object { $_ -and (Test-Path (Join-Path $_ 'bin\java.exe')) } |
  Select-Object -First 1

if (-not $jdk) {
  throw 'No se encontro un JDK 17. Defina JAVA_HOME antes de ejecutar este script.'
}

if (-not $env:ANDROID_HOME) {
  $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
}

if (-not (Test-Path (Join-Path $env:ANDROID_HOME 'platforms'))) {
  throw "No se encontro el Android SDK en $env:ANDROID_HOME."
}

$env:JAVA_HOME = $jdk
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME

Push-Location $root
try {
  Write-Host '1/4 Compilando la aplicacion web para Android...'
  npm run build:android
  if ($LASTEXITCODE -ne 0) { throw 'Fallo npm run build:android.' }

  Write-Host '2/4 Copiando los archivos web al proyecto Android...'
  npx cap sync android
  if ($LASTEXITCODE -ne 0) { throw 'Fallo npx cap sync android.' }

  Write-Host '3/4 Compilando el APK debug...'
  Push-Location (Join-Path $root 'android')
  try {
    .\gradlew.bat assembleDebug
    if ($LASTEXITCODE -ne 0) { throw 'Fallo gradlew assembleDebug.' }
  } finally {
    Pop-Location
  }

  $apk = Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
  $destino = Join-Path $root 'output\biblioteca-uajms-debug.apk'
  New-Item -ItemType Directory -Force (Split-Path -Parent $destino) | Out-Null
  Copy-Item $apk $destino -Force

  Write-Host '4/4 APK generado:'
  Write-Host "  $destino"
} finally {
  Pop-Location
}
