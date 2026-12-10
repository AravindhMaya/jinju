import type { NotifAppKey } from '../sim/types'

export interface NotifPreset {
  sender: string
  message: string
}

/**
 * Canned sender/message pairs per app -- the composer picks from these
 * instead of free text now. Free text let you send a notification whose
 * app, sender and message didn't hang together (an "Instagram" message
 * reading like a calendar reminder); a preset is honest about what each
 * app's notifications actually look like, and is faster to fire repeatedly
 * while testing.
 */
export const NOTIF_PRESETS: Record<NotifAppKey, NotifPreset[]> = {
  MESSAGES: [
    { sender: 'Leyla Thorne', message: 'How does sushi sound?' },
    { sender: 'Tyson Smith', message: 'Did you see that new movie?' },
    { sender: 'Mom', message: "Call me when you're free" },
  ],
  WHATSAPP: [
    { sender: 'Alex Kim', message: 'Running 10 min late' },
    { sender: 'Priya', message: 'Sent you the file' },
  ],
  GOOGLE_CHAT: [
    { sender: 'Dana · Team', message: 'Standup moved to 10am' },
    { sender: 'Marcus', message: 'Can you review my PR?' },
  ],
  GOOGLE_CALENDAR: [
    { sender: 'Calendar', message: 'Design review starts in 15 min' },
    { sender: 'Calendar', message: 'Dentist appointment at 3pm' },
  ],
  INSTAGRAM: [
    { sender: 'sena.k', message: 'liked your photo' },
    { sender: 'marcoo', message: 'sent you a message' },
  ],
  KAKAOTALK: [
    { sender: 'Ji-woo', message: 'Lunch at noon?' },
    { sender: 'Team Group', message: 'Meeting notes are up' },
  ],
  MESSENGER: [
    { sender: 'Sam', message: 'Are we still on for Friday?' },
    { sender: 'Nora', message: 'Thanks for the recommendation!' },
  ],
}
