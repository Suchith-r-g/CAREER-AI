import { GoogleGenerativeAI } from '@google/generative-ai';

const defaultModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

function buildProfileSummary(profile) {
  const strengths = Array.isArray(profile.strengths) && profile.strengths.length > 0
    ? profile.strengths.join(', ')
    : 'Not provided';

  return [
    `Name: ${profile.name || 'Anonymous'}`,
    `Target role: ${profile.targetRole || 'Not provided'}`,
    `Experience: ${profile.experience || 'Not provided'}`,
    `Strengths: ${strengths}`,
    `Goal: ${profile.goal || 'Not provided'}`
  ].join('\n');
}

function createModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const client = new GoogleGenerativeAI(apiKey);
  return client.getGenerativeModel({ model: defaultModel });
}

export async function askGemini({ message, profile }) {
  const model = createModel();
  const profileSummary = buildProfileSummary(profile);
  const prompt = `
You are CareerPilot, a calm and practical career coach.
Your job is to give concrete, specific, supportive guidance.
Be direct, avoid fluff, and keep the answer usable in one sitting.

User profile:
${profileSummary}

User request:
${message}

Respond with:
1. A concise answer
2. A concrete next step
3. One risk or blind spot to watch
`;

  if (!model) {
    return [
      'Gemini is not configured yet, so this is the fallback career guidance.',
      'Next step: pick one target role, one proof point, and one skill gap to close this week.',
      'Watch out for trying to improve everything at once.'
    ].join(' ');
  }

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

export async function buildRoadmap(profile) {
  const model = createModel();
  const profileSummary = buildProfileSummary(profile);
  const prompt = `
You are CareerPilot and you create practical 3-step career roadmaps.
Return a JSON array with exactly three items.
Each item must have:
- title
- detail
- accent (one of: signal, amber, mint)

Profile:
${profileSummary}

Goal:
Create a 6-week roadmap for the user.
`;

  if (!model) {
    return [
      {
        title: 'Week 1',
        detail: 'Clarify the target role, gather proof points, and identify the biggest gap.',
        accent: 'signal'
      },
      {
        title: 'Weeks 2-3',
        detail: 'Refine the resume and LinkedIn narrative around measurable impact.',
        accent: 'amber'
      },
      {
        title: 'Weeks 4-6',
        detail: 'Apply, interview, and iterate from feedback.',
        accent: 'mint'
      }
    ];
  }

  const result = await model.generateContent(prompt);
  const raw = result.response.text().trim();

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, 3);
    }
  } catch (_error) {
    // fall through to a safe fallback below
  }

  return [
    {
      title: 'Week 1',
      detail: raw.slice(0, 160) || 'Create a clear target and gather evidence for your story.',
      accent: 'signal'
    },
    {
      title: 'Weeks 2-3',
      detail: 'Turn that guidance into a resume, portfolio, or interview prep plan.',
      accent: 'amber'
    },
    {
      title: 'Weeks 4-6',
      detail: 'Run the plan in the market and adjust based on real responses.',
      accent: 'mint'
    }
  ];
}
