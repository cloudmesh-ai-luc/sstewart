
import { useEffect, useState } from 'react'
import {
  getMessage,
  getMessageEvents,
  getMessageTriageHistory,
  recordMessageReview,
  runMessageTriage,
  updateMessagePriority,
  type EmergencyMessage,
  type MessageEvent,
  type MessagePriority,
  type MessageTriageResult,
} from '../services/messages'
interface MessageDetailsProps {
  messageId: number
  token: string
  operatorRole: string
  onClose: () => void
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return 'Unknown date'
  }

  return date.toLocaleString()
}



function MessageDetails({
  messageId,
  token,
  operatorRole,
  onClose,
}: MessageDetailsProps) {
  const [message, setMessage] = useState<EmergencyMessage | null>(null)
  const [events, setEvents] = useState<MessageEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewing, setReviewing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)
  const [selectedPriority, setSelectedPriority] = useState<MessagePriority | ''>('')
  const [priorityReason, setPriorityReason] = useState('')
  const [updatingPriority, setUpdatingPriority] = useState(false)
  const [triageResults, setTriageResults] = useState<MessageTriageResult[]>([])
  const [triageLoading, setTriageLoading] = useState(false)
  const [triageError, setTriageError] = useState<string | null>(null)
  const [runningTriage, setRunningTriage] = useState(false)
  // Load message details and events when messageId/token/reloadCount change
  useEffect(() => {
    let cancelled = false

    async function loadDetails() {
      console.log('Loading details for message:', messageId)

      try {
        const messageResult = await getMessage(messageId, token)
        console.log('Message API response:', messageResult)
        if (!cancelled) setMessage(messageResult)
        
        if (!cancelled) {
          setSelectedPriority(
            messageResult.priority === 'UNCLASSIFIED'
            ? ''
            : messageResult.priority
          )
        }

        try {
          const eventResults = await getMessageEvents(messageId, token)
          console.log('Events API response:', eventResults)
          if (!cancelled) setEvents(eventResults)
        } catch (eventError) {
          console.error('Failed to load audit events:', eventError)
        }

        try {
  const triageHistory = await getMessageTriageHistory(messageId, token)

  if (!cancelled) {
    setTriageResults(triageHistory)
    setTriageError(null)
  }
} catch (triageLoadError) {
  console.error('Failed to load AI triage history:', triageLoadError)

  if (!cancelled) {
    setTriageError(
      triageLoadError instanceof Error
        ? triageLoadError.message
        : 'Unable to load AI suggestions.',
    )
  }
}

        if (!cancelled) setError(null)
      } catch (err) {
        console.error('Failed to load message:', err)
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to load message details.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadDetails()
    return () => {
      cancelled = true
    }
  }, [messageId, token, reloadCount])

  async function handlePriorityUpdate() {
  if (!selectedPriority || selectedPriority === message?.priority) {
    return
  }

  setUpdatingPriority(true)
  setError(null)

  try {
    await updateMessagePriority(
      messageId,
      selectedPriority,
      token,
      priorityReason.trim() || undefined,
    )

    setPriorityReason('')
    setLoading(true)
    setReloadCount((count) => count + 1)
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Unable to update message priority.',
    )
  } finally {
    setUpdatingPriority(false)
  }
}

async function handleRefreshTriage() {
  setTriageLoading(true)
  setTriageError(null)

  try {
    const results = await getMessageTriageHistory(messageId, token)
    setTriageResults(results)
  } catch (err) {
    setTriageError(
      err instanceof Error
        ? err.message
        : 'Unable to refresh AI suggestions.',
    )
  } finally {
    setTriageLoading(false)
  }
}

async function handleRunTriage() {
  setRunningTriage(true)
  setTriageError(null)

  try {
    await runMessageTriage(messageId, token)
    const results = await getMessageTriageHistory(messageId, token)
    setTriageResults(results)
  } catch (err) {
    setTriageError(
      err instanceof Error
        ? err.message
        : 'Unable to run AI analysis.',
    )
  } finally {
    setRunningTriage(false)
  }
}

async function handleAcceptSuggestion(suggestion: MessageTriageResult) {
  if (
    !['SUPERVISOR', 'ADMIN'].includes(operatorRole) ||
    suggestion.suggested_priority === 'UNCLASSIFIED'
  ) {
    return
  }

  setUpdatingPriority(true)
  setError(null)

  try {
    await updateMessagePriority(
      messageId,
      suggestion.suggested_priority,
      token,
      `Accepted AI suggestion from ${suggestion.model_name}. ${suggestion.explanation}`,
    )

    setSelectedPriority(suggestion.suggested_priority)
    setLoading(true)
    setReloadCount((count) => count + 1)
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Unable to accept the AI suggestion.',
    )
  } finally {
    setUpdatingPriority(false)
  }
}

  async function handleReview() {
    setReviewing(true)
    setError(null)

    try {
      await recordMessageReview(messageId, token)
      setLoading(true)
      setReloadCount((count) => count + 1)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to record the review.',
      )
    } finally {
      setReviewing(false)
    }
  }

  const hasBeenReviewed = events.some(
    (event) => event.event_type === 'REVIEWED',
  )

if (loading) {
  return (
    <section className="details-panel">
      <p>Loading message details...</p>
    </section>
  )
}

  if (error && !message) {
    return (
      <section className="details-panel" role="alert">
        <p>{error}</p>
        <button onClick={onClose}>Close</button>
      </section>
    )
  }

  if (!message) return null

  return (
    <section className="details-panel">
      <div className="details-header">
  <div>
    <p className="eyebrow">MESSAGE DETAILS</p>
    <h2>Message #{message.id}</h2>
  </div>

  <button
    type="button"
    className="details-close-button"
    onClick={onClose}
    aria-label="Close message details"
    title="Close details"
  >
    ×
  </button>
</div>

      <div className="details-message">
        <div className="details-field">
          <span>Priority</span>
          <span
            className={`priority-badge priority-${message.priority.toLowerCase()}`}
          >
            {message.priority.replace('_', ' ')}
          </span>
        </div>

<section className="triage-panel">
  <div className="triage-header">
    <div>
      <h3>AI triage suggestion</h3>
      <p>Advisory analysis — human review required</p>
    </div>

    <button
      type="button"
      className="review-button"
      onClick={handleRefreshTriage}
      disabled={triageLoading}
    >
      {triageLoading ? 'Refreshing...' : 'Refresh'}
    </button>
  </div>

  {triageError && (
    <p className="error-message" role="alert">
      {triageError}
    </p>
  )}

  {triageResults.length === 0 ? (
    <div>
      <p>No AI analysis is available yet.</p>
      <button
        type="button"
        className="review-button"
        onClick={handleRunTriage}
        disabled={runningTriage}
      >
        {runningTriage ? 'Analyzing...' : 'Run AI analysis'}
      </button>
    </div>
  ) : (
    (() => {
      const suggestion = triageResults[triageResults.length - 1]

      return (
        <div className="triage-result">
          <div className="details-field">
            <span>Suggested priority</span>
            <strong>{suggestion.suggested_priority.replaceAll('_', ' ')}</strong>
          </div>

          <div className="details-field">
            <span>Suggested category</span>
            <strong>{suggestion.suggested_category}</strong>
          </div>

          <div className="details-field">
            <span>Model-reported confidence</span>
            <strong>{(suggestion.confidence * 100).toFixed(0)}%</strong>
          </div>

          <div className="details-field">
            <span>Model</span>
            <strong>{suggestion.model_name}</strong>
          </div>

          <div className="details-content">
            <h4>Explanation</h4>
            <p>{suggestion.explanation}</p>
          </div>

          {['SUPERVISOR', 'ADMIN'].includes(operatorRole) &&
            suggestion.suggested_priority !== 'UNCLASSIFIED' && (
              <button
                type="button"
                className="review-button"
                onClick={() => handleAcceptSuggestion(suggestion)}
                disabled={
                  updatingPriority ||
                  message.priority === suggestion.suggested_priority
                }
              >
                {updatingPriority
                  ? 'Applying suggestion...'
                  : message.priority === suggestion.suggested_priority
                    ? 'Suggestion already matches priority'
                    : 'Accept AI suggestion'}
              </button>
            )}

          <p className="triage-disclaimer">
            This is an AI-generated recommendation, not a confirmed
            emergency classification. An authorized operator must make
            the final decision.
          </p>
        </div>
      )
    })()
  )}
</section>


<div className="priority-actions">
  <h3>Override message priority</h3>

  <label htmlFor="priority-select">
    New priority
  </label>

  <select
    id="priority-select"
    value={selectedPriority}
    onChange={(event) =>
      setSelectedPriority(event.target.value as MessagePriority | '')
    }
  >
    <option value="">Select priority</option>
    <option value="LOW">Low</option>
    <option value="MODERATE">Moderate</option>
    <option value="HIGH">High</option>
    <option value="CRITICAL">Critical</option>
  </select>

  <label htmlFor="priority-reason">
    Reason for override (optional)
  </label>

  <textarea
    id="priority-reason"
    value={priorityReason}
    onChange={(event) => setPriorityReason(event.target.value)}
    maxLength={500}
    rows={3}
    placeholder="Explain why this priority needs to change..."
  />

  <button
    type="button"
    className="review-button"
    onClick={handlePriorityUpdate}
    disabled={
      updatingPriority ||
      !selectedPriority ||
      selectedPriority === message.priority
    }
  >
    {updatingPriority ? 'Updating priority...' : 'Update priority'}
  </button>
</div>


        <div className="details-field">
          <span>Received</span>
          <strong>{formatDate(message.created_at)}</strong>
        </div>

        <div className="details-field">
          <span>Last updated</span>
          <strong>{formatDate(message.updated_at)}</strong>
        </div>

        <div className="details-content">
          <h3>Emergency message</h3>
          <p>{message.content}</p>
        </div>

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        <div className="review-actions">
          <button
            className="review-button"
            onClick={handleReview}
            disabled={reviewing || hasBeenReviewed}
          >
            {reviewing
              ? 'Recording review...'
              : hasBeenReviewed
                ? 'Already reviewed'
                : 'Mark as reviewed'}
          </button>
        </div>
      </div>

      <div className="event-history">
        <h3>Audit history</h3>

        {events.length === 0 ? (
          <p>No events recorded yet.</p>
        ) : (
          <div className="event-list">
            {events.map((event) => (
              <article className="event-card" key={event.id}>
                <div className="event-card-header">
                  <strong>{event.event_type.replaceAll('_', ' ')}</strong>
                  <span>{formatDate(event.created_at)}</span>
                </div>

                {event.details && <p>{event.details}</p>}

                {event.actor_id !== null && (
                  <span className="event-actor">
                    Operator #{event.actor_id}
                  </span>
                )}

                {(event.old_value || event.new_value) && (
                  <p className="event-changes">
                    {event.old_value && `Previous: ${event.old_value}`}
                    {event.old_value && event.new_value && ' → '}
                    {event.new_value && `New: ${event.new_value}`}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>

    
  )
}

export default MessageDetails
