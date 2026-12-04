// Structure of the Open WebUI example site.
import type { NavTab } from '../../../src/lib/types';

export const tabs: NavTab[] = [
  {
    id: 'documentation',
    title: 'Documentation',
    icon: 'book-open',
    groups: [
      {
        items: [
          { title: 'Introduction', slug: 'introduction', icon: 'info', description: 'What Open WebUI is, how it fits together, and where to start.' },
          { title: 'About this example', slug: 'about', icon: 'flag', description: 'Why these docs exist and how they were made.' },
        ],
      },
      {
        title: 'Get started',
        items: [
          { title: 'Install with Docker', slug: 'get-started/docker', icon: 'container', description: 'Run Open WebUI in one container.' },
          { title: 'Install with pip', slug: 'get-started/pip', icon: 'terminal', description: 'Run Open WebUI from the Python package.' },
          { title: 'First run', slug: 'get-started/first-run', icon: 'user-plus', description: 'Create the admin account and sign in.' },
          { title: 'Connect a model provider', slug: 'get-started/connect', icon: 'plug', description: 'Add Ollama or an OpenAI-compatible API, so that models appear.' },
        ],
      },
      {
        title: 'Use',
        items: [
          { title: 'Chat basics', slug: 'use/chat', icon: 'message-square', description: 'Choose a model, attach files and use the shortcut keys in chat.' },
          { title: 'Folders and sharing', slug: 'use/folders-sharing', icon: 'folder', description: 'Group chats in folders, and share a chat with a link.' },
          { title: 'Custom models', slug: 'use/custom-models', icon: 'bot', description: 'Build a model on top of a base model, with its own prompt and knowledge.' },
          { title: 'Knowledge and RAG', slug: 'use/knowledge', icon: 'library', description: 'Upload documents and let models answer from them.' },
          { title: 'Prompts and skills', slug: 'use/prompts-skills', icon: 'square-slash', description: 'Save prompts as slash commands and instructions as skills.' },
        ],
      },
      {
        title: 'Extend',
        items: [
          { title: 'Tools, functions and pipelines', slug: 'extend/overview', icon: 'puzzle', description: 'Which extension point to use, and how each one runs.' },
          { title: 'Web search and images', slug: 'extend/web-search-images', icon: 'globe', description: 'Turn on web search and image generation.' },
        ],
      },
      {
        title: 'Administer',
        items: [
          { title: 'Users, groups and permissions', slug: 'admin/users', icon: 'users', description: 'Approve users, make groups and set what each group can do.' },
          { title: 'Sign-in options', slug: 'admin/sign-in', icon: 'key-round', description: 'OAuth and OpenID Connect, LDAP, SCIM and trusted headers.' },
          { title: 'Configuration reference', slug: 'admin/configuration', icon: 'settings', description: 'Environment variables, defaults and where settings are stored.' },
        ],
      },
    ],
  },
  {
    id: 'api',
    title: 'API reference',
    icon: 'braces',
    groups: [
      {
        items: [
          { title: 'Overview and API keys', slug: 'api/overview', icon: 'info', description: 'Turn on API keys, create one and send it with each request.' },
        ],
      },
      {
        title: 'Chat',
        items: [
          { title: 'Chat completions', slug: 'api/chat-completions', method: 'POST', description: 'Send messages to a model and get a reply.' },
          { title: 'List models', slug: 'api/models', method: 'GET', description: 'List the models that the key can use.' },
        ],
      },
      {
        title: 'Files and knowledge',
        items: [
          { title: 'Upload a file', slug: 'api/upload-file', method: 'POST', description: 'Upload a file, and optionally process it for retrieval.' },
          { title: 'Add a file to knowledge', slug: 'api/knowledge-add-file', method: 'POST', description: 'Add an uploaded file to a knowledge base.' },
        ],
      },
    ],
  },
];
