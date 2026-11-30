#!/usr/bin/env python3
"""Report our branch's methods/exports that the upstream file does not define.

The merge took the upstream side of several conflicted files; a method or export
that only our branch had is a candidate that the merge dropped.
"""
import os
import re
import subprocess

OURS = 'ea5a4dcd'          # our branch before the merge
THEIRS = 'sync/upstream-0.3.3'

out = subprocess.run(
    ['git', 'diff', '--name-status', OURS, THEIRS, '--', 'server/', 'shared/', 'public/js/', 'tools/'],
    capture_output=True, text=True).stdout.strip().split('\n')

cands = []
for line in out:
    p = line.split('\t')
    if len(p) == 2 and p[0] in ('M', 'A'):
        cands.append(p[1])

METHOD = re.compile(r'^  (?:async )?(?:get |set )?([A-Za-z_][A-Za-z0-9_]*)\s*\(', re.M)
EXPORT = re.compile(r'^export (?:async )?function ([A-Za-z_][A-Za-z0-9_]*)', re.M)
CONSTA = re.compile(r'^export const ([A-Za-z_][A-Za-z0-9_]*)', re.M)


def show(ref, path):
    r = subprocess.run(['git', 'show', f'{ref}:{path}'], capture_output=True, text=True)
    return r.stdout


missing = []
for f in cands:
    if not os.path.exists(f):
        continue
    ours, theirs = show(OURS, f), show(THEIRS, f)
    if not ours or not theirs:
        continue
    lost_m = sorted(set(METHOD.findall(ours)) - set(METHOD.findall(theirs)))
    lost_e = sorted((set(EXPORT.findall(ours)) | set(CONSTA.findall(ours)))
                    - (set(EXPORT.findall(theirs)) | set(CONSTA.findall(theirs))))
    if lost_m or lost_e:
        missing.append((f, lost_m, lost_e))

print(f'checked {len(cands)} files, {len(missing)} with gaps')
for f, m, e in missing:
    print(f'  {f}')
    if m:
        print(f'    methods: {", ".join(m)}')
    if e:
        print(f'    exports: {", ".join(e)}')
