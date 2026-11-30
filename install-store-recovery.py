#!/usr/bin/env python3
"""Run from the StoreEngine-PK Git checkout. Installs checkout monitoring and Codespace recovery."""
import json
import subprocess
from pathlib import Path

MONITOR = "\n// Store Engine service recovery\n(() => {\n  if (location.protocol === 'file:' || window.NATUR_WALA_PLATFORM || !window.NATUR_WALA_CHECKOUT_ORIGIN) return;\n  const service = new URL(window.NATUR_WALA_CHECKOUT_ORIGIN);\n  if (!['https:', 'http:'].includes(service.protocol)) return;\n  const codespace = /^([a-z0-9-]+)-8787\\.app\\.github\\.dev$/.exec(service.hostname);\n  const executive = /\\/(executive|owner)\\.html$/.test(location.pathname);\n  function start() {\n    const bar = document.createElement('aside');\n    bar.setAttribute('aria-label', 'Checkout service status');\n    bar.style.cssText = 'position:sticky;top:0;z-index:2147483646;padding:9px 16px;background:#fff5d9;color:#402800;font:500 15px/1.5 system-ui;box-shadow:0 1px 5px #0002;text-align:center;overflow-wrap:anywhere';\n    const label = document.createElement('span');\n    label.setAttribute('role', 'status');\n    function control(element, text) {\n      element.textContent = text;\n      element.style.cssText = 'display:inline-block;margin:4px 6px;padding:3px 9px;border:1px solid currentColor;border-radius:5px;background:white;color:#254263;font:inherit;cursor:pointer';\n      bar.append(element);\n      return element;\n    }\n    bar.append(label);\n    const retry = control(document.createElement('button'), 'Check again');\n    retry.type = 'button';\n    const refresh = control(document.createElement('button'), 'Refresh page');\n    refresh.type = 'button';\n    refresh.onclick = () => location.reload();\n    let recovery;\n    if (executive && codespace) {\n      recovery = control(document.createElement('a'), 'Open GitHub to start service');\n      recovery.href = 'https://' + codespace[1] + '.github.dev/';\n      recovery.target = '_blank';\n      recovery.rel = 'noopener noreferrer';\n    }\n    bar.hidden = true;\n    document.body.prepend(bar);\n    let checking = false;\n    let wasDown = false;\n    async function check() {\n      if (checking || document.hidden) return;\n      checking = true;\n      const abort = new AbortController();\n      const timer = setTimeout(() => abort.abort(), 6000);\n      let up = false;\n      try {\n        const reply = await fetch(new URL('/health', service), {cache:'no-store', credentials:'omit', signal:abort.signal});\n        up = reply.ok && (await reply.json()).status === 'ok';\n      } catch { /* Network, timeout and origin errors all prevent checkout access. */ }\n      finally { clearTimeout(timer); checking = false; }\n      if (!up) wasDown = true;\n      const message = up ? 'Checkout is available again.' : navigator.onLine ? 'Checkout service is unreachable. Please try again shortly.' : 'Your device is offline. Reconnect to check checkout availability.';\n      if (label.textContent !== message) label.textContent = message;\n      bar.hidden = !wasDown;\n      retry.style.display = up ? 'none' : 'inline-block';\n      refresh.style.display = up ? 'inline-block' : 'none';\n      if (recovery) recovery.style.display = up || !navigator.onLine ? 'none' : 'inline-block';\n    }\n    retry.onclick = check;\n    document.addEventListener('visibilitychange', check);\n    window.addEventListener('online', check);\n    window.addEventListener('offline', check);\n    check();\n    setInterval(check, 30000);\n  }\n  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});\n  else start();\n})();\n"
STARTER = '#!/usr/bin/env bash\nset -eu\ncd "$(dirname "$0")/.."\nport="${PORT:-8787}"\ndata="${NW_DATA_DIR:-/workspaces/.store-engine-private/$(basename "$PWD")}"\nexport NW_DATA_DIR="$data"\numask 077\nif [ ! -s "$data/workspace.json" ]; then\n  echo "No initialized Store Engine workspace in $data. Use your original Codespace and data directory."\n  exit 1\nfi\nhealthy() { curl -fsS --max-time 2 "http://127.0.0.1:$port/health" 2>/dev/null | grep -q \'"status":"ok"\'; }\nif healthy; then exit 0; fi\nnohup bash checkout-service/run.sh serve </dev/null >>"$data/service.log" 2>&1 &\nfor attempt in {1..15}; do\n  sleep 1\n  if healthy; then echo \'Checkout service is ready.\'; exit 0; fi\ndone\necho "Checkout service did not become ready. Check $data/service.log." >&2\nexit 1\n'

def main():
    root = Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
    folder = root / "checkout-service"
    if not (folder / "run.sh").is_file():
        raise SystemExit("Open the StoreEngine-PK repository terminal before running this installer.")
    replacements = {}
    for base in [root, root / "github-pages"]:
        api = base / "checkout-service/service.mjs"
        if not api.exists():
            continue
        source = api.read_text()
        probe = '  if (path === "/health" && method === "GET") return { status: "ok" };'
        vary = '  res.setHeader("Cache-Control", "no-store");'
        if source.count(probe) != 1 or vary not in source:
            raise SystemExit(f"Unrecognized service version in {api}. No files changed.")
        # The status must be readable by the configured storefront origin in a browser.
        pos = source.index(vary)
        if source.index(probe) < pos:
            replacements[api] = source.replace(probe + "\n", "", 1).replace(vary, vary + "\n" + probe, 1)
    for base in [root, root / "github-pages", root / "frontend/local"]:
        config = base / "central-config.js"
        if config.exists():
            content = config.read_text()
            if "// Store Engine service recovery" not in content:
                replacements[config] = content + "\n" + MONITOR

    starter = root / "checkout-service/resume.sh"
    replacements[starter] = STARTER
    hook = "bash checkout-service/resume.sh"
    dev = root / ".devcontainer/devcontainer.json"
    if not dev.exists() and (root / ".devcontainer.json").exists():
        dev = root / ".devcontainer.json"
    if dev.exists():
        try:
            settings = json.loads(dev.read_text())
        except ValueError:
            raise SystemExit(f"Existing {dev} uses JSON comments. Add postAttachCommand manually: {hook}, then run installer with a plain JSON config.")
    else:
        settings = {"name": "StoreEngine-PK", "image": "mcr.microsoft.com/devcontainers/universal:2"}
    old = settings.get("postAttachCommand")
    if old is None:
        settings["postAttachCommand"] = hook
    elif old != hook:
        if isinstance(old, dict):
            if old.get("storeEngineRecovery", hook) != hook:
                raise SystemExit("A different storeEngineRecovery hook already exists. No files changed.")
            old["storeEngineRecovery"] = hook
        else:
            settings["postAttachCommand"] = {"existing": old, "storeEngineRecovery": hook}
    replacements[dev] = json.dumps(settings, indent=2) + "\n"
    for path, content in replacements.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content)
    print("Installed. Review git status, commit the changed config, service and devcontainer files, then push. Rebuild the existing Codespace once to apply postAttachCommand.")
if __name__ == "__main__":
    main()
