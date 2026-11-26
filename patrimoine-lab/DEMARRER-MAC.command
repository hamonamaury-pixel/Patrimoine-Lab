#!/bin/zsh
cd -- "$(dirname -- "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Installer Node.js LTS : https://nodejs.org/en/download"
  echo "Puis fermer et rouvrir Terminal."
  read -r "?Appuyer sur Entrée pour fermer."
  exit 1
fi
echo "Ouvrir http://127.0.0.1:4173 dans votre navigateur."
echo "Laisser cette fenêtre ouverte. Pour arrêter : Ctrl+C."
node src/server.mjs
