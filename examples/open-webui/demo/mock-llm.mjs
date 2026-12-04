// A tiny OpenAI-compatible server for screenshots. It needs no keys and no network.
// It lists one chat model and one embedding model, answers chat with canned text, and returns
// deterministic embeddings so that Knowledge uploads work. It is not a real model.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';

const PORT = Number(process.env.PORT ?? 4555);
const MODELS = [
  { id: 'demo-assistant', object: 'model', created: 1764547200, owned_by: 'driftless-demo' },
  { id: 'demo-embed', object: 'model', created: 1764547200, owned_by: 'driftless-demo' },
];

const NOTE = '\n\n_Demo reply from a mock model._';
const replyFor = (messages = []) => {
  const last = [...messages].reverse().find((m) => m.role === 'user');
  const text = typeof last?.content === 'string' ? last.content : last?.content?.find?.((c) => c.type === 'text')?.text ?? '';
  // Open WebUI also asks the model for chat titles and tags. Answer those in the JSON it expects.
  if (/json/i.test(text) && /title/i.test(text)) return '{"title": "Team handbook question"}';
  if (/json/i.test(text) && /tags/i.test(text)) return '{"tags": ["Work"]}';
  if (/onboard/i.test(text)) return 'Onboarding takes one week and has three steps:\n\n1. On day one, IT gives you a laptop and your accounts.\n2. In the first three days, you shadow a support shift with your buddy.\n3. At the end of the week, you answer your first tickets, and your buddy reviews them.' + NOTE;
  if (/support|open|hours/i.test(text)) return 'Support is open Monday to Friday, 08:00 to 18:00 in the customer\'s time zone. Priority 1 tickets get a reply within 30 minutes, at any time.' + NOTE;
  if (/summar/i.test(text)) return '- The onboarding guide has three steps.\n- New team members get access on day one.\n- Questions go to the #help channel.' + NOTE;
  return 'This answer comes from a mock model. In a real setup, it comes from the model provider that you connect in **Connections**.' + NOTE;
};

const embed = (input) => {
  const vector = [];
  let seed = createHash('sha256').update(String(input)).digest();
  while (vector.length < 384) {
    for (const byte of seed) vector.push(byte / 127.5 - 1);
    seed = createHash('sha256').update(seed).digest();
  }
  const v = vector.slice(0, 384);
  const norm = Math.hypot(...v);
  return v.map((x) => x / norm);
};

const send = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
};

createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString() || '{}') : {};
  const path = req.url.split('?')[0].replace(/^\/v1/, '');

  if (req.method === 'GET' && path === '/models') return send(res, 200, { object: 'list', data: MODELS });

  if (req.method === 'POST' && path === '/embeddings') {
    const inputs = Array.isArray(body.input) ? body.input : [body.input];
    return send(res, 200, { object: 'list', model: body.model, data: inputs.map((t, i) => ({ object: 'embedding', index: i, embedding: embed(t) })), usage: { prompt_tokens: 0, total_tokens: 0 } });
  }

  if (req.method === 'POST' && path === '/chat/completions') {
    const text = replyFor(body.messages);
    const base = { id: 'chatcmpl-demo', created: Math.floor(Date.now() / 1000), model: body.model };
    if (!body.stream) {
      return send(res, 200, { ...base, object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }], usage: { prompt_tokens: 12, completion_tokens: 48, total_tokens: 60 } });
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    for (const word of text.split(/(?<=\s)/)) {
      res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta: { content: word }, finish_reason: null }] })}\n\n`);
      await new Promise((r) => setTimeout(r, 25));
    }
    res.write(`data: ${JSON.stringify({ ...base, object: 'chat.completion.chunk', choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}\n\n`);
    return res.end('data: [DONE]\n\n');
  }

  send(res, 404, { error: { message: `No route for ${req.method} ${req.url}` } });
}).listen(PORT, () => console.log(`Mock model server on :${PORT}`));
