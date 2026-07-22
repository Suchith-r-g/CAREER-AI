const state = {
  profile: {
    name: 'Aarav',
    targetRole: 'Product Analyst',
    experience: '3 years in operations and analytics',
    strengths: ['SQL', 'Dashboards', 'Stakeholder communication'],
    goal: 'Move into a higher-impact analytics role in the next 90 days'
  },
  message:
    'Review my profile, tell me the strongest path forward, and give me a concrete next-week plan.',
  chat: [
    {
      role: 'assistant',
      text: 'Tell me your target role, current experience, and where you feel stuck. I will turn that into a plan.'
    }
  ],
  roadmap: [
    {
      title: 'Week 1',
      detail: 'Clarify target roles, gather proof points, and identify skill gaps.',
      accent: 'signal'
    },
    {
      title: 'Weeks 2-3',
      detail: 'Upgrade the resume, build a project story, and rehearse interviews.',
      accent: 'amber'
    },
    {
      title: 'Weeks 4-6',
      detail: 'Apply with a focused pipeline and iterate based on recruiter feedback.',
      accent: 'mint'
    }
  ],
  loadingChat: false,
  loadingRoadmap: false,
  error: '',
  backendStatus: 'Checking backend...',
  backendDetails: 'Waiting for /health'
};

const stats = [
  { label: 'Career signal', value: 'Focused' },
  { label: 'Momentum', value: 'Building' },
  { label: 'Next action', value: 'Weekly plan' }
];

const apiBaseUrl = 'http://localhost:4000';
const root = document.getElementById('root');
const healthEndpoint = `${apiBaseUrl}/health`;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function request(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.error || 'Request failed');
  }

  return payload;
}

async function loadBackendStatus() {
  try {
    const response = await fetch(healthEndpoint);
    const payload = await response.json();
    state.backendStatus = payload.ok ? 'Backend connected' : 'Backend unavailable';
    const flags = [];
    flags.push(payload.geminiConfigured ? 'Gemini ready' : 'Gemini fallback active');
    flags.push(payload.supabaseConfigured ? 'Supabase ready' : 'Supabase disabled');
    state.backendDetails = flags.join(' • ');
  } catch (error) {
    state.backendStatus = 'Backend unreachable';
    state.backendDetails = error.message;
  } finally {
    render();
  }
}

function sendCareerMessage(message, profile) {
  return request('/api/career/chat', {
    method: 'POST',
    body: JSON.stringify({ message, profile })
  });
}

function generateRoadmap(profile) {
  return request('/api/career/roadmap', {
    method: 'POST',
    body: JSON.stringify({ profile })
  });
}

function render() {
  const chatMarkup = state.chat
    .map(
      (item, index) => `
        <article class="chat-bubble ${item.role}" data-index="${index}">
          <span>${item.role === 'user' ? 'You' : 'CareerPilot'}</span>
          <p>${escapeHtml(item.text)}</p>
        </article>
      `
    )
    .join('');

  const roadmapMarkup = state.roadmap
    .map(
      (item) => `
        <article class="roadmap-item ${escapeHtml(item.accent || '')}">
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.detail)}</p>
        </article>
      `
    )
    .join('');

  root.innerHTML = `
    <div class="app-shell">
      <div class="ambient ambient-one"></div>
      <div class="ambient ambient-two"></div>

      <main class="layout">
        <section class="hero card">
          <div class="hero-copy">
            <span class="eyebrow">CareerPilot AI</span>
            <h1>Design your next move with a calm, focused career copilot.</h1>
            <p>
              CareerPilot turns a rough career direction into a practical plan, then keeps the
              conversation moving with Gemini-backed guidance and Supabase-ready persistence.
            </p>

            <div class="hero-actions">
              <button id="roadmap-button" type="button" class="primary" ${state.loadingRoadmap ? 'disabled' : ''}>
                ${state.loadingRoadmap ? 'Building roadmap...' : 'Generate roadmap'}
              </button>
              <button id="shape-button" type="button" class="secondary">
                Shape my prompt
              </button>
            </div>

            <div class="stats">
              ${stats
                .map(
                  (stat) => `
                    <div class="stat">
                      <span>${escapeHtml(stat.label)}</span>
                      <strong>${escapeHtml(stat.value)}</strong>
                    </div>
                  `
                )
                .join('')}
            </div>

            <div class="connection-pill ${state.backendStatus === 'Backend connected' ? 'online' : 'offline'}">
              <strong>${escapeHtml(state.backendStatus)}</strong>
              <span>${escapeHtml(state.backendDetails)}</span>
            </div>
          </div>

          <aside class="profile-panel">
            <div class="profile-card">
              <div class="profile-badge">Profile</div>
              <h2>${escapeHtml(state.profile.name)}</h2>
              <p>${escapeHtml(state.profile.targetRole)}</p>
              <dl>
                <div>
                  <dt>Experience</dt>
                  <dd>${escapeHtml(state.profile.experience)}</dd>
                </div>
                <div>
                  <dt>Goal</dt>
                  <dd>${escapeHtml(state.profile.goal)}</dd>
                </div>
              </dl>
              <div class="tags">
                ${state.profile.strengths
                  .map((skill) => `<span>${escapeHtml(skill)}</span>`)
                  .join('')}
              </div>
            </div>
          </aside>
        </section>

        <section class="workspace">
          <div class="card chat-card">
            <div class="section-heading">
              <div>
                <span class="eyebrow">AI coach</span>
                <h2>Ask for feedback, plans, interview prep, or resume rewrites.</h2>
              </div>
              <p>Each response is generated server-side so the Gemini key stays private.</p>
            </div>

            <div class="chat-log" aria-live="polite">
              ${chatMarkup}
            </div>

            <form id="career-form" class="composer">
              <textarea
                id="career-message"
                rows="4"
                placeholder="Ask CareerPilot something specific..."
              >${escapeHtml(state.message)}</textarea>
              <div class="composer-footer">
                <span>${state.loadingChat ? 'Thinking...' : 'Ready for the next question'}</span>
                <button type="submit" class="primary" ${state.loadingChat ? 'disabled' : ''}>
                  ${state.loadingChat ? 'Sending...' : 'Send'}
                </button>
              </div>
            </form>
          </div>

          <div class="card roadmap-card">
            <div class="section-heading">
              <div>
                <span class="eyebrow">Roadmap</span>
                <h2>Translate strategy into a sequence you can actually follow.</h2>
              </div>
            </div>

            <div class="roadmap-list">
              ${roadmapMarkup}
            </div>

            <div class="footnote">
              ${state.error ? `<span class="error">${escapeHtml(state.error)}</span>` : '<span>Connected to the local API on the same origin.</span>'}
            </div>
          </div>
        </section>
      </main>
    </div>
  `;

  bindEvents();
}

function bindEvents() {
  const form = document.getElementById('career-form');
  const textarea = document.getElementById('career-message');
  const roadmapButton = document.getElementById('roadmap-button');
  const shapeButton = document.getElementById('shape-button');

  textarea.addEventListener('input', (event) => {
    state.message = event.target.value;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const trimmed = state.message.trim();
    if (!trimmed || state.loadingChat) {
      return;
    }

    state.error = '';
    state.chat = [...state.chat, { role: 'user', text: trimmed }];
    state.loadingChat = true;
    render();

    try {
      const result = await sendCareerMessage(trimmed, state.profile);
      state.chat = [
        ...state.chat,
        { role: 'assistant', text: result.answer || 'I could not generate a response yet.' }
      ];
      state.message = '';
    } catch (error) {
      state.error = error.message;
      state.chat = [
        ...state.chat,
        {
          role: 'assistant',
          text: 'I hit an API error. Check the server logs and environment variables, then try again.'
        }
      ];
    } finally {
      state.loadingChat = false;
      render();
    }
  });

  shapeButton.addEventListener('click', () => {
    state.message = 'Can you help me tailor my resume for product analytics roles?';
    render();
  });

  roadmapButton.addEventListener('click', async () => {
    if (state.loadingRoadmap) {
      return;
    }

    state.error = '';
    state.loadingRoadmap = true;
    render();

    try {
      const result = await generateRoadmap(state.profile);
      if (Array.isArray(result.items) && result.items.length > 0) {
        state.roadmap = result.items;
      }
    } catch (error) {
      state.error = error.message;
    } finally {
      state.loadingRoadmap = false;
      render();
    }
  });
}

render();
loadBackendStatus();
