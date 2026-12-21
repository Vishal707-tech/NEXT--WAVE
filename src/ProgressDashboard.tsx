import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { getBackendErrorMessage } from './lib/errorMessage'

type ActivityItem = { created_at: string }
type ActivityCounts = {
  totalProjects: number
  totalAchievements: number
  recentProjects: number
  recentAchievements: number
  previousProjects: number
  previousAchievements: number
}

const emptyCounts: ActivityCounts = {
  totalProjects: 0,
  totalAchievements: 0,
  recentProjects: 0,
  recentAchievements: 0,
  previousProjects: 0,
  previousAchievements: 0,
}

function addMonths(date: Date, months: number) {
  const result = new Date(date)
  const day = result.getUTCDate()
  result.setUTCDate(1)
  result.setUTCMonth(result.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate()
  result.setUTCDate(Math.min(day, lastDay))
  return result
}

function countSince(items: ActivityItem[], start: number, end: number) {
  return items.filter((item) => {
    const time = new Date(item.created_at).getTime()
    return time >= start && time < end
  }).length
}

function changeLabel(current: number, previous: number) {
  const difference = current - previous
  if (difference > 0) return `+${difference} from the previous 30 days`
  if (difference < 0) return `${Math.abs(difference)} fewer than the previous 30 days`
  return 'Same as the previous 30 days'
}

type ProgressDashboardProps = { user: User }

function ProgressDashboard({ user }: ProgressDashboardProps) {
  const createdAt = new Date(user.created_at)
  const firstReviewAt = addMonths(createdAt, 1)
  const comparisonAvailableAt = addMonths(createdAt, 2)
  const firstReviewTime = firstReviewAt.getTime()
  const comparisonAvailableTime = comparisonAvailableAt.getTime()
  const [clock, setClock] = useState(Date.now())
  const isUnlocked = clock >= firstReviewTime
  const hasComparison = clock >= comparisonAvailableTime
  const [counts, setCounts] = useState<ActivityCounts>(emptyCounts)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (hasComparison) return
    const nextMilestone = isUnlocked ? comparisonAvailableTime : firstReviewTime
    const delay = Math.max(0, nextMilestone - Date.now() + 250)
    const timer = window.setTimeout(() => setClock(Date.now()), delay)
    return () => window.clearTimeout(timer)
  }, [comparisonAvailableTime, firstReviewTime, hasComparison, isUnlocked])

  useEffect(() => {
    if (!isUnlocked) return
    if (!supabase) {
      setError('Progress tracking is not connected yet.')
      setIsLoading(false)
      return
    }
    let active = true
    setIsLoading(true)
    setError('')

    async function loadProgress() {
      const client = supabase
      if (!client) return

      try {
        const [projectResult, achievementResult] = await Promise.all([
          client.from('projects').select('created_at').eq('user_id', user.id),
          client.from('achievements').select('created_at').eq('user_id', user.id),
        ])
        if (projectResult.error) throw projectResult.error
        if (achievementResult.error) throw achievementResult.error

        const projects = projectResult.data ?? []
        const achievements = achievementResult.data ?? []
        const now = Date.now()
        const recentStart = now - 30 * 24 * 60 * 60 * 1000
        const previousStart = now - 60 * 24 * 60 * 60 * 1000

        if (active) {
          setCounts({
            totalProjects: projects.length,
            totalAchievements: achievements.length,
            recentProjects: countSince(projects, recentStart, now),
            recentAchievements: countSince(achievements, recentStart, now),
            previousProjects: hasComparison ? countSince(projects, previousStart, recentStart) : 0,
            previousAchievements: hasComparison ? countSince(achievements, previousStart, recentStart) : 0,
          })
        }
      } catch (caught) {
        if (active) setError(getBackendErrorMessage(caught, 'Your progress could not load right now.'))
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadProgress()
    return () => { active = false }
  }, [hasComparison, isUnlocked, user.id])

  return (
    <section className="progress-dashboard wrap" id="dashboard">
      <div className="progress-heading">
        <div>
          <p className="eyebrow">YOUR DASHBOARD</p>
          <h2>Your progress.</h2>
        </div>
        <p>Projects and achievements added over time.</p>
      </div>

      {!isUnlocked ? (
        <div className="progress-locked" role="status">
          <div>
            <h3>Available {firstReviewAt.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}.</h3>
            <p>Your first activity summary appears after one month.</p>
          </div>
        </div>
      ) : (
        <div className="progress-board">
          <div className="progress-board-top">
            <div><span className="progress-label">{hasComparison ? 'MONTHLY COMPARISON' : 'YOUR FIRST-MONTH SNAPSHOT'}</span><h3>{hasComparison ? 'A new month of progress.' : 'Your first month, in work.'}</h3></div>
            <span className="progress-live"><i /> PRIVATE TO YOU</span>
          </div>
          {error && <p className="progress-error" role="alert">{error}</p>}
          {isLoading ? <p className="progress-loading" role="status">Loading your progress...</p> : (
            <>
              <div className="progress-metrics">
                <article><span>PROJECTS</span><strong>{counts.totalProjects}</strong><p>{counts.recentProjects} added in the past 30 days</p></article>
                <article><span>ACHIEVEMENTS</span><strong>{counts.totalAchievements}</strong><p>{counts.recentAchievements} added in the past 30 days</p></article>
              </div>
              <div className="progress-comparison">
                <div className="progress-comparison-heading"><div><span className="progress-label">RECENT ACTIVITY</span><h4>New work added</h4></div><span>LAST 30 DAYS</span></div>
                <div className="progress-row">
                  <div><span>Projects</span><b>{counts.recentProjects}</b></div>
                  <div className="progress-track"><i style={{ width: `${Math.min(100, counts.recentProjects * 18)}%` }} /></div>
                  {hasComparison && <small>{changeLabel(counts.recentProjects, counts.previousProjects)}</small>}
                </div>
                <div className="progress-row">
                  <div><span>Achievements</span><b>{counts.recentAchievements}</b></div>
                  <div className="progress-track"><i style={{ width: `${Math.min(100, counts.recentAchievements * 18)}%` }} /></div>
                  {hasComparison && <small>{changeLabel(counts.recentAchievements, counts.previousAchievements)}</small>}
                </div>
                {!hasComparison && <p className="progress-baseline">This is your first snapshot. After your second month, these counts will compare with the previous 30 days.</p>}
              </div>
              <p className="progress-footnote">Progress is based on new project and achievement entries saved to your portfolio.</p>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default ProgressDashboard
