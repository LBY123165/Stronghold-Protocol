#!/usr/bin/env python3
"""Show merge conflicts in a file with context, for manual review."""
import sys

path = sys.argv[1]
ctx = int(sys.argv[2]) if len(sys.argv) > 2 else 4

lines = open(path, encoding='utf-8', errors='replace').read().split('\n')
i = 0
n = 0
while i < len(lines):
    if lines[i].startswith('<<<<<<<'):
        n += 1
        # find markers
        j = i
        while j < len(lines) and not lines[j].startswith('>>>>>>>'):
            j += 1
        start = max(0, i - ctx)
        end = min(len(lines), j + 1 + ctx)
        print(f'--- conflict #{n} @ line {i+1} ---')
        for k in range(start, end):
            mark = ' '
            if k == i:
                mark = '>'
            elif lines[k].startswith('======='):
                mark = '|'
            elif lines[k].startswith('>>>>>>>'):
                mark = '>'
            print(f'{mark} {k+1:5d}| {lines[k]}')
        print()
        i = j + 1
    else:
        i += 1
print(f'total conflicts: {n}')
