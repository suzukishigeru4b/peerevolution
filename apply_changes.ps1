# クライアント主導DOM構築＋API対応用一括上書きスクリプト
# 実行前に必ず作業ツリーをバックアップ、または git 管理下で実行してください。
# 実行方法 (PowerShell):
#   cd C:\Users\narus\workspace\peerevalution
#   .\apply_changes.ps1

$ErrorActionPreference = 'Stop'

# main.js
@'
// ...existing code...
// ここに main.js の新しい内容（API追加・クライアント主導対応版）を貼り付けます
// ...existing code...
'@ | Out-File -Encoding utf8 main.js

# index.html
@'
<!-- ...existing code... -->
<!-- ここに index.html の新しい内容（クライアント主導DOM構築版）を貼り付けます -->
<!-- ...existing code... -->
'@ | Out-File -Encoding utf8 index.html

# input.html
@'
<!-- ...existing code... -->
<!-- ここに input.html の新しい内容（クライアント主導DOM構築版）を貼り付けます -->
<!-- ...existing code... -->
'@ | Out-File -Encoding utf8 input.html

# result.html
@'
<!-- ...existing code... -->
<!-- ここに result.html の新しい内容（クライアント主導DOM構築版）を貼り付けます -->
<!-- ...existing code... -->
'@ | Out-File -Encoding utf8 result.html

Write-Host "Files updated: main.js, index.html, input.html, result.html"
Write-Host "次に git でコミットするには:"
Write-Host "  cd C:\Users\narus\workspace\peerevalution"
Write-Host "  git add main.js index.html input.html result.html"
Write-Host "  git commit -m 'refactor: client-side rendering, add JSON APIs'"
Write-Host "(注) git が無い場合は Git for Windows をインストールしてください。"
