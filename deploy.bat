@echo off
echo Building web app...
call npm run build
if %errorlevel% neq 0 exit /b %errorlevel%

echo Syncing Capacitor...
call npx cap sync android
if %errorlevel% neq 0 exit /b %errorlevel%

echo Building APK...
cd android
call gradlew.bat assembleDebug
if %errorlevel% neq 0 exit /b %errorlevel%
cd ..

echo Installing on Pixel...
set ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe
"%ADB%" install -r android\app\build\outputs\apk\debug\app-debug.apk
if %errorlevel% neq 0 exit /b %errorlevel%

echo Done! App installed on Pixel.
