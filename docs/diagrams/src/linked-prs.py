"""Linked product and docs pull requests (flowchart). Generates docs/diagrams/linked-prs.drawio.

Run once to create the file. After that, edit the .drawio in place: never regenerate over manual edits.
  python docs/diagrams/src/linked-prs.py
"""
import os
import re
import sys
from pathlib import Path
from xml.sax.saxutils import quoteattr

SKILL = Path(os.environ.get('DRAWIO_DESIGN_SKILL', Path.home() / '.claude/plugins/cache/mitchstares-skills/drawio-design/0.3.0/skills/drawio-design'))
sys.path.insert(0, str(SKILL / 'scripts'))
from ddio import Diagram  # noqa: E402


def restyle(d, cid, layer='nodes', **kv):
    cells = d.layers[layer]
    for i, cell in enumerate(cells):
        if f'id="{cid}"' in cell:
            m = re.search(r' style="([^"]*)"', cell)
            st = dict(p.split('=', 1) if '=' in p else (p, None) for p in m.group(1).split(';') if p)
            st.update(kv)
            s = ''.join(f'{k}={v};' if v is not None else f'{k};' for k, v in st.items())
            cells[i] = cell[:m.start()] + f' style={quoteattr(s)}' + cell[m.end():]
            return cid
    raise KeyError(cid)


d = Diagram('linked-prs', 560, 552, skin='light', profile='default')
X = 100  # spine column, 160 wide
start = d.node('start', X, 24, 160, 48, 'Product PR ready', kind='external', rx=20)
run = d.node('run', X, 104, 160, 48, 'Run /docs-update', sub='reads the PR diff', kind='backend', rx=6)
q = d.node('q', X - 20, 184, 200, 96, 'Can a user or\noperator see it?', kind='backend', shape='rhombus')
skip = d.node('skip', 360, 208, 168, 48, 'Docs: not needed', sub='reason in PR body', kind='external', rx=20)
draft = d.node('draft', X, 312, 160, 48, 'Draft docs PR', sub='linked both ways', kind='backend', rx=6)
merge = d.node('merge', X, 392, 160, 48, 'Product PR merges', kind='backend', rx=6)
finish = d.node('finish', X, 472, 160, 56, 'Finish docs PR', sub='/docs-update finish', kind='focal', rx=20)

for n in (start, merge):
    restyle(d, n, spacingTop='13')
for n in (run, draft, skip):
    restyle(d, n, spacingTop='9')
    restyle(d, f'{n}-sub1', verticalAlign='top')
restyle(d, q, spacingTop='31', spacingLeft='0', spacingRight='0')
restyle(d, finish, spacingTop='13')
restyle(d, f'{finish}-sub1', verticalAlign='top')

muted = d._font_color('muted')
down, up = (0.5, 1), (0.5, 0)
d.edge(start, run, exit=down, entry=up, hop=False, id='e-start-run')
d.edge(run, q, exit=down, entry=up, hop=False, id='e-run-q')
e = d.edge(q, skip, 'No', exit=(1, 0.5), entry=(0, 0.5), hop=False, label_offset=(-4, -14), id='e-q-no')
restyle(d, e, 'edges', fontColor=muted)
e = d.edge(q, draft, 'Yes', exit=down, entry=up, hop=False, label_offset=(24, -4), id='e-q-yes')
restyle(d, e, 'edges', fontColor=muted)
d.edge(draft, merge, exit=down, entry=up, hop=False, id='e-draft-merge')
e = d.edge(merge, finish, exit=down, entry=up, kind='accent', width=1.4, hop=False, id='e-merge-finish')

out = Path(__file__).resolve().parents[1] / 'linked-prs.drawio'
print(d.save(out))
