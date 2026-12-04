// The demo admin account. It exists only in the local demo stack and is not a real credential.
export const demoAdmin = {
  name: 'Alex Rivera',
  email: process.env.DEMO_EMAIL ?? 'admin@example.com',
  password: process.env.DEMO_PASSWORD ?? 'driftless-demo-only',
};
