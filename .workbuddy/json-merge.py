#!/usr/bin/env python3
"""Resolve merge conflicts in JSON files by merging both sides' keys.

A conflict that is purely "each side added entries" resolves by taking the
union of the keys, so neither side's strings are lost.
"""
import json
import sys

MARK_START = '<<<<<<<'
MARK_MID = '======='
MARK_END = '>>>>>>>'


def split_conflicts(text):
    """Return a list of (prefix_lines, ours_text, theirs_text, suffix_lines)."""
    out = []
    lines = text.split('\n')
    i = 0
    buf = []
    while i < len(lines):
        if lines[i].startswith(MARK_START):
            j = i
            while j < len(lines) and not lines[j].startswith(MARK_END):
                j += 1
            k = i
            while k < len(lines) and not lines[k].startswith(MARK_MID):
                k += 1
            ours = '\n'.join(lines[i + 1:k])
            theirs = '\n'.join(lines[k + 1:j])
            out.append((buf, ours, theirs, lines[j + 1:]))
            buf = []
            i = j + 1
        else:
            buf.append(lines[i])
            i += 1
    return out


def try_json(fragment):
    """Parse a fragment that may be a full JSON object or a body of key/value pairs."""
    frag = (fragment or '').strip()
    if not frag:
        return None
    for cand in (frag, '{\n' + frag + '\n}'):
        try:
            v = json.loads(cand)
            if isinstance(v, dict):
                return v
        except Exception:
            pass
    return None


def main():
    for path in sys.argv[1:]:
        text = open(path, encoding='utf-8').read()
        chunks = split_conflicts(text)
        if not chunks:
            print(f'{path}: no conflicts')
            continue
        out = []
        failed = 0
        for prefix, ours, theirs, suffix in chunks:
            jo = try_json(ours)
            jt = try_json(theirs)
            if jo is None or jt is None:
                failed += 1
                out.extend(prefix)
                out.extend(['<<<<<<< MERGE-FAILED-OURS', ours, '=======', theirs, '>>>>>>> MERGE-FAILED'])
                out.extend(suffix)
                continue
            merged = dict(jo)
            for k, v in jt.items():
                if k in merged and merged[k] != v:
                    print(f'  {path}: key {k!r} differs -> keeping ours')
                    continue
                merged[k] = v
            out.extend(prefix)
            out.append(',\n'.join(
                f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}'
                for k, v in merged.items()))
            out.extend(suffix)
        if failed:
            print(f'{path}: {failed} conflicts NOT resolved')
            continue
        new = '\n'.join(out)
        try:
            json.loads(new)
        except Exception as e:
            print(f'{path}: MERGED JSON INVALID ({e}) - not written')
            continue
        open(path, 'w', encoding='utf-8', newline='').write(new)
        print(f'{path}: resolved {len(chunks)} conflicts (JSON union)')


if __name__ == '__main__':
    main()
