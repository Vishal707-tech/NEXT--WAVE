import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import AuthPanel from './AuthPanel'
import PortfolioBuilder from './PortfolioBuilder'
import PortfolioSearch from './PortfolioSearch'
import ProgressDashboard from './ProgressDashboard'
import { supabase } from './lib/supabase'

type BuilderSection = 'about' | 'projects' | 'achievements'
type AppPage = 'home' | 'search' | 'projects' | 'achievements' | 'hackathons' | 'dsa' | 'dashboard'

const pages: AppPage[] = ['home', 'search', 'projects', 'achievements', 'hackathons', 'dsa', 'dashboard']
const navigation: { page: AppPage; label: string }[] = [
  { page: 'home', label: 'Home' },
  { page: 'search', label: 'Search' },
  { page: 'projects', label: 'Projects' },
  { page: 'achievements', label: 'Achievements' },
  { page: 'hackathons', label: 'Hackathons' },
  { page: 'dsa', label: 'DSA' },
  { page: 'dashboard', label: 'Dashboard' },
]
const highlights: { number: string; title: string; text: string; page?: AppPage; section?: BuilderSection }[] = [
  { number: '01', title: 'Your portfolio', text: 'Your introduction and skills in one place.', section: 'about' },
  { number: '02', title: 'Projects & teams', text: 'The project and each teammate’s contribution.', page: 'projects' },
  { number: '03', title: 'Achievements', text: 'Awards, milestones, and certificates.', page: 'achievements' },
]

function getPageFromHash(): AppPage {
  const slug = window.location.hash.replace(/^#\/?/, '').split('/')[0] as AppPage
  return pages.includes(slug) ? slug : 'home'
}

function PageIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="page-intro">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  )
}

function App() {
  const [page, setPage] = useState<AppPage>(getPageFromHash)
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
    function updatePage() {
      setPage(getPageFromHash())
    }
    window.addEventListener('hashchange', updatePage)
    return () => window.removeEventListener('hashchange', updatePage)
  }, [])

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
        <a className="brand" href="#/home" aria-label="Next Wave home">
          <span className="brand-mark">nw</span>
          <span>nextwave<small>A COMMUNITY PORTFOLIO</small></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => <a key={item.page} href={`#/${item.page}`} aria-current={page === item.page ? 'page' : undefined}>{item.label}</a>)}
        </nav>
        <details className="mobile-nav">
          <summary>Menu</summary>
          <div className="mobile-nav-panel">
            {navigation.map((item) => <a key={item.page} href={`#/${item.page}`} aria-current={page === item.page ? 'page' : undefined} onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}>{item.label}</a>)}
          </div>
        </details>
        {user ? (
          <button className="login-link login-button" type="button" onClick={() => { void supabase?.auth.signOut() }}>Sign out</button>
        ) : (
          <button className="login-link login-button" type="button" onClick={() => setIsAuthOpen(true)}>Sign in <span aria-hidden="true">-&gt;</span></button>
        )}
      </header>

      <div className="page-transition" key={page}>
        {page === 'home' && (
          <>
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

            <section className="home-pages wrap" aria-labelledby="home-pages-title">
              <div className="section-heading-row">
                <div><p className="eyebrow">EXPLORE NEXT WAVE</p><h2 id="home-pages-title">Choose a space.</h2></div>
                <p>Open a page to build, search, and keep track of your work.</p>
              </div>
              <div className="feature-grid">
                {highlights.map((item) => (
                  <article className="feature-card" key={item.number}>
                    <div className="feature-top"><span>{item.number} / 03</span><span className="feature-icon" aria-hidden="true">-&gt;</span></div>
                    <h3>{item.title}</h3><p>{item.text}</p>
                    {item.section ? (
                      <button className="feature-link" type="button" onClick={() => openBuilder(item.section)}>{user ? 'Edit' : 'Start'} <span aria-hidden="true">-&gt;</span></button>
                    ) : (
                      <a className="feature-link" href={`#/${item.page}`}>Explore <span aria-hidden="true">-&gt;</span></a>
                    )}
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {page === 'search' && <div className="page-view wrap"><PortfolioSearch /></div>}

        {page === 'projects' && (
          <section className="page-view wrap">
            <PageIntro eyebrow="PROJECTS & TEAMS" title="Show the work behind the work." text="Add projects, explain your role, and give each teammate credit for their contribution." />
            <div className="page-action-grid">
              <article className="page-action-card"><span>PROJECTS</span><h2>Make your work clear.</h2><p>Describe what you built, why it matters, and what you contributed.</p><button className="button button-primary" type="button" onClick={() => openBuilder('projects')}>{user ? 'Edit projects' : 'Add projects'} <span aria-hidden="true">-&gt;</span></button></article>
              <article className="page-action-card"><span>TEAM CONTRIBUTIONS</span><h2>Credit every teammate.</h2><p>List each member beside the project and describe what they worked on.</p><button className="button button-quiet" type="button" onClick={() => openBuilder('projects')}>Edit team details <span aria-hidden="true">-&gt;</span></button></article>
            </div>
          </section>
        )}

        {page === 'achievements' && (
          <section className="page-view wrap">
            <PageIntro eyebrow="ACHIEVEMENTS" title="Keep your milestones together." text="Record awards, certificates, events, and the progress you want people to see." />
            <div className="page-action-card page-action-wide"><span>YOUR RECORD</span><h2>Give every milestone context.</h2><p>Add the achievement, then write a short note about the event, result, or skills behind it.</p><button className="button button-primary" type="button" onClick={() => openBuilder('achievements')}>{user ? 'Edit achievements' : 'Add achievements'} <span aria-hidden="true">-&gt;</span></button></div>
          </section>
        )}

        {page === 'hackathons' && (
          <section className="page-view wrap">
            <PageIntro eyebrow="HACKATHONS" title="Find an open event." text="Choose your interests and format. AI search looks for events with open registration." />
            <div className="hackathon-panel page-panel">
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
        )}

        {page === 'dsa' && (
          <section className="page-view wrap">
            <PageIntro eyebrow="DSA SHEET" title="Striver’s A2Z DSA sheet." text="Follow a topic-by-topic roadmap and track the problems you solve." />
            <div className="page-action-card page-action-wide dsa-page-card"><span>LEARN STEP BY STEP</span><h2>Practice data structures and algorithms.</h2><p>Open the A2Z sheet to explore topics, problems, and explanations.</p><a className="button button-primary" href="https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet" target="_blank" rel="noreferrer">Open the DSA sheet <span aria-hidden="true">-&gt;</span></a></div>
          </section>
        )}

        {page === 'dashboard' && (
          user ? <div className="page-view"><ProgressDashboard user={user} /></div> : (
            <section className="page-view wrap dashboard-page">
              <PageIntro eyebrow="YOUR DASHBOARD" title="Your progress." text="See how your project and achievement activity changes over time." />
              <div className="page-action-card page-action-wide"><span>PERSONAL SUMMARY</span><h2>Track your work over time.</h2><p>Sign in to see your project and achievement activity. Your first summary appears after one month.</p><button className="button button-primary" type="button" onClick={() => setIsAuthOpen(true)}>Sign in to view dashboard <span aria-hidden="true">-&gt;</span></button></div>
            </section>
          )
        )}
      </div>

      <footer className="footer wrap"><a className="footer-brand" href="#/home">nextwave</a><a href="#/home">Back to home</a></footer>
    </main>
  )
}

export default App
