import type { NotifAppKey } from '../sim/types'

/** The seven apps the Notifications screen lists (Figma node 3:69481), in its
 *  order. Single source of truth -- the settings screen and the notification
 *  composer both render from this instead of keeping their own copies. */
export const NOTIF_APPS: { key: NotifAppKey; label: string; icon: string }[] = [
  { key: 'GOOGLE_CHAT', label: 'Google Chat', icon: 'google-chat' },
  { key: 'GOOGLE_CALENDAR', label: 'Google Calendar', icon: 'google-calendar' },
  { key: 'INSTAGRAM', label: 'Instagram', icon: 'instagram' },
  { key: 'KAKAOTALK', label: 'KakaoTalk', icon: 'kakaotalk' },
  { key: 'MESSAGES', label: 'Messages', icon: 'messages' },
  { key: 'MESSENGER', label: 'Messenger', icon: 'messenger' },
  { key: 'WHATSAPP', label: 'Whatsapp', icon: 'whatsapp' },
]
