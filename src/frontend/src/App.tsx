
import { useEffect, useState } from 'react'
import Login from './pages/Login'
import { getCurrentOperator, type Operator } from './services/auth'
import MessageList from './components/MessageList'
import MessageDetails from './components/MessageDetails'
import './App.css'
import ClientSubmission from './pages/ClientSubmission'

function App() {
  const [token, setToken] = useState<string | null>(
    () => sessionStorage.getItem('access_token'),
  )
  const [operator, setOperator] = useState<Operator | null>(null)
  const [checking, setChecking] = useState(
    () => Boolean(sessionStorage.getItem('access_token')),
  )
  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null)


  useEffect(() => {
    if (!token) return

    let cancelled = false

    async function validateSession() {
      try {
        const currentOperator = await getCurrentOperator(token!)

        if (!cancelled) {
          setOperator(currentOperator)
        }
      } catch {
        if (!cancelled) {
          sessionStorage.removeItem('access_token')
          setToken(null)
          setOperator(null)
        }
      } finally {
        if (!cancelled) {
          setChecking(false)
        }
      }
    }

    void validateSession()

    return () => {
      cancelled = true
    }
  }, [token])

  const isOperatorRoute =
    window.location.pathname.startsWith('/operator')

  if (!isOperatorRoute) {
    return <ClientSubmission />
  }

  function handleAuthenticated(accessToken: string) {
    sessionStorage.setItem('access_token', accessToken)
    setChecking(true)
    setToken(accessToken)
  }

  function handleLogout() {
    sessionStorage.removeItem('access_token')
    setToken(null)
    setOperator(null)
    setSelectedMessageId(null)
    setChecking(false)
  }

  if (checking) {
    return (
      <main className="loading-page">
        <p>Checking your session...</p>
      </main>
    )
  }

  if (!operator || !token) {
    return <Login onAuthenticated={handleAuthenticated} />
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="brand">
          <div className="brand-icon">911</div>
          <span>Analysis</span>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Sign out
        </button>
      </header>

      <main className="dashboard-content">
        <p className="eyebrow">OPERATOR DASHBOARD</p>
        <h1>Welcome, {operator.email}</h1>
        <p>Your authenticated session is active.</p>

        <div className="operator-card">
          <h2>Operator information</h2>
          <p><strong>Email:</strong> {operator.email}</p>
          <p><strong>Role:</strong> {operator.role}</p>
          <p><strong>Account status:</strong> Active</p>
        </div>

        <div className="dashboard-layout">
          <section className="message-queue">
            <MessageList
              token={token}
              onSelect={setSelectedMessageId}
            />
          </section>

          <aside className="message-sidebar">
            {selectedMessageId !== null ? (
              <MessageDetails
                key={selectedMessageId}
                messageId={selectedMessageId}
                token={token}
                operatorRole={operator.role}
                onClose={() => setSelectedMessageId(null)}
              />
            ) : (
              <div className="empty-details">
                <h3>No message selected</h3>
                <p>
                  Select a message from the queue to review its details.
                </p>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}

export default App
