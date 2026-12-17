Option Explicit
Dim shell, root, url, http, i, started
Set shell = CreateObject("WScript.Shell")
root = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
url = "http://127.0.0.1:8080/"
started = False
For i=1 To 18
  Set http = CreateObject("WinHttp.WinHttpRequest.5.1")
  http.SetTimeouts 200,200,300,500
  http.Open "GET", url, False
  http.Option(6) = False
  On Error Resume Next
  http.Send
  If Err.Number = 0 Then
    On Error GoTo 0
    If http.Status=200 And InStr(http.ResponseText,"<title>Formline")>0 Then
      If WScript.Arguments.Count=0 Then shell.Run url, 1, False
      WScript.Quit 0
    End If
    Exit For
  End If
  Err.Clear
  On Error GoTo 0
  If Not started Then
    shell.CurrentDirectory = root
    shell.Run """C:\Program Files\nodejs\node.exe"" ""serve.cjs""", 0, False
    started=True
  End If
  WScript.Sleep 250
Next
If WScript.Arguments.Count=0 Then MsgBox "Formline could not start. Check whether port 8080 is already busy.", 48, "Formline"
WScript.Quit 1
