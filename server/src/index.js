import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { z } from 'zod';
import { askGemini, buildRoadmap } from './services/gemini.js';
import { recordCoachingSession } from './services/supabase.js';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
loadEnv({ path: resolve(repoRoot, '.env') });

const app = express();
const port = Number(process.env.PORT || 4000);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const publicDir = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
const clientSrcDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../client/src');

app.use(
  cors({
    origin: clientOrigin
  })
);
app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(publicDir));
app.use(express.static(clientSrcDir));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'careerpilot-ai-server',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
  });
});

const profileSchema = z.object({
  name: z.string().optional().default('Anonymous'),
  targetRole: z.string().optional().default('Career transition'),
  experience: z.string().optional().default('Not shared yet'),
  strengths: z.array(z.string()).optional().default([]),
  goal: z.string().optional().default('Clarify the next best career move')
});

app.post('/api/career/chat', async (req, res) => {
  const bodySchema = z.object({
    message: z.string().min(1),
    profile: profileSchema.optional()
  });

  try {
    const { message, profile } = bodySchema.parse(req.body);
    const answer = await askGemini({ message, profile: profile || profileSchema.parse({}) });
    await recordCoachingSession({
      kind: 'chat',
      prompt: message,
      response: answer,
      profile: profile || {}
    });
    res.json({ answer });
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to generate a coaching response'
    });
  }
});

app.post('/api/career/roadmap', async (req, res) => {
  try {
    const { profile } = z
      .object({
        profile: profileSchema.optional()
      })
      .parse(req.body);

    const items = await buildRoadmap(profile || profileSchema.parse({}));
    await recordCoachingSession({
      kind: 'roadmap',
      prompt: 'Generate a career roadmap',
      response: JSON.stringify(items),
      profile: profile || {}
    });
    res.json({ items });
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Unable to generate roadmap'
    });
  }
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(port, () => {
  console.log(`CareerPilot API listening on http://localhost:${port}`);
});
