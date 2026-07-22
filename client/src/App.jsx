import React, { useMemo, useState } from 'react';
import { generateRoadmap, sendCareerMessage } from './api';

const defaultProfile = {
  name: 'Aarav',
  targetRole: 'Product Analyst',
  experience: '3 years in operations and analytics',
  strengths: ['SQL', 'Dashboards', 'Stakeholder communication'],
  goal: 'Move into a higher-impact analytics role in the next 90 days'
};

const starterPrompt =
  'Review my profile, tell me the strongest path forward, and give me a concrete next-week plan.';

const roadmapSeed = [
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
];

export default function App() {
  const [profile] = useState(defaultProfile);
  const [message, setMessage] = useState(starterPrompt);
  const [chat, setChat] = useState([
    {
      role: 'assistant',
      text: 'Tell me your target role, current experience, and where you feel stuck. I will turn that into a plan.'
    }
  ]);
  const [roadmap, setRoadmap] = useState(roadmapSeed);
  const [loadingChat, setLoadingChat] = useState(false);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [error, setError] = useState('');

  const stats = useMemo(
    () => [
      { label: 'Career signal', value: 'Focused' },
      { label: 'Momentum', value: 'Building' },
      { label: 'Next action', value: 'Weekly plan' }
    ],
    []
  );

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || loadingChat) {
      return;
    }

    setError('');
    setChat((current) => [...current, { role: 'user', text: trimmed }]);
    setLoadingChat(true);

    try {
      const result = await sendCareerMessage(trimmed, profile);
      setChat((current) => [
        ...current,
        { role: 'assistant', text: result.answer || 'I could not generate a response yet.' }
      ]);
      setMessage('');
    } catch (err) {
      setError(err.message);
      setChat((current) => [
        ...current,
        {
          role: 'assistant',
          text: 'I hit an API error. Check the server logs and environment variables, then try again.'
        }
      ]);
    } finally {
      setLoadingChat(false);
    }
  }

  async function handleRoadmap() {
    if (loadingRoadmap) {
      return;
    }

    setError('');
    setLoadingRoadmap(true);

    try {
      const result = await generateRoadmap(profile);
      if (Array.isArray(result.items) && result.items.length > 0) {
        setRoadmap(result.items);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingRoadmap(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <main className="layout">
        <section className="hero card">
          <div className="hero-copy">
            <span className="eyebrow">CareerPilot AI</span>
            <h1>Design your next move with a calm, focused career copilot.</h1>
            <p>
              CareerPilot turns a rough career direction into a practical plan, then keeps the
              conversation moving with Gemini-backed guidance and Supabase-ready persistence.
            </p>

            <div className="hero-actions">
              <button type="button" className="primary" onClick={handleRoadmap} disabled={loadingRoadmap}>
                {loadingRoadmap ? 'Building roadmap...' : 'Generate roadmap'}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setMessage('Can you help me tailor my resume for product analytics roles?')}
              >
                Shape my prompt
              </button>
            </div>

            <div className="stats">
              {stats.map((stat) => (
                <div key={stat.label} className="stat">
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <aside className="profile-panel">
            <div className="profile-card">
              <div className="profile-badge">Profile</div>
              <h2>{profile.name}</h2>
              <p>{profile.targetRole}</p>
              <dl>
                <div>
                  <dt>Experience</dt>
                  <dd>{profile.experience}</dd>
                </div>
                <div>
                  <dt>Goal</dt>
                  <dd>{profile.goal}</dd>
                </div>
              </dl>
              <div className="tags">
                {profile.strengths.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            </div>
          </aside>
        </section>

        <section className="workspace">
          <div className="card chat-card">
            <div className="section-heading">
              <div>
                <span className="eyebrow">AI coach</span>
                <h2>Ask for feedback, plans, interview prep, or resume rewrites.</h2>
              </div>
              <p>Each response is generated server-side so the Gemini key stays private.</p>
            </div>

            <div className="chat-log" aria-live="polite">
              {chat.map((item, index) => (
                <article key={`${item.role}-${index}`} className={`chat-bubble ${item.role}`}>
                  <span>{item.role === 'user' ? 'You' : 'CareerPilot'}</span>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>

            <form className="composer" onSubmit={handleSubmit}>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                placeholder="Ask CareerPilot something specific..."
              />
              <div className="composer-footer">
                <span>{loadingChat ? 'Thinking...' : 'Ready for the next question'}</span>
                <button type="submit" className="primary" disabled={loadingChat}>
                  {loadingChat ? 'Sending...' : 'Send'}
                </button>
              </div>
            </form>
          </div>

          <div className="card roadmap-card">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Roadmap</span>
                <h2>Translate strategy into a sequence you can actually follow.</h2>
              </div>
            </div>

            <div className="roadmap-list">
              {roadmap.map((item) => (
                <article key={item.title} className={`roadmap-item ${item.accent || ''}`}>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </article>
              ))}
            </div>

            <div className="footnote">
              {error ? <span className="error">{error}</span> : <span>Connected to the local API through VITE_API_BASE_URL.</span>}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
