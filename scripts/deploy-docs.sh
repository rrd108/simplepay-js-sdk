#!/bin/bash
# Deploy the built VitePress docs to https://simplepay.webmania.cc (static site).
# Usage: yarn docs:deploy   (builds first, then runs this script)
set -euo pipefail

SERVER_HOST="simplepay_balarama"   # ssh alias from ~/.ssh/config
REMOTE_DOCS_PATH="web/"            # ISPConfig web root, relative to the ssh user's home
LOCAL_BUILD_PATH="docs/.vitepress/dist/"

if [ ! -f "${LOCAL_BUILD_PATH}index.html" ]; then
    echo "❌ Build not found in $LOCAL_BUILD_PATH. Run 'yarn docs:build' first."
    exit 1
fi

echo "📤 Uploading docs to $SERVER_HOST:$REMOTE_DOCS_PATH ..."
# --delete removes pages that no longer exist; /stats is ISPConfig's own folder, keep it.
rsync -az --delete --chmod=D755,F644 \
    --exclude='/stats' \
    "$LOCAL_BUILD_PATH" "$SERVER_HOST:$REMOTE_DOCS_PATH"

echo "✅ Docs deployed: https://simplepay.webmania.cc/"
