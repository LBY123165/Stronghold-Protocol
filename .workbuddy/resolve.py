#!/usr/bin/env python3
"""Resolve merge conflicts with git's own three-way merge.

git already computed the conflict hunks during `git merge`; re-running
`git merge-file --diff3` on the staged sides gives the same hunks plus the
common ancestor, which is what a correct decision needs.

Policy per hunk:
  ours    keep our side (a branch-only feature)
  theirs  take the upstream side (the upstream release rewrote this)
  union   keep both sides' added lines
  smart   decide from the ancestor (the default)

Usage:
  resolve.py <policy> <file> [<file> ...]
"""
import os
import subprocess
import sys

TMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp')


def stage_text(path, stage):
    r = subprocess.run(['git', 'show', f':{stage}:{path}'], capture_output=True, text=True)
    return r.stdout


def merge_file(path):
    """Return git merge-file's diff3 output for the staged sides of `path`."""
    os.makedirs(TMP, exist_ok=True)
    paths = {}
    for stage, name in ((1, 'b'), (2, 'o'), (3, 't')):
        p = os.path.join(TMP, name)
        with open(p, 'w', encoding='utf-8', newline='') as fh:
            fh.write(stage_text(path, stage))
        paths[name] = p
    out = subprocess.run(
        ['git', 'merge-file', '-p', '--diff3', paths['o'], paths['b'], paths['t']],
        capture_output=True, text=True)
    return out.stdout


def split_hunks(text):
    """Yield (prefix_lines, ours, base, theirs, suffix_lines) for each conflict hunk.

    The markers git merge-file writes carry the temp-file names
    ('<<<<<<< /path/to/o'), so the match is on the line prefix, not the exact text.
    """
    lines = text.split('\n')
    i = 0
    n = len(lines)
    while i < n:
        if not lines[i].startswith('<<<<<<<'):
            i += 1
            continue
        # find the end marker of this hunk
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


def resolve(path, policy):
    merged = merge_file(path)
    out = []
    stats = []
    cursor = 0
    lines = merged.split('\n')
    for block, ours, base, theirs in split_hunks(merged):
        # the block's first line is the '<<<<<<<' marker: find its index in lines
        start = cursor
        while start < len(lines) and lines[start] != block[0]:
            start += 1
        out.extend(lines[cursor:start])
        body, verdict = decide(ours, base, theirs, policy)
        out.extend(body)
        # skip the whole original block
        end = start
        while end < len(lines) and not lines[end].startswith('>>>>>>>'):
            end += 1
        cursor = end + 1
        stats.append(verdict)
    out.extend(lines[cursor:])
    with open(path, 'w', encoding='utf-8', newline='') as fh:
        fh.write('\n'.join(out))
    return stats


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 1
    policy = sys.argv[1]
    for path in sys.argv[2:]:
        stats = resolve(path, policy)
        print(f'{path}: {len(stats)} hunks -> {stats}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
