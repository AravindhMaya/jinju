/**
 * The workbench.
 *
 * Three columns and one world. The control rail dispatches events, the reducer
 * applies the spec's rules, and the companion app and the glasses are both just
 * subscribers -- which is the whole architectural bet: a single SENSOR_DOFF has to
 * change the LED, change what is audible, and change what the phone shows, without
 * any of those three knowing about the others.
 */

import { ControlRail } from './device/ControlRail'
import { DevicePane } from './device/DevicePane'
import { GroupPanel } from './device/GroupPanel'
import { useGroupPanel } from './device/groupSelection'
import { PhoneFrame } from './phone/PhoneFrame'
import { useClock } from './sim/clock'
import { useSim } from './sim/store'

export default function App() {
  useClock()
  const power = useSim((s) => s.world.power)
  const worn = useSim((s) => s.world.worn)
  const groupSelected = useGroupPanel((s) => s.selected)

  return (
    <div className="workbench">
      <ControlRail />

      <main className="stage">
        <header className="stage-head">
          <div>
            <h1>Jinju workbench</h1>
            <span className="sub">
              Audio-first AI glasses &middot; companion app + device simulator
            </span>
          </div>
          <span className="sub">
            {power} &middot; {worn ? 'DON' : 'DOFF'} &middot; milestone 1
          </span>
        </header>

        {/* Phone and glasses split the row 50/50 by default (.col--phone
            and .col--device both flex:1 in workbench.css) -- a selected
            group adds its panel as a third, fixed-width column ahead of
            them, same left-to-right order as the reference tool. */}
        <div className="stage-cols">
          {groupSelected && <GroupPanel />}

          <section className="col col--phone">
            <span className="eyebrow">Companion app</span>
            <PhoneFrame />
          </section>

          <DevicePane />
        </div>
      </main>
    </div>
  )
}
