#!/usr/bin/env python3
"""Merge a file from three explicit revisions and write the result.

`git merge-file` computes the hunks; this resolves them and writes the file.
The three sides are given as revisions so the merge is reproducible even after
the index already holds a merged (or empty) file.

Usage:
  merge3.py <file> <base-rev> <ours-rev> <theirs-rev> [policy]
"""
import subprocess
import sys

POLICIES = ('union', 'ours', 'theirs', 'smart')


def show(rev, path):
    r = subprocess.run(['git', 'show', f'{rev}:{path}'], capture_output=True, text=True)
    return r.stdout


def split_hunks(text):
    """Yield (block_lines, ours, base, theirs) for each conflict hunk."""
    lines = text.split('\n')
    i = 0
    n = len(lines)
    while i < n:
        if not lines[i].startswith('<<<<<<<'):
            i += 1
            continue
        j = i + 1
        while j < n and not lines[j].startswith('>>>>>>>'):
            j += 1
        if j >= n:
            break
        ours, base, theirs = [], [], []
        section = 'ours'
        for k in range(i + 1, j):
            st = lines[k].strip()
            if st.startswith('|||||||'):
                section = 'base'
                continue
            if st == '=======':
                section = 'theirs'
                continue
            (ours if section == 'ours' else base if section == 'base' else theirs).append(lines[k])
        yield lines[i:j + 1], ours, base, theirs
        i = j + 1


def decide(ours, base, theirs, policy):
    norm = lambda xs: [l.rstrip() for l in xs]
    O, B, T = norm(ours), norm(base), norm(theirs)
    if not O and not T:
        return [], 'both deleted'
    if not O:
        return T, 'we deleted -> theirs'
    if not T:
        return O, 'they deleted -> ours'
    if policy == 'ours':
        return O, 'take ours'
    if policy == 'theirs':
        return T, 'take theirs'
    if policy == 'union':
        return O + [l for l in T if l not in O], 'union'
    # smart: compare both sides against the ancestor
    noB = [l for l in O if l not in B]
    ntB = [l for l in T if l not in B]
    if not noB and ntB:
        return T, 'only they changed'
    if noB and not ntB:
        return O, 'only we changed'
    if set(noB) >= set(ntB):
        return O, 'we superset'
    if set(ntB) >= set(noB):
        return T, 'they superset'
    return O + [l for l in T if l not in O], 'union'


def main():
    if len(sys.argv) < 5:
        print(__doc__)
        return 1
    path, base_rev, ours_rev, theirs_rev = sys.argv[1:5]
    policy = sys.argv[5] if len(sys.argv) > 5 else 'union'

    base = show(base_rev, path)
    ours = show(ours_rev, path)
    theirs = show(theirs_rev, path)
    if not ours and not theirs:
        print(f'{path}: both sides empty, nothing to do')
        return 0

    import os
    tmp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp')
    os.makedirs(tmp, exist_ok=True)
    paths = {}
    for name, text in (('b', base), ('o', ours), ('t', theirs)):
        p = os.path.join(tmp, name)
        with open(p, 'w', encoding='utf-8', newline='') as fh:
            fh.write(text)
        paths[name] = p
    out = subprocess.run(
        ['git', 'merge-file', '-p', '--diff3', paths['o'], paths['b'], paths['t']],
        capture_output=True, text=True).stdout
    lines = out.split('\n')

    result = []
    cursor = 0
    stats = []
    for block, o, b, t in split_hunks(out):
        start = cursor
        while start < len(lines) and lines[start] != block[0]:
            start += 1
        result.extend(lines[cursor:start])
        body, verdict = decide(o, b, t, policy)
        result.extend(body)
        end = start
        while end < len(lines) and not lines[end].startswith('>>>>>>>'):
            end += 1
        cursor = end + 1
        stats.append(verdict)
    result.extend(lines[cursor:])
    text = '\n'.join(result)
    with open(path, 'w', encoding='utf-8', newline='') as fh:
        fh.write(text)
    print(f'{path}: {len(stats)} hunks -> {stats}  ({len(result)} lines)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
