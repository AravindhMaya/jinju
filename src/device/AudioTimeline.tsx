/**
 * What the device just said.
 *
 * The component the reference tool has no equivalent of, and the one an audio-only
 * product most needs: a display-first simulator can show you the screen, but there
 * is nothing to look at here. Every earcon, voice alert and ducking event lands in
 * this log with its audio-focus type, so the focus model becomes visible as well
 * as audible.
 */

import { useEffect, useRef } from 'react'
import { audioEngine } from '../sim/audioEngine'
import { fmtClock } from '../sim/clock'
import { useSim } from '../sim/store'
import type { TimelineEvent } from '../sim/types'

const KIND_COLOR: Record<TimelineEvent['kind'], string> = {
  EARCON: 'var(--led-blue)',
  VOICE: 'var(--led-green)',
  DUCK: 'var(--led-yellow)',
  STATE: 'var(--led-none)',
}

export function AudioTimeline() {
  const timeline = useSim((s) => s.world.timeline)
  const mediaPlaying = useSim((s) => s.world.mediaPlaying)
  const dispatch = useSim((s) => s.dispatch)
  const bodyRef = useRef<HTMLDivElement>(null)
  const soundOn = audioEngine.ready

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight })
  }, [timeline.length])

  const enableSound = async () => {
    if (audioEngine.enabled) {
      audioEngine.disable()
      dispatch({ type: 'SET_MEDIA_BED', on: false })
    } else {
      await audioEngine.enable()
    }
    // Nudge a render; the engine's readiness is not part of the world.
    dispatch({ type: 'SET_RUNNING', on: useSim.getState().world.running })
  }

  return (
    <div className="timeline">
      <div className="timeline-hd">
        <span className="eyebrow">Audio timeline</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className="btn"
            onClick={() => dispatch({ type: 'SET_MEDIA_BED', on: !mediaPlaying })}
            title="A stand-in for an app playing audio, so ducking has something to duck"
          >
            {mediaPlaying ? 'Bed on' : 'Bed off'}
          </button>
          <button className="btn" onClick={enableSound}>
            {soundOn ? 'Sound on' : 'Enable sound'}
          </button>
        </div>
      </div>

      <div className="timeline-body" ref={bodyRef}>
        {timeline.length === 0 && (
          <div className="tl-row" style={{ gridTemplateColumns: '1fr', color: 'var(--fg-dim)' }}>
            Nothing has happened yet. Slide the power switch.
          </div>
        )}
        {timeline.map((e) => (
          <div className="tl-row" key={e.id}>
            <span className="tl-t">{fmtClock(e.atMs)}</span>
            <span className={`tl-kind tl-${e.kind}`}>{e.kind}</span>
            <span className="tl-label">
              {e.label}
              {(e.detail || e.focus) && (
                <span className="tl-detail">
                  {' '}
                  {e.focus ? `— ${e.focus.toLowerCase().replace(/_/g, ' ')}` : ''}
                  {e.detail ? ` · ${e.detail}` : ''}
                </span>
              )}
              {e.durationMs > 0 && (
                <span
                  className="tl-bar"
                  style={{
                    ['--c' as string]: KIND_COLOR[e.kind],
                    width: `${Math.min(100, (e.durationMs / 2000) * 100)}%`,
                    display: 'block',
                  }}
                />
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
