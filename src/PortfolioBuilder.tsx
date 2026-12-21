import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { getBackendErrorMessage } from './lib/errorMessage'

type TeamMemberDraft = { name: string; contribution: string }
type ProjectDraft = { id?: string; title: string; description: string; teamMembers: TeamMemberDraft[] }
type AchievementDraft = { id?: string; title: string; description: string }

type PortfolioDraft = {
  name: string
  headline: string
  bio: string
  skills: string
  projects: ProjectDraft[]
  achievements: AchievementDraft[]
}

const emptyDraft: PortfolioDraft = {
  name: '',
  headline: '',
  bio: '',
  skills: '',
  projects: [{ title: '', description: '', teamMembers: [] }],
  achievements: [{ title: '', description: '' }],
}

const storageKey = 'nextwave_portfolio_draft_v1'

function readSavedDraft(): PortfolioDraft {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return emptyDraft
    const parsed = JSON.parse(stored) as Partial<PortfolioDraft> & {
      projectTitle?: string
      projectDescription?: string
      achievementTitle?: string
    }
    return {
      ...emptyDraft,
      ...parsed,
      projects: (Array.isArray(parsed.projects)
        ? parsed.projects
        : [{ title: parsed.projectTitle ?? '', description: parsed.projectDescription ?? '', teamMembers: [] }]
      ).map((project) => ({ ...project, teamMembers: Array.isArray(project.teamMembers) ? project.teamMembers : [] })),
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements
        : [{ title: parsed.achievementTitle ?? '', description: '' }],
    }
  } catch {
    return emptyDraft
  }
}

function PortfolioBuilder({ onClose, onSignIn, user, initialSection }: { onClose: () => void; onSignIn: () => void; user: User | null; initialSection: 'about' | 'projects' | 'achievements' }) {
  const [draft, setDraft] = useState<PortfolioDraft>(readSavedDraft)
  const [saved, setSaved] = useState(false)
  const [onlineStatus, setOnlineStatus] = useState('')
  const [onlineError, setOnlineError] = useState('')
  const [isLoadingOnline, setIsLoadingOnline] = useState(false)
  const [isSavingOnline, setIsSavingOnline] = useState(false)

  useEffect(() => {
    if (initialSection === 'about') return
    document.getElementById(`builder-${initialSection}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [initialSection])

  useEffect(() => {
    if (!user || !supabase) return
    const client = supabase
    const userId = user.id
    let active = true
    setIsLoadingOnline(true)
    setOnlineError('')
    setOnlineStatus('Checking for a portfolio saved to your account...')

    async function loadPortfolio() {
      try {
        const { data: profile, error: profileError } = await client
          .from('profiles')
          .select('display_name, headline, bio, skills, status')
          .eq('id', userId)
          .maybeSingle()

        if (!active) return
        if (profileError) {
          setOnlineError(getBackendErrorMessage(profileError, 'Could not load your account portfolio.'))
          setOnlineStatus('Could not load your account portfolio.')
          return
        }
        if (!profile) {
          setOnlineStatus('No online portfolio yet. Your saved device draft is ready to publish.')
          return
        }

        const [projectResult, achievementResult] = await Promise.all([
          client.from('projects').select('id, title, description, team_members, sort_order').eq('user_id', userId).order('sort_order'),
          client.from('achievements').select('id, title, details, sort_order').eq('user_id', userId).order('sort_order'),
        ])
        if (!active) return
        if (projectResult.error || achievementResult.error) {
          const itemError = projectResult.error ?? achievementResult.error
          setOnlineError(getBackendErrorMessage(itemError, 'Could not load portfolio items.'))
          setOnlineStatus('Could not load your account portfolio.')
          return
        }

        const projects: ProjectDraft[] = projectResult.data.map((project) => ({
          id: project.id,
          title: project.title,
          description: project.description,
          teamMembers: Array.isArray(project.team_members) ? project.team_members : [],
        }))
        const achievements: AchievementDraft[] = achievementResult.data.map((achievement) => ({
          id: achievement.id,
          title: achievement.title,
          description: achievement.details,
        }))
        setDraft({
          name: profile.display_name,
          headline: profile.headline,
          bio: profile.bio,
          skills: profile.skills.join(', '),
          projects: projects.length ? projects : [{ title: '', description: '', teamMembers: [] }],
          achievements: achievements.length ? achievements : [{ title: '', description: '' }],
        })
        setSaved(false)
        setOnlineStatus(profile.status === 'approved'
          ? 'Your portfolio is public. Publish again after you make changes.'
          : profile.status === 'pending'
            ? 'Your earlier draft is not public yet. Click Publish portfolio to make it visible.'
            : 'Your account portfolio is loaded.')
      } catch (caught) {
        if (!active) return
        setOnlineError(getBackendErrorMessage(caught, 'Could not load your account portfolio.'))
        setOnlineStatus('Could not load your account portfolio.')
      } finally {
        if (active) setIsLoadingOnline(false)
      }
    }

    void loadPortfolio()
    return () => { active = false }
  }, [user?.id])

  function update(field: keyof PortfolioDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
    setSaved(false)
  }

  function updateProject(index: number, field: 'title' | 'description', value: string) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((project, itemIndex) => itemIndex === index ? { ...project, [field]: value } : project),
    }))
    setSaved(false)
  }

  function updateTeamMember(projectIndex: number, memberIndex: number, field: keyof TeamMemberDraft, value: string) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((project, itemIndex) => itemIndex === projectIndex
        ? { ...project, teamMembers: project.teamMembers.map((member, index) => index === memberIndex ? { ...member, [field]: value } : member) }
        : project),
    }))
    setSaved(false)
  }

  function addTeamMember(projectIndex: number) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((project, index) => index === projectIndex
        ? { ...project, teamMembers: [...project.teamMembers, { name: '', contribution: '' }] }
        : project),
    }))
    setSaved(false)
  }

  function removeTeamMember(projectIndex: number, memberIndex: number) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((project, index) => index === projectIndex
        ? { ...project, teamMembers: project.teamMembers.filter((_, itemIndex) => itemIndex !== memberIndex) }
        : project),
    }))
    setSaved(false)
  }

  function updateAchievement(index: number, field: 'title' | 'description', value: string) {
    setDraft((current) => ({
      ...current,
      achievements: current.achievements.map((achievement, itemIndex) => itemIndex === index ? { ...achievement, [field]: value } : achievement),
    }))
    setSaved(false)
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveDraftOnDevice()
  }

  function saveDraftOnDevice() {
    localStorage.setItem(storageKey, JSON.stringify(draft))
    setSaved(true)
  }

  function openSignIn() {
    saveDraftOnDevice()
    onSignIn()
  }

  async function submitOnline() {
    if (!supabase || !user) return
    if (!draft.name.trim()) {
      setOnlineError('Add your name before publishing your portfolio.')
      return
    }
    const teamProjects = draft.projects.filter((project) => project.title.trim())
    if (teamProjects.some((project) => project.teamMembers.filter((member) => member.name.trim() || member.contribution.trim()).length > 20)) {
      setOnlineError('Each project can have up to 20 team members.')
      return
    }
    if (teamProjects.some((project) => project.teamMembers.some((member) => member.contribution.trim() && !member.name.trim()))) {
      setOnlineError('Add a name for each team member with a contribution.')
      return
    }

    setIsSavingOnline(true)
    setOnlineError('')
      setOnlineStatus('Publishing your portfolio...')

    try {
      const { data: oldProjects, error: oldProjectsError } = await supabase.from('projects').select('id').eq('user_id', user.id)
      if (oldProjectsError) throw oldProjectsError
      const { data: oldAchievements, error: oldAchievementsError } = await supabase.from('achievements').select('id').eq('user_id', user.id)
      if (oldAchievementsError) throw oldAchievementsError

      const slugBase = draft.name.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'member'
      const profileResult = await supabase.from('profiles').upsert({
        id: user.id,
        slug: `${slugBase}-${user.id.slice(0, 8)}`,
        display_name: draft.name.trim(),
        headline: draft.headline.trim(),
        bio: draft.bio.trim(),
        skills: draft.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        status: 'approved',
      })
      if (profileResult.error) throw profileResult.error

      const projectIndexById = new Map<string, number>()
      const projectRows = draft.projects
        .map((project, index) => ({ project, index }))
        .filter(({ project }) => project.title.trim())
        .map(({ project, index }) => {
          const id = project.id ?? crypto.randomUUID()
          projectIndexById.set(id, index)
          return {
            id,
            user_id: user.id,
            title: project.title.trim(),
            description: project.description.trim(),
            team_members: project.teamMembers
              .map((member) => ({ name: member.name.trim(), contribution: member.contribution.trim() }))
              .filter((member) => member.name),
            sort_order: index,
            status: 'approved' as const,
          }
        })
      if (projectRows.length) {
        const { error } = await supabase.from('projects').upsert(projectRows)
        if (error) throw error
      }

      const achievementIndexById = new Map<string, number>()
      const achievementRows = draft.achievements
        .map((achievement, index) => ({ achievement, index }))
        .filter(({ achievement }) => achievement.title.trim())
        .map(({ achievement, index }) => {
          const id = achievement.id ?? crypto.randomUUID()
          achievementIndexById.set(id, index)
          return { id, user_id: user.id, title: achievement.title.trim(), details: achievement.description.trim(), sort_order: index, status: 'approved' as const }
        })
      if (achievementRows.length) {
        const { error } = await supabase.from('achievements').upsert(achievementRows)
        if (error) throw error
      }

      const keptProjectIds = projectRows.map((project) => project.id)
      const removedProjectIds = (oldProjects ?? []).map((project) => project.id).filter((id) => !keptProjectIds.includes(id))
      if (removedProjectIds.length) {
        const { error } = await supabase.from('projects').delete().eq('user_id', user.id).in('id', removedProjectIds)
        if (error) throw error
      }

      const keptAchievementIds = achievementRows.map((achievement) => achievement.id)
      const removedAchievementIds = (oldAchievements ?? []).map((achievement) => achievement.id).filter((id) => !keptAchievementIds.includes(id))
      if (removedAchievementIds.length) {
        const { error } = await supabase.from('achievements').delete().eq('user_id', user.id).in('id', removedAchievementIds)
        if (error) throw error
      }

      setDraft((current) => ({
        ...current,
        projects: current.projects.map((project, index) => {
          const id = [...projectIndexById].find(([, rowIndex]) => rowIndex === index)?.[0]
          return id ? { ...project, id } : project
        }),
        achievements: current.achievements.map((achievement, index) => {
          const id = [...achievementIndexById].find(([, rowIndex]) => rowIndex === index)?.[0]
          return id ? { ...achievement, id } : achievement
        }),
      }))
      setOnlineStatus('Published. Your profile, projects, and achievements are now public.')
      saveDraftOnDevice()
    } catch (caught) {
      setOnlineError(getBackendErrorMessage(caught, 'Could not submit your portfolio. Please try again.'))
      setOnlineStatus('Submission did not finish.')
    } finally {
      setIsSavingOnline(false)
    }
  }

  const skills = draft.skills.split(',').map((skill) => skill.trim()).filter(Boolean)

  return (
    <main className="builder-page">
      <header className="builder-header">
        <button className="builder-back" type="button" onClick={onClose}>&lt;- Back to Next Wave</button>
        <a className="builder-brand" href="#builder">nextwave <span>/ portfolio builder</span></a>
        <span className="draft-indicator"><i /> {user ? 'Signed in' : 'Draft'}</span>
      </header>

      <div className="builder-heading wrap">
        <p className="eyebrow">YOUR PORTFOLIO STARTS HERE</p>
        <h1>Tell your story<span>.</span></h1>
        <p>Add a few details. Your preview updates as you go, and you can come back to this draft on this device.</p>
      </div>

      <div className="builder-layout wrap" id="builder">
        <form className="builder-form" onSubmit={saveDraft}>
          <section className="form-section">
            <div className="form-section-title"><span>01</span><div><h2>About you</h2><p>Start with the basics. You can refine them later.</p></div></div>
            <label className="field-label">Your name <span>Required</span>
              <input required maxLength={70} value={draft.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Alex Morgan" />
            </label>
            <label className="field-label">What do you do?
              <input maxLength={100} value={draft.headline} onChange={(event) => update('headline', event.target.value)} placeholder="e.g. Product designer and front-end developer" />
            </label>
            <label className="field-label">A short introduction
              <textarea rows={4} maxLength={500} value={draft.bio} onChange={(event) => update('bio', event.target.value)} placeholder="What are you interested in? What kind of work do you enjoy?" />
              <small>{draft.bio.length}/500</small>
            </label>
            <label className="field-label">Skills <span>Separate with commas</span>
              <input maxLength={180} value={draft.skills} onChange={(event) => update('skills', event.target.value)} placeholder="e.g. Research, Figma, React" />
            </label>
          </section>

          <section className="form-section" id="builder-projects">
            <div className="form-section-title"><span>02</span><div><h2>Projects &amp; teams</h2><p>Add a project, its teammates, and each person's contribution.</p></div></div>
            {draft.projects.map((project, index) => (
              <div className="repeat-entry" key={`project-${index}`}>
                <div className="repeat-entry-heading"><span>PROJECT {String(index + 1).padStart(2, '0')}</span>{draft.projects.length > 1 && <button type="button" onClick={() => { setDraft((current) => ({ ...current, projects: current.projects.filter((_, itemIndex) => itemIndex !== index) })); setSaved(false) }}>- Remove</button>}</div>
                <label className="field-label">Project name
                  <input maxLength={100} value={project.title} onChange={(event) => updateProject(index, 'title', event.target.value)} placeholder="e.g. A community garden website" />
                </label>
                <label className="field-label">What did you make, and what was your part?
                  <textarea rows={3} maxLength={500} value={project.description} onChange={(event) => updateProject(index, 'description', event.target.value)} placeholder="Describe the goal, what you contributed, or what you learned." />
                </label>
                <div className="team-editor">
                  <div className="team-editor-heading"><h3>Team and contributions</h3><p>Add the people who worked on this project and what each person contributed.</p></div>
                  {project.teamMembers.map((member, memberIndex) => (
                    <div className="team-member-entry" key={`project-${index}-member-${memberIndex}`}>
                      <div className="repeat-entry-heading"><span>MEMBER {String(memberIndex + 1).padStart(2, '0')}</span><button type="button" onClick={() => removeTeamMember(index, memberIndex)}>- Remove</button></div>
                      <label className="field-label">Member name
                        <input maxLength={70} value={member.name} onChange={(event) => updateTeamMember(index, memberIndex, 'name', event.target.value)} placeholder="e.g. Sam Lee" />
                      </label>
                      <label className="field-label">Contribution
                        <textarea rows={2} maxLength={250} value={member.contribution} onChange={(event) => updateTeamMember(index, memberIndex, 'contribution', event.target.value)} placeholder="What did this member work on?" />
                      </label>
                    </div>
                  ))}
                  {project.teamMembers.length < 20 && <button className="add-entry" type="button" onClick={() => addTeamMember(index)}>+ Add team member (up to 20)</button>}
                </div>
              </div>
            ))}
            <button className="add-entry" type="button" onClick={() => { setDraft((current) => ({ ...current, projects: [...current.projects, { title: '', description: '', teamMembers: [] }] })); setSaved(false) }}>+ Add another project</button>
          </section>

          <section className="form-section" id="builder-achievements">
            <div className="form-section-title"><span>03</span><div><h2>Achievements</h2><p>Add milestones, awards, certificates, or work you are proud of.</p></div></div>
            {draft.achievements.map((achievement, index) => (
              <div className="repeat-entry" key={`achievement-${index}`}>
                <div className="repeat-entry-heading"><span>ACHIEVEMENT {String(index + 1).padStart(2, '0')}</span>{draft.achievements.length > 1 && <button type="button" onClick={() => { setDraft((current) => ({ ...current, achievements: current.achievements.filter((_, itemIndex) => itemIndex !== index) })); setSaved(false) }}>- Remove</button>}</div>
                <label className="field-label">Achievement
                  <input maxLength={120} value={achievement.title} onChange={(event) => updateAchievement(index, 'title', event.target.value)} placeholder="e.g. Completed the community design programme" />
                </label>
                <label className="field-label">Details <span>Optional</span>
                  <textarea rows={2} maxLength={350} value={achievement.description} onChange={(event) => updateAchievement(index, 'description', event.target.value)} placeholder="Add the date, event, result, or a little context." />
                </label>
              </div>
            ))}
            <button className="add-entry" type="button" onClick={() => { setDraft((current) => ({ ...current, achievements: [...current.achievements, { title: '', description: '' }] })); setSaved(false) }}>+ Add another achievement</button>
          </section>

          <div className="form-actions">
            <button className="button button-primary" type="submit">Save draft <span aria-hidden="true">-&gt;</span></button>
            <span className="save-message" role="status">{saved ? 'Draft saved on this device.' : 'Your draft stays in this browser.'}</span>
          </div>
          <div className="online-actions">
            {user ? (
              <button className="button button-online" type="button" disabled={isLoadingOnline || isSavingOnline} onClick={() => { void submitOnline() }}>
                {isLoadingOnline ? 'Loading account...' : isSavingOnline ? 'Publishing...' : 'Publish portfolio'}
                {!isLoadingOnline && !isSavingOnline && <span aria-hidden="true">-&gt;</span>}
              </button>
            ) : (
              <button className="online-auth-link" type="button" onClick={openSignIn}>Sign in or create an account to submit online -&gt;</button>
            )}
            {onlineStatus && <p className="online-message" role="status">{onlineStatus}</p>}
            {onlineError && <p className="online-message online-error" role="alert">{onlineError}</p>}
          </div>
        </form>

        <aside className="builder-preview" aria-label="Live portfolio preview">
          <div className="builder-preview-top"><span>LIVE PREVIEW</span><span>ONLY YOU CAN SEE THIS</span></div>
          <div className="portfolio-sheet">
            <div className="portfolio-sheet-nav"><span>PORTFOLIO</span><span>ABOUT&nbsp;&nbsp;&nbsp; WORK</span></div>
            <div className="portfolio-sheet-intro">
              <div className="portfolio-avatar">{draft.name.trim() ? draft.name.trim().slice(0, 1).toUpperCase() : 'Y'}</div>
              <p className="portfolio-kicker">HELLO, I'M</p>
              <h2>{draft.name || 'Your name'}<span>.</span></h2>
              <p className="portfolio-headline">{draft.headline || 'Your role or a few words about you'}</p>
              <p className="portfolio-bio">{draft.bio || 'A short introduction will show here. Tell people what you care about and what you like to make.'}</p>
              {skills.length > 0 && <div className="skill-list">{skills.map((skill, index) => <span key={`${skill}-${index}`}>{skill}</span>)}</div>}
            </div>
            <div className="portfolio-section">
              <div className="portfolio-section-heading"><h3>Selected work</h3><span>{String(draft.projects.length).padStart(2, '0')}</span></div>
              {draft.projects.map((project, index) => <article className="portfolio-work-card" key={`preview-project-${index}`}><div className="work-card-art"><span>PROJECT<br />{String(index + 1).padStart(2, '0')}</span></div><div className="work-card-copy"><h4>{project.title || `Your project ${index + 1}`}</h4><p>{project.description || 'Add a few lines about your work and your contribution.'}</p>{project.teamMembers.some((member) => member.name || member.contribution) && <div className="preview-team"><b>TEAM CONTRIBUTIONS</b>{project.teamMembers.filter((member) => member.name || member.contribution).map((member, memberIndex) => <p key={`preview-team-${index}-${memberIndex}`}><strong>{member.name || 'Team member'}</strong>{member.contribution && ` — ${member.contribution}`}</p>)}</div>}<span>PROJECT DETAILS -&gt;</span></div></article>)}
            </div>
            <div className="portfolio-section achievement-preview">
              <div className="portfolio-section-heading"><h3>Achievements</h3><span>{String(draft.achievements.length).padStart(2, '0')}</span></div>
              {draft.achievements.map((achievement, index) => <article className="achievement-item" key={`preview-achievement-${index}`}><b>{achievement.title || `Your achievement ${index + 1}`}</b><p>{achievement.description || 'Add context, event details, or a short note.'}</p></article>)}
            </div>
          </div>
          <p className="preview-note">This is a private preview. Saving here does not publish your portfolio.</p>
        </aside>
      </div>
    </main>
  )
}

export default PortfolioBuilder
