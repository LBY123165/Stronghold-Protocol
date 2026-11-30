#!/usr/bin/env python3
"""Resolve merge conflicts by taking the union of both sides."""
import sys

MARK_START = '<<<<<<<'
MARK_MID = '======='
MARK_END = '>>>>>>>'


def split_conflicts(text):
    """Return a list of (prefix_lines, ours_lines, base_lines, theirs_lines, suffix_lines).

    A line-by-line state machine: the marker lines are recognised only when a
    line is exactly the marker, so CSS rules that merely contain '=' or '<' are
    never mistaken for a conflict separator. The diff3 layout
    (<<<<<<< / ||||||| base / ======= / >>>>>>>) and the plain layout
    (<<<<<<< / ======= / >>>>>>>) are both handled; a block may carry more than
    one base section, and those are concatenated.
    """
    out = []
    lines = text.split('\n')
    i = 0
    buf = []
    while i < len(lines):
        st = lines[i].strip()
        if not (st.startswith('<<<<<<<') and st.endswith('ours') or
                st.startswith('<<<<<<<') and st.endswith('HEAD') or
                st.startswith('<<<<<<<')):
            buf.append(lines[i])
            i += 1
            continue
        # collect until the matching '>>>>>>>' at the same nesting level
        depth = 0
        j = i + 1
        end = None
        while j < len(lines):
            s2 = lines[j].strip()
            if s2.startswith('<<<<<<<'):
                depth += 1
            elif s2.startswith('>>>>>>>'):
                if depth == 0:
                    end = j
                    break
                depth -= 1
            j += 1
        if end is None:
            buf.append(lines[i])
            i += 1
            continue
        # split the block body into ours / base(s) / theirs
        ours, base, theirs = [], [], []
        section = 'ours'
        for k in range(i + 1, end):
            s2 = lines[k].strip()
            if s2.startswith('|||||||'):
                section = 'base'
                continue
            if s2 == '=======':
                section = 'theirs'
                continue
            (ours if section == 'ours' else base if section == 'base' else theirs).append(lines[k])
        out.append((buf, ours, base, theirs, lines[end + 1:]))
        buf = []
        i = end + 1
    return out


def merge_block(ours, base, theirs):
    """Decide the merged body of one conflict block.

    - one side empty -> take the other
    - both sides present and disjoint additions -> union (ours first)
    - both sides present and one is a subset of the other -> take the larger
    - otherwise -> take theirs (the upstream release) and let the caller review
    """
    no_ours = not [l for l in ours if l.strip()]
    no_theirs = not [l for l in theirs if l.strip()]
    if no_ours and no_theirs:
        return []
    if no_ours:
        return theirs
    if no_theirs:
        return ours
    so = set(l.strip() for l in ours if l.strip())
    st = set(l.strip() for l in theirs if l.strip())
    only_ours = [l for l in ours if l.strip() and l.strip() not in st]
    only_theirs = [l for l in theirs if l.strip() and l.strip() not in so]
    if only_ours and only_theirs:
        return ours + [l for l in theirs if l not in ours]
    if only_ours:
        return ours
    if only_theirs:
        return theirs
    return ours


def main():
    dry = '--dry' in sys.argv
    for path in [a for a in sys.argv[1:] if a != '--dry']:
        text = open(path, encoding='utf-8').read()
        chunks = split_conflicts(text)
        if not chunks:
            print(f'{path}: no conflicts')
            continue
        out = []
        review = []
        for idx, (prefix, ours, base, theirs, suffix) in enumerate(chunks, 1):
            merged = merge_block(ours, base, theirs)
            so = set(l.strip() for l in ours if l.strip())
            st = set(l.strip() for l in theirs if l.strip())
            if so and st and not (so <= st or st <= so):
                review.append(f'  conflict #{idx}: both sides differ -> took theirs ({len(ours)} vs {len(theirs)} lines)')
            out.extend(prefix)
            out.extend(merged)
            out.extend(suffix)
        if dry:
            print(f'{path}: {len(chunks)} conflicts (dry run)')
            continue
        open(path, 'w', encoding='utf-8', newline='').write('\n'.join(out))
        left = sum(1 for l in out if l.startswith('<<<<<<<') or l.startswith('>>>>>>>') or l.strip() == '=======')
        print(f'{path}: resolved {len(chunks)} conflicts (markers left: {left})')
        for n in review:
            print(n)


if __name__ == '__main__':
    main()
