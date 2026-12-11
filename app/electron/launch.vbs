Option Explicit

Dim fso, shell, scriptDir, appDir, repoDir, procEnv, cmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
appDir = fso.GetParentFolderName(scriptDir)
repoDir = fso.GetParentFolderName(appDir)

shell.CurrentDirectory = appDir

Set procEnv = shell.Environment("Process")
If Not fso.FileExists(repoDir & "\.env") Then
  If procEnv("VITE_USE_MOCK") = "" Then
    procEnv("VITE_USE_MOCK") = "true"
  End If
End If

cmd = "node """ & appDir & "\electron\dev.mjs"" --attach-if-running"
shell.Run cmd, 0, False
