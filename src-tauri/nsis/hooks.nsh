!macro NSIS_HOOK_POSTINSTALL
  IfSilent vyra_ai_skip
  MessageBox MB_YESNO|MB_ICONQUESTION "Install optional local AI now? / Instalar IA local opcional ahora? Internet and several GB of disk space required. Vyra works without AI." IDNO vyra_ai_skip
  MessageBox MB_YESNOCANCEL|MB_ICONQUESTION "Install Ollama AND ComfyUI? / Instalar ambos? Yes = both; No = choose one; Cancel = skip." IDYES vyra_ai_both IDNO vyra_ai_one
  Goto vyra_ai_skip
  vyra_ai_one:
    MessageBox MB_YESNOCANCEL|MB_ICONQUESTION "Yes = Ollama (text); No = ComfyUI (images); Cancel = skip." IDYES vyra_ai_ollama IDNO vyra_ai_comfy
    Goto vyra_ai_skip
  vyra_ai_both:
    StrCpy $1 "Both"
    Goto vyra_ai_run
  vyra_ai_ollama:
    StrCpy $1 "Ollama"
    Goto vyra_ai_run
  vyra_ai_comfy:
    StrCpy $1 "ComfyUI"
  vyra_ai_run:
    DetailPrint "Vyra: installing optional AI ($1). Downloads can take time."
    nsExec::ExecToLog 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\scripts\setup-local-ai.ps1" -Mode $1'
    Pop $0
    StrCmp $0 "0" vyra_ai_skip
    DetailPrint "Vyra: AI setup incomplete ($0). Logs: %LOCALAPPDATA%\Vyra\logs"
    MessageBox MB_OK|MB_ICONEXCLAMATION "Vyra is installed. AI setup incomplete; retry from AI Setup. / IA incompleta; reintenta desde Vyra."
  vyra_ai_skip:
!macroend
