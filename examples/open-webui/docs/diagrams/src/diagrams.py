import sys
from pathlib import Path
import os
SKILL = Path(os.environ.get('DRAWIO_DESIGN_SKILL', Path.home() / '.claude/plugins/cache/mitchstares-skills/drawio-design/0.3.0/skills/drawio-design'))
sys.path.insert(0, str(SKILL / 'scripts'))
from ddio import Diagram
OUT = Path(__file__).resolve().parents[1]

# 1. Architecture
d = Diagram('architecture', 560, 348, skin='light', profile='default', page_name='Parts of an Open WebUI deployment')
people = d.node('people', 20, 72, 120, 56, 'People', sub='web browser', kind='external')
code = d.node('code', 20, 228, 120, 56, 'Your code', sub='API key', kind='external')
owui = d.node('owui', 184, 136, 192, 80, 'Open WebUI', sub='web app and API', kind='focal')
ollama = d.node('ollama', 420, 72, 120, 56, 'Ollama', sub='local models', kind='backend')
openai = d.node('openai', 420, 228, 120, 56, 'OpenAI API', sub='or compatible', kind='backend')
db = d.node('db', 152, 276, 120, 56, 'Database', sub='users, chats', kind='store')
vdb = d.node('vdb', 288, 276, 120, 56, 'Vector DB', sub='document chunks', kind='store')
d.edge(people, owui, points=[(160, 100), (160, 164)], exit=(1, 0.5), entry=(0, 0.35))
d.edge(code, owui, points=[(160, 256), (160, 188)], exit=(1, 0.5), entry=(0, 0.65), kind='link')
d.edge(owui, ollama, points=[(398, 164), (398, 100)], exit=(1, 0.35), entry=(0, 0.5))
d.edge(owui, openai, points=[(398, 188), (398, 256)], exit=(1, 0.65), entry=(0, 0.5))
d.edge(owui, db, exit=(28/192, 1), entry=(0.5, 0), hop=False)
d.edge(owui, vdb, exit=(164/192, 1), entry=(0.5, 0), hop=False)
d.save(f'{OUT}/architecture.drawio')

# 2. RAG flow
d = Diagram('rag-flow', 560, 252, skin='light', profile='default', page_name='Knowledge and retrieval in Open WebUI')
d.text(20, 20, 200, 16, 'ADD A FILE', role='eyebrow', color='soft')
d.text(20, 144, 200, 16, 'ASK A QUESTION', role='eyebrow', color='soft')
f = d.node('file', 20, 44, 88, 56, 'File', sub='PDF or text', kind='input')
sp = d.node('split', 128, 44, 88, 56, 'Split', sub='into chunks', kind='backend')
em1 = d.node('embed1', 236, 44, 88, 56, 'Embed', sub='each chunk', kind='backend')
vdb = d.node('vdb', 344, 44, 196, 56, 'Vector database', sub='chunks + vectors', kind='store')
q = d.node('q', 20, 168, 88, 56, 'Question', sub='in chat', kind='input')
em2 = d.node('embed2', 128, 168, 88, 56, 'Embed', sub='the question', kind='backend')
se = d.node('search', 236, 168, 88, 56, 'Search', sub='top 10', kind='backend')
mo = d.node('model', 344, 168, 88, 56, 'Model', sub=['question', '+ chunks'], kind='focal')
an = d.node('answer', 452, 168, 88, 56, 'Answer', sub='cites chunks', kind='backend')
for a, b in [(f, sp), (sp, em1), (em1, vdb), (q, em2), (em2, se), (se, mo), (mo, an)]:
    d.edge(a, b, exit=(1, 0.5), entry=(0, 0.5), hop=False)
d.edge(vdb, se, 'nearest chunks', points=[(376, 132), (280, 132)], exit=(32/196, 1), entry=(0.5, 0), label_pos=0.15, label_offset=(0, -12))
d.save(f'{OUT}/rag-flow.drawio')

# 3. Extension points
d = Diagram('extension-points', 560, 268, skin='light', profile='default', page_name='Where extensions run in a chat')
m = d.node('msg', 20, 40, 88, 72, 'Message', sub='from chat', kind='input')
i = d.node('inlet', 128, 40, 88, 72, 'Inlet', sub='filter', kind='backend')
mo = d.node('model', 236, 40, 88, 72, 'Model', sub=['base, pipe', 'or pipeline'], kind='focal')
o = d.node('outlet', 344, 40, 88, 72, 'Outlet', sub='filter', kind='backend')
r = d.node('reply', 452, 40, 88, 72, 'Reply', sub='to chat', kind='backend')
t = d.node('tools', 216, 168, 128, 72, 'Tools', sub=['tools, OpenAPI', 'and MCP servers'], kind='backend')
a = d.node('actions', 452, 168, 88, 72, 'Actions', sub='buttons', kind='backend')
for x, y in [(m, i), (i, mo), (mo, o), (o, r)]:
    d.edge(x, y, exit=(1, 0.5), entry=(0, 0.5), hop=False)
d.edge(mo, t, 'calls', exit=(0.5, 1), entry=(0.5, 0), both=True, label_offset=(26, 0), hop=False)
d.edge(r, a, 'adds', exit=(0.5, 1), entry=(0.5, 0), dashed=True, label_offset=(24, 0), hop=False)
d.save(f'{OUT}/extension-points.drawio')
