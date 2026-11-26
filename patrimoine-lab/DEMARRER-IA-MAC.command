#!/bin/zsh
set -e
task_project_dir="$(cd -- "$(dirname -- "$0")" && pwd)"
cd "$task_project_dir"
task_ollama_pid=""
trap 'if [[ -n "$task_ollama_pid" ]]; then kill "$task_ollama_pid" 2>/dev/null || true; fi' EXIT

if ! command -v node >/dev/null 2>&1; then
  echo "Installer Node.js LTS : https://nodejs.org/en/download"
  read -r "?Appuyer sur Entrée pour fermer."
  exit 1
fi

# Reuse the official runtime prepared beside this delivery on the original Mac.
# On teammates' computers, use their normal Ollama installation instead.
task_prepared_runtime="$task_project_dir/../../work/ollama-runtime/ollama"
task_prepared_models="$task_project_dir/../../work/ollama-models"
if [[ -x "$task_prepared_runtime" && -d "$task_prepared_models" ]]; then
  task_ollama_bin="$task_prepared_runtime"
  export OLLAMA_MODELS="$(cd "$task_prepared_models" && pwd)"
elif command -v ollama >/dev/null 2>&1; then
  task_ollama_bin="$(command -v ollama)"
elif [[ -x /Applications/Ollama.app/Contents/Resources/ollama ]]; then
  task_ollama_bin=/Applications/Ollama.app/Contents/Resources/ollama
else
  echo "Installer et ouvrir Ollama : https://ollama.com/download/mac"
  echo "Puis télécharger le modèle : ollama pull qwen3:4b-instruct"
  read -r "?Appuyer sur Entrée pour fermer."
  exit 1
fi

export OLLAMA_HOST=127.0.0.1:11434
export OLLAMA_NO_CLOUD=1
export OLLAMA_NOPRUNE=1
if ! curl --silent --fail --max-time 2 http://127.0.0.1:11434/api/tags >/dev/null; then
  task_log_path="/tmp/patrimoine-ollama-$$.log"
  "$task_ollama_bin" serve > "$task_log_path" 2>&1 &
  task_ollama_pid=$!
  sleep 2
fi
if ! node --input-type=module -e 'const r=await fetch("http://127.0.0.1:11434/api/tags"); const d=await r.json(); process.exit(d.models.some(m=>m.name==="qwen3:4b-instruct")?0:1)'; then
  echo "Premier lancement : téléchargement du modèle (environ 2,5 Go)."
  echo "Cette étape nécessite une connexion Internet stable."
  if ! "$task_ollama_bin" pull qwen3:4b-instruct; then
    echo "Le téléchargement a échoué. Relancer plus tard sur une connexion stable."
    echo "Pour utiliser le site sans IA, lancer DEMARRER-MAC.command."
    read -r "?Appuyer sur Entrée pour fermer."
    exit 1
  fi
fi
echo "Ouvrir http://127.0.0.1:4173 dans un navigateur."
echo "Choisir Client & comité IA locale. Arrêt : Ctrl+C."
echo "Si le modèle manque, voir les instructions dans README.md."
node src/server.mjs
