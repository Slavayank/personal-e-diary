# Apply once to a fresh English source copy before running build.ps1.
import json
from pathlib import Path

root = Path(__file__).resolve().parent
catalog = json.loads((root / 'ru.json').read_text(encoding='utf8'))
updates = {}
for name, entries in catalog.items():
    file = root / name
    source = file.read_text(encoding='utf8')
    for key, value in entries.items():
        if f'"{key}"' not in source:
            raise ValueError(f'{name} does not match the English source: {key}')
        source = source.replace(f'"{key}"', f'"{value}"')
    updates[file] = source
script = root / 'build.ps1'
updates[script] = (script.read_text(encoding='utf8').replace('en-us','ru-ru')
                   .replace('../windows ', '../windows/ru ')
                   .replace('..\\windows\\', '..\\windows\\ru\\'))
for file, source in updates.items():
    file.write_text(source, encoding='utf8')
