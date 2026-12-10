
import { useState, type FormEvent } from 'react'
import {
  submitPublicMessage,
  type EmergencyMessage,
} from '../services/messages'

function ClientSubmission() {
  const [content, setContent] = useState('')
  const [location, setLocation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submittedMessage, setSubmittedMessage] =
    useState<EmergencyMessage | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const trimmedContent = content.trim()
    const trimmedLocation = location.trim()

    if (!trimmedContent || !trimmedLocation) {
      setError('Please provide both a location and message.')
      return
    }

    setSubmitting(true)

    try {
      const message = await submitPublicMessage({
        content: trimmedContent,
        location_text: trimmedLocation,
      })

      setSubmittedMessage(message)
      setContent('')
      setLocation('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your message. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="client-page">
      <header className="client-header">
        <div className="brand">
          <div className="brand-icon">911</div>
          <span>Analysis</span>
        </div>

        <a href="/operator" className="operator-link">
          Operator login
        </a>
      </header>

      <section className="client-content">
        <div className="client-card">
          <p className="eyebrow">SIMULATED EMERGENCY REPORTING</p>
          <h1>Submit a Message</h1>

          <div className="simulation-warning">
            <strong>Educational demonstration only</strong>
            <p>
              This application is not connected to emergency services.
              Do not use it to report a real emergency. For a real
              emergency in the United States, call 911.
            </p>
          </div>

          {submittedMessage ? (
            <div className="submission-success">
              <h2>Message submitted successfully</h2>
              <p>
                Your simulated message has been received by the
                application.
              </p>

              <div className="confirmation-number">
                <span>Confirmation number</span>
                <strong>#{submittedMessage.id}</strong>
              </div>

              <p>
                Status: <strong>{submittedMessage.status}</strong>
              </p>

              <button
                type="button"
                onClick={() => setSubmittedMessage(null)}
              >
                Submit another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="submission-form">
              <div className="form-group">
                <label htmlFor="location">Incident location</label>
                <input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Enter a simulated location"
                  maxLength={500}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="content">
                  Describe what is happening
                </label>
                <textarea
                  id="content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Describe the simulated incident..."
                  rows={6}
                  maxLength={5000}
                  required
                />
              </div>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit simulated message'}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}

export default ClientSubmission
