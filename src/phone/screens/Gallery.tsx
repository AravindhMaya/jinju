/**
 * Gallery.
 *
 * The one rule this screen exists to enforce: an item on the glasses is not an
 * item you have. Transfer runs over the Wi-Fi Direct link, and when that link is
 * missing the spec's own words are "slow download speeds over BT or failure"
 * (pp. 85-89). So the grid separates the two states, and a blocked transfer
 * names its cause instead of running a progress bar that means nothing.
 *
 * Tiles carry a synthesised thumbnail keyed off the item id. Not decoration:
 * a grid of identical grey squares labelled 18% / 19% / 21% forces the user to
 * remember which capture is which, and a photo library whose items are
 * indistinguishable is not a library.
 */

import { useState } from 'react'
import { useSim } from '../../sim/store'
import { IconPhotos, IconVideo, SeverityBadge } from '../ui/icons'
import { thumbStyle } from '../ui/thumb'
import type { MediaItem } from '../../sim/types'

type Filter = 'ALL' | 'GLASSES' | 'PHONE'

function Tile({ m, onImport }: { m: MediaItem; onImport: () => void }) {
  const onPhone = m.location === 'PHONE'
  const Kind = m.kind === 'VIDEO' ? IconVideo : IconPhotos

  return (
    <button
      className="tile"
      onClick={onImport}
      aria-label={`${m.kind === 'VIDEO' ? 'Video' : 'Photo'}, ${
        onPhone ? 'on your phone' : `on your glasses, ${Math.round(m.transferPct)} percent transferred`
      }`}
    >
      <span className="thumb" style={thumbStyle(m.id)} />
      <span className="kind">
        <Kind size={15} />
      </span>
      <span className="pill">{onPhone ? 'On phone' : `${Math.round(m.transferPct)}%`}</span>
      {!onPhone && (
        <span className="prog">
          <i style={{ width: `${m.transferPct}%` }} />
        </span>
      )}
    </button>
  )
}

export function Gallery() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const [filter, setFilter] = useState<Filter>('ALL')

  const items = w.media.filter((m) =>
    filter === 'ALL' ? true : filter === 'GLASSES' ? m.location === 'GLASSES' : m.location === 'PHONE',
  )
  const blocked = w.media.find((m) => m.location === 'GLASSES' && m.blockedBy)

  return (
    <>
      <div className="appbar">
        <h1 style={{ paddingLeft: 12 }}>Gallery</h1>
      </div>

      <div className="screen">
        <div className="seg-tabs">
          {(
            [
              ['ALL', 'All'],
              ['GLASSES', 'On glasses'],
              ['PHONE', 'On phone'],
            ] as const
          ).map(([v, l]) => (
            <button key={v} aria-pressed={filter === v} onClick={() => setFilter(v)}>
              {l}
            </button>
          ))}
        </div>

        {blocked?.blockedBy && (
          <div className="alerts" style={{ marginBottom: 14 }}>
            <div className="alert" data-sev="WARNING" role="status">
              <div className="main">
                <span className="lead">
                  <SeverityBadge severity="WARNING" size={40} />
                </span>
                <span className="txt">
                  {/* A dead battery or no link isn't "slow" -- it's stopped.
                      Only the Wi-Fi-degraded reasons are genuinely a pace
                      problem; matches Home's "Import paused" copy for the
                      same conditions (node 3:70046). */}
                  <span className="t">
                    {blocked.blockedBy === 'Battery critically low' ||
                    blocked.blockedBy === 'Glasses are not paired' ||
                    blocked.blockedBy === 'Glasses disconnected'
                      ? 'Import paused'
                      : 'Transferring slowly'}
                  </span>
                  <span className="b">{blocked.blockedBy}.</span>
                  {!w.phone.wifi && (
                    <span className="acts">
                      <button
                        className="btn-text"
                        onClick={() => dispatch({ type: 'PHONE_WIFI', on: true })}
                      >
                        Turn on Wi-Fi
                      </button>
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="empty">
            {w.media.length === 0
              ? 'Nothing captured yet. Double-press the camera button on your glasses.'
              : 'Nothing here with that filter.'}
          </div>
        ) : (
          <>
            {/* Placed above the grid, not below it: an instruction that unlocks the
                screen's only interaction cannot live where you find it last. */}
            <p className="grid-hint">
              Tap anything still on your glasses to import it now. Otherwise it moves
              by itself once the link allows.
            </p>
            <div className="grid">
              {items.map((m) => (
                <Tile
                  key={m.id}
                  m={m}
                  onImport={() =>
                    m.location === 'GLASSES' && dispatch({ type: 'IMPORT_MEDIA', id: m.id })
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}
