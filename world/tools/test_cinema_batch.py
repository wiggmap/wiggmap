"""Test a tram move in an isolated studio, with a stale and an unchanged build.
No dev server, account, published files or outgoing network requests.
"""
from pathlib import Path
import tempfile
import json
import shutil
import subprocess
import sys

source = Path(__file__).resolve().parents[1]
ledger = Path('tools/cinema-inventory.json')


def read(file):
    return json.loads(file.read_text(encoding='utf-8'))


with tempfile.TemporaryDirectory(prefix='wiggmap-') as tmp:
    world = Path(tmp)/'world'
    original = read(source/ledger)
    for folder in ('lib','destinations','tools','references'):
        shutil.copytree(source/folder, world/folder)
    copies = {'media/workshop/index.json','media/kyoto/presence/figures.webp'}
    for study in original['scenes'].values():
        copies.update(study['outputs'])
        copies.update(study['sources'])
    for file in copies:
        target = world/file
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(source/file,target)

    def run(*options, stale=False):
        result = subprocess.run([sys.executable,'-B',str(world/'tools/cinema-batch.py'), *options],
                                cwd=tmp, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        if stale:
            assert result.returncode and 'Missing or stale input' in result.stdout, result.stdout
        else:
            assert not result.returncode, result.stdout
        print(result.stdout.strip().splitlines()[-1], flush=True)

    recipe = world/'destinations/lisbon.json'
    tram = read(recipe)
    tram['motion'][0]['s'] += 3
    recipe.write_text(json.dumps(tram),encoding='utf-8')
    run(stale=True)
    run('--build')
    new = read(world/ledger)
    assert [k for k,v in original['scenes'].items() if v != new['scenes'][k]] == ['lisbon']
    assert read(world/'media/workshop/lisbon/set.json')['motion']==tram['motion']
    cover = 'media/workshop/lisbon/panorama/cover.webp'
    assert new['scenes']['lisbon']['outputs'][cover] != original['scenes']['lisbon']['outputs'][cover]
    run('--build')
    assert read(world/ledger)==new
    assert read(source/ledger)==original
    print('Only Lisbon changed. New framing verified. Warm build identical. Originals intact.')
