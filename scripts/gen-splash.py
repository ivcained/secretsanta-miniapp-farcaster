#!/usr/bin/env python3
"""Generate the NS-flavoured Secret Santa splash via Surplus images API.

Usage: python3 scripts/gen-splash.py "<prompt>" out.png [model] [size]
Model defaults to venice-gpt-image-2 (top tier on the Surplus feed).
The key is read from SURPLUS_INTELLIGENCE_API_KEY (in /root/.hermes/.env).
"""
import base64
import json
import os
import sys
import urllib.request

KEY = os.environ.get("SURPLUS_INTELLIGENCE_API_KEY", "")
BASE = os.environ.get("SURPLUS_BASE", "https://api.surplusintelligence.ai")


def main() -> None:
    prompt = sys.argv[1]
    out = sys.argv[2]
    model = sys.argv[3] if len(sys.argv) > 3 else "venice-gpt-image-2"
    size = sys.argv[4] if len(sys.argv) > 4 else "1024x1024"
    if not KEY:
        raise SystemExit("SURPLUS_INTELLIGENCE_API_KEY is not set")

    body = json.dumps({"model": model, "prompt": prompt, "size": size}).encode()
    req = urllib.request.Request(
        f"{BASE}/v1/images/generations",
        data=body,
        headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=240) as r:
        res = json.loads(r.read())
    item = (res.get("data") or [{}])[0]
    if item.get("b64_json"):
        data = base64.b64decode(item["b64_json"])
    elif item.get("url"):
        with urllib.request.urlopen(item["url"], timeout=120) as r:
            data = r.read()
    else:
        raise SystemExit(f"no image in response: {json.dumps(res)[:400]}")
    open(out, "wb").write(data)
    print(f"wrote {out} ({len(data)} bytes) via {model}")


if __name__ == "__main__":
    main()
