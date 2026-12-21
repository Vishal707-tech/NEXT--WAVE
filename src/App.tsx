import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import AuthPanel from './AuthPanel'
import PortfolioBuilder from './PortfolioBuilder'
import PortfolioSearch from './PortfolioSearch'
import ProgressDashboard from './ProgressDashboard'
import { supabase } from './lib/supabase'

type BuilderSection = 'about' | 'projects' | 'achievements'
const highlights: { number: string; id: string; title: string; text: string; section: BuilderSection }[] = [
  { number: '01', id: 'your-portfolio', title: 'Your portfolio', text: 'Your introduction and skills in one place.', section: 'about' },
  { number: '02', id: 'projects', title: 'Projects & teams', text: 'The project and each teammate’s contribution.', section: 'projects' },
  { number: '03', id: 'achievements', title: 'Achievements', text: 'Awards, milestones, and certificates.', section: 'achievements' },
]

function App() {
  const [isBuilding, setIsBuilding] = useState(false)
  const [builderSection, setBuilderSection] = useState<BuilderSection>('about')
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [hackathonInterest, setHackathonInterest] = useState('AI, web development, and beginner-friendly challenges')
  const [hackathonFormat, setHackathonFormat] = useState('Online or in person')

  const hackathonPrompt = [
    'Find upcoming hackathons I can still register for. Use live web search and today’s date.',
    `My interests: ${hackathonInterest.trim() || 'AI and software development'}.`,
    `Preferred format: ${hackathonFormat}.`,
    'Show the event name, registration deadline with timezone, format, eligibility, and a direct official registration link. Include only events with future deadlines and cite the event sources.',
  ].join(' ')
  const hackathonAiUrl = `https://chatgpt.com/?q=${encodeURIComponent(hackathonPrompt)}`

  useEffect(() => {
    if (!supabase) return

    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setUser(data.session?.user ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  function openBuilder(section: BuilderSection = 'about') {
    setBuilderSection(section)
    setIsBuilding(true)
  }

  if (isAuthOpen) return <AuthPanel onClose={() => setIsAuthOpen(false)} onSignedIn={() => setIsAuthOpen(false)} />
  if (isBuilding) return <PortfolioBuilder onClose={() => setIsBuilding(false)} onSignIn={() => { setIsBuilding(false); setIsAuthOpen(true) }} user={user} initialSection={builderSection} />

  return (
    <main>
      <header className="topbar wrap">
        <a className="brand" href="#home" aria-label="Next Wave home">
          <span className="brand-mark">nw</span>
          <span>nextwave<small>A COMMUNITY PORTFOLIO</small></span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#discover">Search</a>
          <a href={user ? '#builder-projects' : '#projects'} onClick={(event) => { if (user) { event.preventDefault(); openBuilder('projects') } }}>Projects</a>
          <a href={user ? '#builder-achievements' : '#achievements'} onClick={(event) => { if (user) { event.preventDefault(); openBuilder('achievements') } }}>Achievements</a>
          <a href="#hackathons">Hackathons</a>
          <a href="#dsa">DSA sheet</a>
          <a href="#dashboard">Dashboard</a>
        </nav>
        {user ? (
          <button className="login-link login-button" type="button" onClick={() => { void supabase?.auth.signOut() }}>Sign out</button>
        ) : (
          <button className="login-link login-button" type="button" onClick={() => setIsAuthOpen(true)}>Sign in <span aria-hidden="true">-&gt;</span></button>
        )}
      </header>

      <section className="hero wrap" id="home">
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" /> A portfolio for the work you do</p>
          <h1>Good work deserves<br />a place to <em>live.</em></h1>
          <p className="hero-text">Bring your projects, achievements, and story together in a portfolio you can share with the world.</p>
          <div className="hero-actions">
            <button className="button button-primary" type="button" onClick={() => openBuilder()}>Make your portfolio <span aria-hidden="true">-&gt;</span></button>
          </div>
        </div>
        <div className="preview-wrap" aria-label="Preview of a personal portfolio page" role="img">
          <div className="hero-visual-stage">
            <div className="preview-window">
              <div className="preview-bar"><span className="preview-dots"><i /><i /><i /></span><span>nextwave.site / your-name</span><span className="preview-menu">...</span></div>
              <div className="preview-body">
                <div className="preview-profile"><div className="avatar-placeholder">YN</div><span>YOUR PORTFOLIO</span></div>
                <p className="preview-greeting">Hi, I am <b>Your Name.</b></p>
                <p className="preview-role">Designer, developer, and curious person.</p>
                <div className="preview-divider" />
                <div className="preview-section-head"><b>Selected work</b></div>
                <div className="preview-project"><div className="project-thumb"><span>PROJECT<br />01</span></div><div><b>A project you are proud of</b><small>What you made / Your role</small></div><span className="project-arrow">-&gt;</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {user ? <ProgressDashboard user={user} /> : (
        <section className="progress-dashboard wrap" id="dashboard">
          <div className="progress-heading">
            <div><p className="eyebrow">YOUR DASHBOARD</p><h2>Your progress.</h2></div>
          </div>
          <div className="progress-locked">
            <div>
              <h3>Track projects and achievements over time.</h3>
              <p>Sign in to start. Your first summary appears after one month.</p>
              <button className="button button-primary progress-signin" type="button" onClick={() => setIsAuthOpen(true)}>Sign in to start <span aria-hidden="true">-&gt;</span></button>
            </div>
          </div>
        </section>
      )}

      <PortfolioSearch />

      <section className="feature-grid wrap" aria-label="What you can share">
        {highlights.map((item) => (
          <article className="feature-card" key={item.number} id={item.id}>
            <div className="feature-top"><span>{item.number} / 03</span><span className="feature-icon" aria-hidden="true">-&gt;</span></div>
            <h3>{item.title}</h3><p>{item.text}</p><button className="feature-link" type="button" onClick={() => openBuilder(item.section)}>{user ? 'Edit' : 'Start'} <span aria-hidden="true">-&gt;</span></button>
          </article>
        ))}
      </section>

      <section className="hackathon-section wrap" id="hackathons">
        <div className="resource-heading">
          <div>
            <p className="eyebrow">HACKATHONS</p>
            <h2>Find an open<br /><em>event.</em></h2>
          </div>
          <p>Choose your interests and format. AI search looks for events with open registration.</p>
        </div>
        <div className="hackathon-panel">
          <div className="hackathon-form" aria-label="Hackathon search preferences">
            <label className="field-label">Topics you want to build around
              <input value={hackathonInterest} onChange={(event) => setHackathonInterest(event.target.value)} placeholder="AI, climate, games..." />
            </label>
            <label className="field-label">Event format
              <select value={hackathonFormat} onChange={(event) => setHackathonFormat(event.target.value)}>
                <option>Online or in person</option>
                <option>Online only</option>
                <option>In person</option>
              </select>
            </label>
            <a className="button button-primary ai-search-button" href={hackathonAiUrl} target="_blank" rel="noreferrer">Search with AI <span aria-hidden="true">-&gt;</span></a>
            <p className="ai-note">Opens ChatGPT with a prompt you can review.</p>
            <a className="text-link" href="https://devpost.com/hackathons" target="_blank" rel="noreferrer">Browse Devpost listings <span aria-hidden="true">-&gt;</span></a>
          </div>
        </div>
      </section>

      <section className="dsa-section wrap" id="dsa">
        <div className="resource-heading dsa-heading">
          <div>
            <p className="eyebrow">DSA SHEET</p>
            <h2>Striver's A2Z DSA sheet.</h2>
          </div>
          <p>Follow a topic-by-topic roadmap and track the problems you solve.</p>
        </div>
        <a className="button button-primary dsa-open-button" href="https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet" target="_blank" rel="noreferrer">Open the DSA sheet <span aria-hidden="true">-&gt;</span></a>
      </section>


      <footer className="footer wrap"><a className="footer-brand" href="#home">nextwave</a><a href="#home">Back to top</a></footer>
    </main>
  )
}

export default App
