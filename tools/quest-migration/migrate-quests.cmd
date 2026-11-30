@echo off
setlocal DisableDelayedExpansion
if "%~4"=="" goto usage
if not "%~5"=="" if /I not "%~5"=="--apply" goto usage

set "QuestMigrationWorld=%~1"
set "QuestMigrationOld=%~2"
set "QuestMigrationNew=%~3"
set "QuestMigrationLibs=%~4"
set "QuestMigrationJava=java"
if not "%~6"=="" set "QuestMigrationJava=%~6"
set "QuestMigrationApply=%~5"
set "QuestMigrationMc=%QuestMigrationLibs%\net\minecraft\client\1.20.1-20230612.114412\client-1.20.1-20230612.114412-srg.jar"
if not exist "%QuestMigrationMc%" set "QuestMigrationMc=%QuestMigrationLibs%\net\minecraft\server\1.20.1-20230612.114412\server-1.20.1-20230612.114412-srg.jar"
if not exist "%QuestMigrationMc%" (
    echo Forge 1.20.1 SRG JAR is missing. Launch the updated profile once and check the libraries directory.
    exit /b 1
)

set "QuestMigrationBq=%QuestMigrationOld%\mods\BetterQuesting-Forge-1.20.1-4.0.71.jar"
set "QuestMigrationFtb=%QuestMigrationNew%\mods\ftb-library-forge-2001.2.13.jar"
if not exist "%QuestMigrationBq%" (
    echo Better Questing 4.0.71 is missing in the old profile.
    exit /b 1
)
if not exist "%QuestMigrationFtb%" (
    echo FTB Library 2001.2.13 is missing in the updated profile.
    exit /b 1
)

set "QuestMigrationCp=%~dp0quest-migration.jar;%QuestMigrationBq%;%QuestMigrationFtb%;%QuestMigrationMc%"
set "QuestMigrationCp=%QuestMigrationCp%;%QuestMigrationLibs%\com\mojang\brigadier\1.1.8\brigadier-1.1.8.jar"
set "QuestMigrationCp=%QuestMigrationCp%;%QuestMigrationLibs%\com\mojang\datafixerupper\6.0.8\datafixerupper-6.0.8.jar"
set "QuestMigrationCp=%QuestMigrationCp%;%QuestMigrationLibs%\it\unimi\dsi\fastutil\8.5.9\fastutil-8.5.9.jar"
set "QuestMigrationCp=%QuestMigrationCp%;%QuestMigrationLibs%\com\google\guava\guava\31.1-jre\guava-31.1-jre.jar"
set "QuestMigrationCp=%QuestMigrationCp%;%QuestMigrationLibs%\org\apache\commons\commons-lang3\3.12.0\commons-lang3-3.12.0.jar"
set "QuestMigrationCp=%QuestMigrationCp%;%QuestMigrationLibs%\com\mojang\logging\1.1.1\logging-1.1.1.jar"
set "QuestMigrationCp=%QuestMigrationCp%;%QuestMigrationLibs%\org\slf4j\slf4j-api\2.0.1\slf4j-api-2.0.1.jar"
"%QuestMigrationJava%" -classpath "%QuestMigrationCp%" MoveQuestProgress "%QuestMigrationWorld%" "%QuestMigrationNew%\config\ftbquests\quests" %QuestMigrationApply%
exit /b %ERRORLEVEL%

:usage
echo Usage: migrate-quests.cmd WORLD OLD_PROFILE NEW_PROFILE LIBRARIES [--apply] [JAVA_EXE]
echo Use an empty fifth argument to select JAVA_EXE for a dry run.
exit /b 1
