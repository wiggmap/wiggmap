"""Verify the district references. Network is opt-in. No production writes.

    python world/tools/check_street.py --live
    python world/tools/check_street.py --cache /path/to/response-bodies

When using a private cache, each raw HTML body is named after its source key.
The original site HTML is not distributed with WiggMap.
"""
import argparse
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from subprocess import run


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = 0
        self.content = []

    def handle_starttag(self, tag, attrs):
        if tag in {'script','style','svg','noscript'}:
            self.skip += 1

    def handle_endtag(self, tag):
        if tag in {'script','style','svg','noscript'}:
            self.skip = max(0, self.skip - 1)

    def handle_data(self, data):
        if not self.skip:
            self.content.append(data)


def examine(entry):
    key, source = entry
    target = urlparse(source['href'])
    if target.scheme != 'https' or target.hostname not in {'www.riotur.rio','www.metrorio.com.br','kyoto.travel'}:
        return key, 'unrecognised address', False
    if options.live:
        response = run(['curl','--fail','--silent','--show-error','--compressed',
                        '--max-time','20','--max-filesize','5000000',source['href']], capture_output=True)
        if response.returncode:
            return key, response.stderr.decode('utf-8', errors='replace').strip(), False
        body = response.stdout
    else:
        body = (options.cache / key).read_bytes()
    parser = Text()
    parser.feed(body.decode('utf-8'))
    text = ' '.join(''.join(parser.content).split())
    missing = [part for part in source['passages'] if part not in text]
    if missing:
        return key, 'review needed for ' + repr(missing), False
    if hashlib.sha256(body).hexdigest() != source['sha256']:
        return key, 'body has changed, passages still found. Check context.', options.live
    return key, 'snapshot and passage checks passed', True


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--live', action='store_true')
    mode.add_argument('--cache', type=Path)
    options = parser.parse_args()
    source_path = Path(__file__).resolve().parents[1] / 'lib/street-sources.js'
    sources = json.loads(source_path.read_text().split('export const streetSources=',1)[1])
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(examine, sources.items()))
    for key, message, _ in results:
        print(key, message)
    if not all(ok for _, _, ok in results):
        raise SystemExit(1)
