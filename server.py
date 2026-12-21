#!/usr/bin/env python3
"""OBS 皮肤编辑器本地服务：提供静态文件与 skins.json 读写接口。"""
import concurrent.futures
import json
import os
import sys
import threading
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SKINS_FILE = ROOT / "skins.json"
LOCK = threading.Lock()
DEFAULT_DATA = {"version": 1, "activeId": "starlight", "skins": []}
QUEUE_PORTS = [6214, 6204] + [p for p in range(6200, 6231) if p not in (6214, 6204)] + [8000, 8080]


def probe_queue(port):
    request = urllib.request.Request(
        "http://127.0.0.1:%d/api/local/handshake" % port,
        headers={"X-Local-Handshake": "skin-editor", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=0.35) as response:
            if response.status != 200:
                return None
            data = json.loads(response.read().decode("utf-8"))
    except Exception:
        return None
    if not isinstance(data, dict) or not data.get("ok") or data.get("app") != "hanpi-live-queue":
        return None
    token = str(data.get("admin_token") or "")
    if not token:
        return None
    return {
        "found": True,
        "url": "http://127.0.0.1:%d" % port,
        "port": port,
        "admin_token": token,
        "name": "憨批排队机",
    }


def discover_queue():
    results = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        futures = {pool.submit(probe_queue, port): port for port in QUEUE_PORTS}
        for future in concurrent.futures.as_completed(futures):
            port = futures[future]
            try:
                result = future.result()
            except Exception:
                result = None
            if result:
                results[port] = result
    for port in QUEUE_PORTS:
        if port in results:
            return results[port]
    return {"found": False}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/api/queue/discover":
            self.send_json(200, discover_queue())
            return
        if self.path.split("?", 1)[0] == "/api/skins":
            with LOCK:
                if SKINS_FILE.exists():
                    try:
                        data = json.loads(SKINS_FILE.read_text(encoding="utf-8"))
                    except (OSError, ValueError):
                        data = DEFAULT_DATA
                else:
                    data = DEFAULT_DATA
            self.send_json(200, data)
            return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?", 1)[0] != "/api/skins":
            self.send_error(404)
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 2 * 1024 * 1024:
            self.send_json(400, {"error": "invalid body size"})
            return
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, ValueError):
            self.send_json(400, {"error": "invalid json"})
            return
        if not isinstance(data, dict) or not isinstance(data.get("skins"), list):
            self.send_json(400, {"error": "skins must be a list"})
            return
        payload = {
            "version": 1,
            "activeId": str(data.get("activeId") or "starlight"),
            "skins": data["skins"],
        }
        with LOCK:
            tmp = SKINS_FILE.with_suffix(".json.tmp")
            tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            os.replace(tmp, SKINS_FILE)
        self.send_json(200, {"ok": True})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print("OBS 皮肤编辑器已启动: http://127.0.0.1:%d/index.html" % port)
    print("皮肤文件: %s" % SKINS_FILE)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
