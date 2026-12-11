const storageKey = 'blind-pick-ballot-v1'

export type ImageIndex = 0 | 1 | 2 | 3
export const imageIndices: readonly ImageIndex[] = [0, 1, 2, 3]

export interface Session {
  deck: string
  orders: ImageIndex[][]
  votes: ImageIndex[]
}

function isImageIndex(value: unknown): value is ImageIndex {
  return imageIndices.some((index) => index === value)
}

function shuffleImages(): ImageIndex[] {
  const order = [...imageIndices]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function startSession(deck: string, roundCount: number): Session {
  const session = {
    deck,
    orders: Array.from({ length: roundCount }, shuffleImages),
    votes: [],
  }
  saveSession(session)
  return session
}

export function readSession(deck: string, roundCount: number): Session {
  try {
    const stored = sessionStorage.getItem(storageKey)
    if (stored) {
      const session = JSON.parse(stored) as Partial<Session> | null
      if (session?.deck === deck
        && Array.isArray(session.orders) && session.orders.length === roundCount
        && session.orders.every((order) => Array.isArray(order) && order.length === 4
          && order.every(isImageIndex) && new Set(order).size === 4)
        && Array.isArray(session.votes) && session.votes.length <= roundCount
        && session.votes.every(isImageIndex)) {
        return { deck, orders: session.orders, votes: session.votes }
      }
    }
  } catch {
    // The ballot still works if browser storage is unavailable.
  }
  return startSession(deck, roundCount)
}

export function saveSession(session: Session): void {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(session))
  } catch {
    // Browser storage is optional.
  }
}
