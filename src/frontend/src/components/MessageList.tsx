
import { useEffect, useMemo, useState } from 'react'
import {
  getMessages,
  type EmergencyMessage,
} from '../services/messages'

interface MessageListProps {
  token: string
  onSelect: (messageId: number) => void
}

type PriorityFilter = 'ALL' | EmergencyMessage['priority']
type SortOption = 'NEWEST' | 'OLDEST' | 'PRIORITY'

const priorityRank: Record<EmergencyMessage['priority'], number> = {
  CRITICAL: 5,
  HIGH: 4,
  MODERATE: 3,
  LOW: 2,
  UNCLASSIFIED: 1,
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return 'Unknown date'
  }

  return date.toLocaleString()
}

function MessageList({ token, onSelect }: MessageListProps) {
  const [messages, setMessages] = useState<EmergencyMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  const [priorityFilter, setPriorityFilter] =
    useState<PriorityFilter>('ALL')

  const [sortOption, setSortOption] =
    useState<SortOption>('NEWEST')

  useEffect(() => {
    let cancelled = false

    async function loadMessages() {
      try {
        const results = await getMessages(token)

        if (!cancelled) {
          setMessages(results)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load emergency messages.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadMessages()

    return () => {
      cancelled = true
    }
  }, [token, reloadCount])

  function handleRefresh() {
    setLoading(true)
    setError(null)
    setReloadCount((count) => count + 1)
  }

  const displayedMessages = useMemo(() => {
    const filtered = messages.filter((message) => {
      return (
        priorityFilter === 'ALL' ||
        message.priority === priorityFilter
      )
    })

    return [...filtered].sort((a, b) => {
      switch (sortOption) {
        case 'OLDEST':
          return (
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime()
          )

        case 'PRIORITY':
          return (
            priorityRank[b.priority] - priorityRank[a.priority] ||
            new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          )

        case 'NEWEST':
        default:
          return (
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
          )
      }
    })
  }, [messages, priorityFilter, sortOption])

  if (loading) {
    return (
      <section className="messages-section">
        <p className="messages-feedback">
          Loading emergency messages...
        </p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="messages-section">
        <div className="messages-error" role="alert">
          <h2>Unable to load messages</h2>
          <p>{error}</p>
          <button onClick={handleRefresh}>Try again</button>
        </div>
      </section>
    )
  }

  return (
    <section className="messages-section">
      <div className="messages-heading">
        <div>
          <h2>Emergency Messages</h2>
          <p>
            Showing {displayedMessages.length} of {messages.length}{' '}
            {messages.length === 1 ? 'message' : 'messages'}
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={handleRefresh}
        >
          Refresh
        </button>
      </div>

      <div className="message-controls">
        <div className="filter-control">
          <label htmlFor="priority-filter">Filter by priority</label>
          <select
            id="priority-filter"
            value={priorityFilter}
            onChange={(event) =>
              setPriorityFilter(event.target.value as PriorityFilter)
            }
          >
            <option value="ALL">All priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MODERATE">Moderate</option>
            <option value="LOW">Low</option>
            <option value="UNCLASSIFIED">Unclassified</option>
          </select>
        </div>

        <div className="filter-control">
          <label htmlFor="message-sort">Sort messages</label>
          <select
            id="message-sort"
            value={sortOption}
            onChange={(event) =>
              setSortOption(event.target.value as SortOption)
            }
          >
            <option value="NEWEST">Newest first</option>
            <option value="OLDEST">Oldest first</option>
            <option value="PRIORITY">Highest priority first</option>
          </select>
        </div>
      </div>

      {displayedMessages.length === 0 ? (
        <div className="messages-empty">
          <h3>No matching messages</h3>
          <p>
            {messages.length === 0
              ? 'Emergency messages will appear here when submitted.'
              : 'Try selecting a different priority filter.'}
          </p>
        </div>
      ) : (
        <div className="message-list">
          {displayedMessages.map((message) => (
            <article className="message-card" key={message.id}>
              <button
                className="message-card-select"
                onClick={() => onSelect(message.id)}
                aria-label={`View message ${message.id}`}
              >
                <div className="message-card-header">
                  <span className="message-id">
                    Message #{message.id}
                  </span>

                  <span
                    className={`priority-badge priority-${message.priority.toLowerCase()}`}
                  >
                    {message.priority.replace('_', ' ')}
                  </span>
                </div>

                <p className="message-content">
                  {message.content}
                </p>

                <div className="message-card-footer">
                  <span>
                    Received: {formatDate(message.created_at)}
                  </span>
                  <span>View details →</span>
                </div>
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default MessageList
