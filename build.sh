set -e
cd "$(dirname "$0")"
mkdir -p build
cat src/template.ts src/core.ts src/pack.ts src/demo.ts src/ui.ts src/views.ts src/registers.ts src/prod.ts src/boot.ts > build/app.ts
tsc -p .
python3 build.py
