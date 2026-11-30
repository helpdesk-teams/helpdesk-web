import type { TicketCategory, TicketPriority, TicketStatus } from '@/utils/constants'

/**
 * Events the api-gateway sends over socket.io (see helpdesk-teams/helpdesk-backend#12).
 * The mock server emits the same shapes, so views don't care which one is running.
 */
export interface TicketCreatedEvent {
  ticketId: string
  title: string
  /** Who created it; the mock uses this to avoid notifying the author */
  authorId?: string
}

export interface TicketClassifiedEvent {
  ticketId: string
  category: TicketCategory
  priority: TicketPriority
  /** 0..1 */
  confidence: number
  draft: string
  /** The mock also sends the new status, so the ticket leaves `classifying` */
  status?: TicketStatus
  authorId?: string
}

export interface TicketStatusChangedEvent {
  ticketId: string
  from: TicketStatus
  to: TicketStatus
  /** The user who changed it; the mock uses this to skip self-notifications */
  actorId?: string
}

export interface TicketRepliedEvent {
  ticketId: string
  commentId: string
  authorId?: string
}

export interface SocketEventMap {
  'ticket:created': TicketCreatedEvent
  'ticket:classified': TicketClassifiedEvent
  'ticket:status_changed': TicketStatusChangedEvent
  'ticket:replied': TicketRepliedEvent
}

export type SocketEventName = keyof SocketEventMap
