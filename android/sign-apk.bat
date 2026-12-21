@echo off
set JAVA_HOME=C:\Users\D6-M4\.openclaw\workspace\jdk21\jdk-21.0.5+11
set ANDROID_HOME=C:\Users\D6-M4\.openclaw\workspace\android-sdk
set PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\build-tools\34.0.0;%PATH%

set APK_DIR=C:\Users\D6-M4\.openclaw\workspace\repo-scan\medwalletmz\android\app
set KEYSTORE=%APK_DIR%\medwallet-release.keystore
set APK=%APK_DIR%\build\outputs\apk\release\app-release.apk
set FINAL=%APK_DIR%\build\outputs\apk\release\medwallet-release.apk

echo Assinando APK...
"%JAVA_HOME%\bin\jarsigner.exe" -verbose -sigalg SHA384withRSA -digestalg SHA-256 -keystore "%KEYSTORE%" -storepass medwallet123 -keypass medwallet123 "%APK%" medwallet

echo.
echo Verificando assinatura...
"%JAVA_HOME%\bin\jarsigner.exe" -verify -verbose "%APK%"

echo.
echo Alinhando com zipalign...
"%ANDROID_HOME%\build-tools\34.0.0\zipalign.exe" -v -p 4 "%APK%" "%FINAL%"

echo.
echo Tamanho do APK final:
dir "%FINAL%"
