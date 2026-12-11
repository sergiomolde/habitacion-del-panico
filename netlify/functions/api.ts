// Toda la API (/api/*) en una función de Netlify. El estado vive en Postgres (Supabase),
// así que da igual cuántas instancias haya o cuál responda.
import serverless from 'serverless-http';
import { createApp } from '../../server/src/app.js';

export const handler = serverless(createApp());
