import { http, HttpResponse } from 'msw'
import { emitMockEvent } from '@/socket/mockBus'
import { onTicketClassified } from '../fake-ai'
import { apiPath } from '../utils'
import { aiHandlers } from './ai'
import { authHandlers } from './auth'
import { commentHandlers } from './comments'
import { ticketHandlers } from './tickets'

// The fake AI finishes after ~3 s; tell the socket layer exactly like the real
// notification service would, so the UI can update without a reload.
onTicketClassified((ticket, result) => {
  emitMockEvent('ticket:classified', {
    ticketId: ticket.id,
    category: result.category,
    priority: result.priority,
    confidence: result.confidence,
    draft: result.draft,
    status: ticket.status,
    authorId: ticket.authorId,
  })
})

/**
 * All request handlers. Each handler describes one endpoint:
 * "when the app sends POST /api/auth/login, answer like this".
 */
export const handlers = [
  http.get(apiPath('/health'), () => HttpResponse.json({ status: 'ok', mocked: true })),
  ...authHandlers,
  ...ticketHandlers,
  ...commentHandlers,
  ...aiHandlers,
]
