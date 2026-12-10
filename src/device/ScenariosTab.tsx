/**
 * The rail's Scenarios tab -- scenarios.ts, made clickable.
 *
 * A story runs its first step on "Run", then offers the next step as a button
 * with what to watch for spelled out, so a case can be demoed without
 * remembering it. The alert catalog is one click per alert. Either way the
 * world is left as the scenario set it, so the Controls tab can take over.
 */

import { useState } from 'react'
import { audioEngine } from '../sim/audioEngine'
import { useSim } from '../sim/store'
import { ALERTS, STORIES } from './scenarios'
import type { AlertCase, Story } from './scenarios'

function SoundHint() {
  const d = useSim((s) => s.dispatch)
  // Re-render after enabling -- the engine's state isn't part of the world.
  const [, bump] = useState(0)
  if (audioEngine.ready) return null
  return (
    <div className="scn-hint">
      <span>Most cases are heard, not seen.</span>
      <button
        className="btn"
        onClick={async () => {
          await audioEngine.enable()
          bump((n) => n + 1)
          d({ type: 'SET_RUNNING', on: useSim.getState().world.running })
        }}
      >
        Turn on sound
      </button>
    </div>
  )
}

function StoryCard({
  story,
  active,
  step,
  onRun,
  onNext,
}: {
  story: Story
  active: boolean
  step: number
  onRun: () => void
  onNext: () => void
}) {
  const current = story.steps[step]
  const next = story.steps[step + 1]
  return (
    <div className={active ? 'scn-card active' : 'scn-card'}>
      <div className="scn-head">
        <div className="scn-title">{story.title}</div>
        <button className="btn scn-run" onClick={onRun} aria-label={`Run: ${story.title}`}>
          {active ? 'Restart' : 'Run'}
        </button>
      </div>
      {active ? (
        <>
          {story.steps.length > 1 && (
            <div className="scn-step">
              Step {step + 1} of {story.steps.length}: {current.do}
            </div>
          )}
          <div className="scn-watch">
            <span className="scn-watch-k">Watch</span> {current.watch}
          </div>
          {next && (
            <button className="btn btn--wide scn-next" onClick={onNext}>
              Next: {next.do}
            </button>
          )}
        </>
      ) : (
        <div className="scn-sub">{story.steps[0].watch}</div>
      )}
      <div className="scn-source">{story.source}</div>
    </div>
  )
}

function AlertRow({ a, active, onShow }: { a: AlertCase; active: boolean; onShow: () => void }) {
  return (
    <button className={active ? 'scn-alert active' : 'scn-alert'} onClick={onShow}>
      <span className="scn-alert-label">{a.label}</span>
      <span className="scn-alert-expect">{a.expect}</span>
    </button>
  )
}

export function ScenariosTab() {
  const d = useSim((s) => s.dispatch)
  const get = () => useSim.getState().world
  const [active, setActive] = useState<{ id: string; step: number } | null>(null)
  const [view, setView] = useState<'stories' | 'alerts'>('stories')

  const run = (story: Story) => {
    story.steps[0].run(d, get)
    setActive({ id: story.id, step: 0 })
  }
  const next = (story: Story) => {
    if (!active) return
    const i = active.step + 1
    story.steps[i]?.run(d, get)
    setActive({ id: story.id, step: i })
  }

  return (
    <div className="scn">
      <SoundHint />
      <div className="seg scn-view">
        <button aria-pressed={view === 'stories'} onClick={() => setView('stories')}>
          Stories
        </button>
        <button aria-pressed={view === 'alerts'} onClick={() => setView('alerts')}>
          Every alert
        </button>
      </div>

      {view === 'stories'
        ? STORIES.map((g) => (
            <div className="rail-group" key={g.title}>
              <span className="eyebrow">{g.title}</span>
              {g.items.map((s) => (
                <StoryCard
                  key={s.id}
                  story={s}
                  active={active?.id === s.id}
                  step={active?.id === s.id ? active.step : 0}
                  onRun={() => run(s)}
                  onNext={() => next(s)}
                />
              ))}
            </div>
          ))
        : ALERTS.map((g) => (
            <div className="rail-group" key={g.title}>
              <span className="eyebrow">{g.title}</span>
              <div className="scn-sub scn-group-hint">{g.hint}</div>
              {g.items.map((a) => (
                <AlertRow
                  key={a.id}
                  a={a}
                  active={active?.id === a.id}
                  onShow={() => {
                    a.run(d, get)
                    setActive({ id: a.id, step: 0 })
                  }}
                />
              ))}
            </div>
          ))}
    </div>
  )
}
