// Exécuter depuis dashboard/ avec le Node du projet. Aucun secret dans le plist.
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
const label = 'moda.circular.capacity';
const dir = path.join(homedir(), 'Library', 'LaunchAgents');
const file = path.join(dir, label + '.plist');
const xml = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
if (
  process.platform !== 'darwin' ||
  !process.getuid() ||
  process.cwd() !== import.meta.dirname
)
  throw Error('Utiliser le compte macOS courant depuis dashboard/');
await mkdir(dir, { recursive: true });
await writeFile(
  file,
  `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>Label</key><string>${label}</string>
<key>WorkingDirectory</key><string>${xml(process.cwd())}</string>
<key>ProgramArguments</key><array><string>${xml(process.execPath)}</string><string>--experimental-strip-types</string><string>collect.mjs</string></array>
<key>StartCalendarInterval</key><dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>0</integer></dict>
</dict></plist>\n`,
  { mode: 0o600, flag: 'wx' }
);
execFileSync('/usr/bin/plutil', ['-lint', file]);
execFileSync('/bin/launchctl', ['bootstrap', 'gui/' + process.getuid(), file]);
