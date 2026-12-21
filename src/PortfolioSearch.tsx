import { useState, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { getBackendErrorMessage } from './lib/errorMessage'

type ProfileRow = {
  id: string
  slug: string
  display_name: string
  headline: string
  bio: string
  skills: string[]
}

type TeamMemberRow = { name: string; contribution: string }

type ProjectRow = {
  id: string
  user_id: string
  title: string
  description: string
  team_members: TeamMemberRow[]
}

type SearchResult = ProfileRow & { projects: ProjectRow[] }

function PortfolioSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState('')

  async function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSearching(true)
    setError('')
    setHasSearched(true)

    if (!supabase) {
      setError('Portfolio search is not connected yet.')
      setResults([])
      setIsSearching(false)
      return
    }

    try {
      const [profileResult, projectResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, slug, display_name, headline, bio, skills')
          .eq('status', 'approved')
          .order('display_name')
          .limit(500),
        supabase
          .from('projects')
          .select('id, user_id, title, description, team_members')
          .eq('status', 'approved')
          .order('sort_order')
          .limit(2000),
      ])

      if (profileResult.error) throw profileResult.error
      if (projectResult.error) throw projectResult.error

      const term = query.trim().toLocaleLowerCase()
      const projects = (projectResult.data ?? []) as ProjectRow[]
      const matchedProfiles = (profileResult.data ?? [])
        .map((profile) => ({
          ...profile,
          projects: projects.filter((project) => project.user_id === profile.id),
        }))
        .filter((profile) => {
          if (!term) return true
          const searchableText = [
            profile.display_name,
            profile.headline,
            profile.bio,
            ...(profile.skills ?? []),
            ...profile.projects.flatMap((project) => [
              project.title,
              project.description,
              ...(project.team_members ?? []).flatMap((member) => [member.name, member.contribution]),
            ]),
          ].join(' ').toLocaleLowerCase()
          return searchableText.includes(term)
        })

      setResults(matchedProfiles)
    } catch (caught) {
      setResults([])
      setError(getBackendErrorMessage(caught, 'Search could not load right now. Please try again.'))
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <section className="discover-section wrap" id="discover">
      <div className="discover-heading">
        <div>
          <p className="eyebrow">COMMUNITY</p>
          <h2>Search portfolios.</h2>
        </div>
        <p>Find people by name, skill, project, or contribution.</p>
      </div>

      <div className="discover-search-stage">
        <form className="discover-search" onSubmit={submitSearch}>
          <label className="sr-only" htmlFor="portfolio-search">Search people, skills, projects, or team contributions</label>
          <input
            id="portfolio-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people, skills, projects, or contributions..."
          />
          <button className="button button-primary" type="submit" disabled={isSearching}>
            {isSearching ? 'Searching...' : 'Search'} <span aria-hidden="true">-&gt;</span>
          </button>
        </form>

      </div>

      {error && <p className="discover-message discover-error" role="alert">{error}</p>}
      {hasSearched && !isSearching && !error && results.length === 0 && (
        <p className="discover-message" role="status">No portfolios match that search yet. Try another name, skill, or project.</p>
      )}
      {results.length > 0 && (
        <div className="discover-results" aria-live="polite">
          {results.map((profile) => (
            <article className="discover-card" key={profile.id}>
              <div className="discover-card-top">
                <span className="discover-avatar" aria-hidden="true">{profile.display_name.trim().charAt(0).toUpperCase()}</span>
                <span>PORTFOLIO / {profile.slug}</span>
              </div>
              <h3>{profile.display_name}</h3>
              {profile.headline && <p className="discover-headline">{profile.headline}</p>}
              {profile.bio && <p className="discover-bio">{profile.bio}</p>}
              {profile.skills.length > 0 && (
                <div className="discover-skills" aria-label="Skills">
                  {profile.skills.slice(0, 6).map((skill) => <span key={skill}>{skill}</span>)}
                </div>
              )}
              {profile.projects.length > 0 && (
                <div className="discover-projects">
                  <p>SELECTED PROJECTS</p>
                  {profile.projects.slice(0, 3).map((project) => (
                    <div className="discover-project" key={project.id}>
                      <b>{project.title}</b>
                      {project.description && <span>{project.description}</span>}
                      {(project.team_members ?? []).some((member) => member.name || member.contribution) && (
                        <div className="discover-team">
                          <b className="discover-team-label">TEAM CONTRIBUTIONS</b>
                          {(project.team_members ?? []).filter((member) => member.name || member.contribution).map((member, index) => (
                            <p key={`${project.id}-member-${index}`}><strong>{member.name || 'Team member'}</strong>{member.contribution && ` — ${member.contribution}`}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default PortfolioSearch
