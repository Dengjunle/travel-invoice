import type { TicketTemplate } from './types'
import { classic } from './classic'
import { vertical } from './vertical'

export type { TicketTemplate, Rect, ColorSlot, FieldPlacement, Decoration } from './types'

export const TEMPLATES: TicketTemplate[] = [classic, vertical]

export function getTemplate(id: string): TicketTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? classic
}