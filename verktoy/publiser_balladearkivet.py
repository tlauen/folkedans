"""Publiseringsjobben identifiserer seg med eit kortliva GitHub OIDC-bevis.

Ingen personleg GitHub-token eller databasepassord blir kopierte til panelet.
Publiseringsdata inneheld berre uttrykkeleg tillatne offentlege felt.
"""
import argparse
from datetime import datetime, timezone
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

BASE = 'https://folkedans-redaksjon.vercel.app'
ROOT = Path(__file__).resolve().parents[1]
META = Path(os.environ.get('RUNNER_TEMP', '/tmp')) / 'balladearkivet-publication.json'


def identity():
    url = os.environ['ACTIONS_ID_TOKEN_REQUEST_URL'] + '&' + urlencode({'audience': BASE})
    request = Request(url, headers={'Authorization': 'Bearer ' + os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']})
    with urlopen(request, timeout=30) as response:
        return json.load(response)['value']


def api(operation, **fields):
    request = Request(BASE + '/api/publication/worker', data=json.dumps({'operation': operation, **fields}).encode(),
                      headers={'Authorization': 'Bearer ' + identity(), 'Content-Type': 'application/json'})
    with urlopen(request, timeout=90) as response:
        content = response.read(4 * 1024 * 1024 + 1)
        if len(content) > 4 * 1024 * 1024:
            raise ValueError('Publiseringssvaret er for stort')
        return content if operation == 'data' else json.loads(content)


def validate(data):
    if data.get('schema_version') != 1 or set(data) != {'schema_version', 'entities', 'links', 'decisions'}:
        raise ValueError('Ukjend publiseringsformat')
    allowed = {
        'entities': {'id', 'kind', 'label', 'aliases', 'details', 'active', 'merged_into', 'public_path'},
        'links': {'record_url', 'role', 'entity_id'},
        'decisions': {'id', 'entity_ids', 'reason', 'evidence', 'credit'},
    }
    for collection, fields in allowed.items():
        for item in data[collection]:
            if set(item) != fields:
                raise ValueError('Publiseringsdata har felt som ikkje er godkjende for offentleg vising')
    for item in data['entities']:
        path = item['public_path']
        if not path.startswith('/ballade/') or not path.endswith('/') or '..' in path or '\\' in path or '//' in path:
            raise ValueError('Ugyldig offentleg registeradresse')


def run(operation):
    if operation == 'claim':
        batch = api('claim')['batch']
        if batch and (not re.fullmatch(r'[0-9a-f-]{36}', batch['id']) or not re.fullmatch(r'[0-9a-f]{64}', batch['content_hash'])):
            raise ValueError('Ugyldig publisering')
        META.write_text(json.dumps(batch))
        with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
            output.write('pending=' + ('true' if batch else 'false') + '\n')
        print('Publisering henta.' if batch else 'Ingen publisering ventar.')
        return
    if not META.exists():
        return
    batch = json.loads(META.read_text())
    if not batch:
        return
    if operation == 'download':
        compressed = api('data', batch_id=batch['id'])
        with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as source:
            content = source.read(32 * 1024 * 1024 + 1)
        if len(content) > 32 * 1024 * 1024 or hashlib.sha256(content).hexdigest() != batch['content_hash']:
            raise ValueError('Publiseringsdata stemmer ikkje med kontrollsummen')
        validate(json.loads(content))
        folder = ROOT / 'ballade/redaksjon'
        folder.mkdir(exist_ok=True)
        (folder / 'data.json').write_bytes(content)
        marker = {'publication_id': batch['id'], 'revision': batch['revision'], 'content_hash': batch['content_hash'], 'generated_at': datetime.now(timezone.utc).isoformat()}
        (folder / 'publisering.json').write_text(json.dumps(marker, ensure_ascii=False, indent=2) + '\n')
        print('Offentlege registerdata klare for bygging.')
    elif operation == 'committed':
        sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
        api('committed', batch_id=batch['id'], commit_sha=sha)
    elif operation == 'completed':
        for attempt in range(40):
            try:
                api('completed', batch_id=batch['id'])
                print('Publisert i Balladearkivet og kontrollert på den offentlege sida.')
                return
            except HTTPError as error:
                if error.code != 409:
                    raise
            print('Ventar på at den offentlege sida skal bli oppdatert...')
            time.sleep(15)
        raise RuntimeError('Den offentlege sida vart ikkje stadfesta innan tidsgrensa')
    elif operation == 'failed':
        api('failed', batch_id=batch['id'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('operation', choices=['claim', 'download', 'committed', 'completed', 'failed'])
    run(parser.parse_args().operation)
