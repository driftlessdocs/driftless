"""Internal docs behind your company sign-in (architecture). Generates docs/diagrams/docs-hosting.drawio.

Run once to create the file.
After that, edit the .drawio in place: never regenerate over manual edits.
  python docs/diagrams/src/docs-hosting.py
"""
import os
import sys
from pathlib import Path

SKILL = Path(os.environ.get('DRAWIO_DESIGN_SKILL', Path.home() / '.claude/plugins/cache/mitchstares-skills/drawio-design/0.3.0/skills/drawio-design'))
sys.path.insert(0, str(SKILL / 'scripts'))
from ddio import Diagram  # noqa: E402

d = Diagram('docs-hosting', 560, 368, skin='light', profile='default', page_name='Internal docs behind your sign-in')

user = d.node('user', 200, 24, 160, 48, 'People', sub='web browser', kind='external', rx=6)
signin = d.node('signin', 200, 112, 160, 48, 'Company sign-in', sub='your identity provider', kind='backend', rx=6)

d.zone('net', 24, 208, 512, 136, label='your network', dashed=True)
app = d.node('app', 88, 248, 176, 64, 'Your app', sub='app.example.com', kind='backend')
docs = d.node('docs', 296, 248, 176, 64, 'Docs container', sub=['docs.example.com', 'nginx, about 20 MB'], kind='focal')

d.edge(user, signin, exit=(0.5, 1), entry=(0.5, 0), hop=False, id='e-user-signin')
d.edge(signin, app, exit=(0.25, 1), entry=(0.5, 0), points=[(240, 184), (176, 184)], id='e-signin-app')
d.edge(signin, docs, exit=(0.75, 1), entry=(0.5, 0), points=[(320, 184), (384, 184)], kind='accent', width=1.4, id='e-signin-docs')

out = Path(__file__).resolve().parents[1] / 'docs-hosting.drawio'
print(d.save(out))
