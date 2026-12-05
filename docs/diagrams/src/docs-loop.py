"""How Driftless keeps docs current (flowchart). Generates ../docs-loop.drawio.

Run once to create the file. After that, edit the .drawio in place: never regenerate over manual edits.
"""
import os
import sys
from pathlib import Path

SKILL = Path(os.environ.get('DRAWIO_DESIGN_SKILL', Path.home() / '.claude/plugins/cache/mitchstares-skills/drawio-design/0.3.0/skills/drawio-design'))
sys.path.insert(0, str(SKILL / 'scripts'))
from ddio import Diagram
d = Diagram('docs-loop', 560, 292, skin='light', profile='default', page_name='How Driftless keeps docs current')
W, H = 140, 64
pr    = d.node('pr',    20, 32, W, H, 'Product change', sub='pull request', kind='external')
skill = d.node('skill', 212, 32, W, H, 'docs-update', sub='agent skill', kind='focal')
dpr   = d.node('dpr',   400, 32, W, H, 'Docs change', sub='pull request', kind='backend')
site  = d.node('site',  400, 196, W, H, 'Docs site', sub='built by CI', kind='backend')
drift = d.node('drift', 212, 196, W, H, 'Drift check', sub='weekly', kind='backend')
issue = d.node('issue', 20, 196, W, H, 'Drift issue', sub='pages to review', kind='backend')
d.edge(pr, skill, exit=(1, 0.5), entry=(0, 0.5), hop=False)
d.edge(skill, dpr, 'opens', exit=(1, 0.5), entry=(0, 0.5), label_offset=(0, -14), hop=False)
d.edge(dpr, site, 'merge', exit=(0.5, 1), entry=(0.5, 0), label_offset=(28, 0), hop=False)
d.edge(site, drift, 'reads', exit=(0, 0.5), entry=(1, 0.5), label_offset=(0, -14))
d.edge(issue, skill, 'sweep', points=[(90, 146), (248, 146)], exit=(0.5, 0), entry=(36/140, 1), label_pos=0, label_offset=(0, -12), dashed=True)
d.edge(drift, issue, 'opens', exit=(0, 0.5), entry=(1, 0.5), label_offset=(0, -14))
print(d.save(Path(__file__).resolve().parents[1] / 'docs-loop.drawio'))
