import type { MessageSchema } from './ru'

// `: MessageSchema` makes TypeScript report a missing or extra key
const en: MessageSchema = {
  app: {
    name: 'Smart Helpdesk',
  },
  locale: {
    switchLabel: 'Interface language',
    // Language names stay in their own language, so everyone finds theirs
    ru: 'Русский',
    en: 'English',
  },

  layout: {
    mainNavigation: 'Main navigation',
    openMenu: 'Open menu',
    myTickets: 'My tickets',
    queue: 'Queue',
    notifications: 'Notifications',
    notificationsUnread: 'Notifications, unread: {count}',
    guest: 'Guest',
    logout: 'Sign out',
  },

  common: {
    comingAtStage: 'This page is coming at stage {stage}.',
  },

  auth: {
    loginTitle: 'Sign in',
    loginSubtitle: 'Sign in to continue working with tickets',
    registerTitle: 'Create account',
    registerSubtitle: 'Create a client account',
    email: 'Email',
    password: 'Password',
    name: 'Name',
    // `@` is a special character in vue-i18n messages; {'@'} renders it literally
    emailPlaceholder: "you{'@'}example.com",
    passwordPlaceholder: 'At least 8 characters',
    namePlaceholder: 'How should we address you',
    signIn: 'Sign in',
    signUp: 'Create account',
    noAccount: "Don't have an account?",
    hasAccount: 'Already have an account?',
    goToRegister: 'Create one',
    goToLogin: 'Sign in',
    validation: {
      emailRequired: 'Enter your email',
      emailInvalid: 'Invalid email',
      passwordRequired: 'Enter your password',
      passwordMin: 'Password must be at least {min} characters',
      nameRequired: 'Enter your name',
      nameMin: 'Name must be at least {min} characters',
    },
  },

  notifications: {
    title: 'Notifications',
    empty: 'No notifications yet',
    markAllRead: 'Mark all read',
    created: {
      title: 'New ticket',
      message: '"{title}" is waiting for an operator',
    },
    classified: {
      title: 'AI processed the ticket',
      message: 'Category: {category}, priority: {priority}',
    },
    status: {
      title: 'Status changed',
      message: 'Ticket: {from} → {to}',
    },
    replied: {
      title: 'New message',
      message: 'A new reply appeared in the ticket',
    },
  },

  tickets: {
    newTicket: 'New ticket',
    idLabel: 'ID: {id}',

    loading: 'Loading tickets…',
    emptyTitle: 'No tickets yet',
    emptyHint: 'Create your first ticket and we will reply as soon as possible.',
    errorTitle: 'Could not load tickets',
    retry: 'Retry',

    created: 'Created {date}',
    updated: 'Updated {date}',
    createdAtLabel: 'Created',
    updatedAtLabel: 'Updated',
    description: 'Description',
    conversation: 'Conversation',
    noComments: 'No messages yet. Start the conversation.',

    replyLabel: 'Your reply',
    replyPlaceholder: 'Write a message…',
    send: 'Send',
    sending: 'Sending…',
    reopen: 'Reopen',
    closedHint: 'This ticket is closed. Create a new one if the problem persists.',
    analyzingHint: 'AI is analyzing the ticket, it will take a few seconds.',
    backToList: 'Back to tickets',
    backToQueue: 'Back to queue',
    reopened: 'The ticket has been reopened',
    internalNote: 'Internal note',
    notFoundTitle: 'Ticket not found',
    notFoundHint: 'The link may be outdated or the ticket has been deleted.',

    replyValidation: {
      required: 'Enter a message',
      max: 'The message must be at most {max} characters',
    },

    form: {
      title: 'Subject',
      titlePlaceholder: 'Briefly describe the problem',
      description: 'Description',
      descriptionPlaceholder: 'What happened? The more detail, the faster we can help.',
      submit: 'Create ticket',
      cancel: 'Cancel',
      titleHint: '5 to 120 characters',
      descriptionHint: '10 to 5000 characters',
      validation: {
        titleRequired: 'Enter a subject',
        titleMin: 'The subject must be at least {min} characters',
        titleMax: 'The subject must be at most {max} characters',
        descriptionRequired: 'Enter a description',
        descriptionMin: 'The description must be at least {min} characters',
        descriptionMax: 'The description must be at most {max} characters',
      },
    },
  },

  operator: {
    queue: {
      total: 'Found: {count}',
      filters: 'Filters',
      allStatuses: 'All statuses',
      allCategories: 'All categories',
      allPriorities: 'All priorities',
      clearFilters: 'Clear filters',
      emptyTitle: 'No tickets match these filters',
      emptyHint: 'Change the filters or clear them.',
      emptyQueueTitle: 'The queue is empty',
      emptyQueueHint: 'New client tickets will appear here.',
      loadError: 'Could not load the queue',
      take: 'Take',
      taking: 'Taking…',
      takeError: 'Could not take the ticket',
      assigned: 'Assigned',
      unassigned: 'Unassigned',
      mine: 'You',
      open: 'Open',
      status: 'Status',
      category: 'Category',
      priority: 'Priority',
      refresh: 'Refresh',
      columns: {
        ticket: 'Ticket',
        badges: 'Status and priority',
        created: 'Created',
        assignee: 'Assignee',
        actions: 'Actions',
      },
    },
    ai: {
      title: 'AI suggestion',
      category: 'Category',
      priority: 'Priority',
      confidence: 'Confidence',
      fixCategory: 'Fix category',
      draft: 'Reply draft',
      sendReply: 'Send reply',
      regenerate: 'Regenerate',
      regenerating: 'Regenerating…',
      notReady: 'AI is still analyzing the ticket. Please wait a few seconds.',
      emptyDraft: 'The draft is empty.',
      categoryUpdated: 'Category updated',
      categoryError: 'Could not change the category',
      draftError: 'Could not regenerate the draft',
      replySent: 'Reply sent to the client',
      replyError: 'Could not send the reply',
      lowConfidence: 'Low confidence — check the category',
    },
    status: {
      title: 'Change status',
      choose: 'Choose a new status',
      updated: 'Status updated',
      error: 'Could not change the status',
      take: 'Take into work',
      taking: 'Taking…',
      assigned: 'The ticket is assigned to you',
      noTransitions: 'No actions available for this status',
    },
    internal: {
      label: 'Internal note',
      hint: 'The client will not see this note',
    },
  },

  notFound: {
    hint: 'The address may be mistyped, or the page has been removed.',
    goHome: 'Go home',
  },

  errors: {
    code: {
      VALIDATION_ERROR: 'Please check the form fields',
      INVALID_CREDENTIALS: 'Wrong email or password',
      EMAIL_TAKEN: 'A user with this email already exists',
      UNAUTHORIZED: 'Please sign in',
      TOKEN_EXPIRED: 'Your session has expired, please sign in again',
      INVALID_REFRESH_TOKEN: 'Your session has expired, please sign in again',
      SESSION_EXPIRED: 'Your session has expired, please sign in again',
      FORBIDDEN: "You don't have permission to do this",
      NOT_FOUND: 'Not found',
      INVALID_TRANSITION: "The ticket can't be moved to this status",
      TICKET_CLOSED: 'The ticket is closed, replies are not possible',
      NETWORK_ERROR: 'The server is unreachable. Check your internet connection',
      TIMEOUT: 'The server is taking too long to respond, please try again',
    },
    status: {
      http400: 'Please check the data you entered',
      http401: 'Please sign in',
      http403: "You don't have permission to do this",
      http404: 'Not found',
      http409: "This can't be done right now, please refresh the page",
      http429: 'Too many requests, please try again a bit later',
    },
    server: 'Something went wrong on the server, please try again later',
  },

  pages: {
    login: 'Sign in',
    register: 'Sign up',
    clientTickets: 'My tickets',
    clientTicketNew: 'New ticket',
    ticket: 'Ticket',
    operatorQueue: 'Ticket queue',
    notFound: 'Page not found',
  },

  role: {
    client: 'Client',
    operator: 'Operator',
    admin: 'Administrator',
  },
  status: {
    classifying: 'Analyzing…',
    open: 'Open',
    in_progress: 'In progress',
    waiting_for_client: 'Waiting for client',
    resolved: 'Resolved',
    closed: 'Closed',
  },
  category: {
    billing: 'Billing',
    technical: 'Technical issue',
    account: 'Account',
    other: 'Other',
  },
  priority: {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    urgent: 'Urgent',
  },
}

export default en
