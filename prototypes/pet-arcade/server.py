"""Loopback-only exhibition server. Audio is decoded in memory and discarded."""
import argparse
import io
import json
import mimetypes
import os
import re
import threading
import wave
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ASSETS = ROOT / 'apps/desktop/public/assets'
MODEL = ROOT / '.local/arcade/vosk-model-small-ko-0.22'
model = None
model_lock = threading.Lock()
decode_slot = threading.BoundedSemaphore(2)


def cue_matches(blob, number, is_wave):
    import vosk
    global model
    if is_wave:
        with wave.open(io.BytesIO(blob)) as wav:
            if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) != (1, 2, 16000):
                raise ValueError('format')
            blob = wav.readframes(16000 * 12)
    if len(blob) % 2:
        raise ValueError('pcm')
    with model_lock:
        if model is None:
            vosk.SetLogLevel(-1)
            # Kaldi on Windows cannot open an absolute path containing Hangul.
            model = vosk.Model(os.path.relpath(MODEL))
    rec = vosk.KaldiRecognizer(model, 16000)
    rec.SetWords(True)
    segments = []
    for pos in range(0, len(blob), 8000):
        if rec.AcceptWaveform(blob[pos:pos + 8000]):
            segments.append(json.loads(rec.Result()))
    segments.append(json.loads(rec.FinalResult()))
    for seg in segments:
        words = seg.get('result', [])
        for word, following in zip(words, words[1:]):
            if (word['word'].strip('[]') == str(number) and word['conf'] >= 0.70
                    and following['word'].startswith('번') and following['conf'] >= 0.65):
                return True
    return False


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, status, data, kind):
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def result(self, status, **values):
        self.send(status, json.dumps(values).encode(), 'application/json')

    def local(self):
        address = '127.0.0.1:' + str(self.server.server_port)
        return (self.headers.get('Host') == address and
                self.headers.get('Origin', 'http://' + address) == 'http://' + address)

    def do_GET(self):
        if not self.local():
            return self.result(403)
        url = urlsplit(self.path).path
        if url == '/api/health':
            return self.result(200, app='pet-arcade', model=MODEL.is_dir())
        if url == '/api/focus-preferences':
            path = ROOT / '.local/arcade/focus-preferences.json'
            try:
                minutes = json.loads(path.read_text(encoding='utf-8')).get('minutes')
            except (OSError, ValueError, AttributeError):
                minutes = None
            return self.result(200, minutes=minutes if minutes in (1, 5, 15, 30) else None)
        if url == '/focus-extension.zip':
            with io.BytesIO() as buf:
                with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as archive:
                    for part in (HERE / 'focus-extension').iterdir():
                        if part.is_file():
                            archive.write(part, part.name)
                return self.send(200, buf.getvalue(), 'application/zip')
        if url == '/resting.webp':
            return self.send(200, (HERE / 'focus-extension/resting.webp').read_bytes(), 'image/webp')
        base = HERE / 'dist'
        path = url.lstrip('/') or 'index.html'
        if re.match(r'^/assets/(companion-v1|motions|pet|soft-pet|fonts)/', url):
            base, path = ASSETS, url[len('/assets/'):]
        elif url in ['/audio/counter-a.wav', '/audio/counter-b.wav', '/capture.js']:
            base = HERE
        file = (base / path).resolve()
        if not file.is_relative_to(base.resolve()) or not file.is_file():
            return self.result(404)
        mime = 'text/javascript' if file.suffix == '.js' else mimetypes.guess_type(file.name)[0]
        self.send(200, file.read_bytes(), mime or 'application/octet-stream')

    def do_POST(self):
        if not self.local():
            return self.result(403)
        if self.path != '/api/hear':
            return self.result(404)
        try:
            number = int(self.headers.get('X-Ticket', '0'))
            size = int(self.headers.get('Content-Length', '0'))
            kind = self.headers.get('Content-Type')
            if not 1 <= number <= 99 or not 0 < size <= 400000 or kind not in ('audio/pcm', 'audio/wav'):
                return self.result(400)
            if not decode_slot.acquire(False):
                return self.result(429)
            try:
                match = cue_matches(self.rfile.read(size), number, kind == 'audio/wav')
                self.result(200, match=match)
            finally:
                decode_slot.release()
        except (ValueError, EOFError, wave.Error):
            self.result(400)
        except Exception:
            # Never include audio, transcript or local paths in a response or log.
            self.result(503, error='decoder-unavailable')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=41877)
    os.chdir(ROOT)
    port = parser.parse_args().port
    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
