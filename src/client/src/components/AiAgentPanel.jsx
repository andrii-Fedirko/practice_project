import { useState } from 'react'

function getRequestError(error) {
  if (error instanceof TypeError) {
    return 'Не вдалося зв’язатися із сервером. Перевірте, чи запущено backend.'
  }
  if (error instanceof SyntaxError) {
    return 'Сервер повернув некоректну відповідь. Спробуйте ще раз.'
  }
  return error instanceof Error
    ? error.message
    : 'Не вдалося виконати запит. Спробуйте ще раз.'
}

function formatValue(value) {
  if (typeof value === 'string') {
    return value
  }
  return JSON.stringify(value, null, 2)
}

function AiAgentPanel({ onAgentComplete }) {
  const [request, setRequest] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [isRunning, setIsRunning] = useState(false)

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setError('')

    const trimmedRequest = request.trim()
    if (!trimmedRequest) {
      setError('Введіть запит до AI-агента.')
      return
    }

    setResult(null)
    setIsRunning(true)

    try {
      const response = await fetch('/api/ai/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmedRequest }),
      })
      const agentResult = await response.json()

      if (!response.ok) {
        throw new Error(
          agentResult?.error || 'Не вдалося виконати запит до AI-агента.',
        )
      }
      if (
        !agentResult ||
        typeof agentResult.answer !== 'string' ||
        !Array.isArray(agentResult.actions)
      ) {
        throw new Error('Сервер повернув некоректний результат AI-агента.')
      }

      setResult(agentResult)
      onAgentComplete()
    } catch (requestError) {
      setError(getRequestError(requestError))
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <section className="ai-agent-section" aria-labelledby="ai-agent-title">
      <h2 id="ai-agent-title">AI-агент для вашої колекції</h2>
      <p className="ai-qa-description">
        Попросіть підібрати записи або оновити статус. Агент може читати список
        і змінювати статус, але не може видаляти записи.
      </p>

      <form
        className="ai-agent-form"
        onSubmit={handleSubmit}
        aria-busy={isRunning}
      >
        <label className="field" htmlFor="ai-agent-request">
          Запит до агента
          <textarea
            id="ai-agent-request"
            value={request}
            onChange={(changeEvent) => setRequest(changeEvent.target.value)}
            placeholder="Наприклад: Що подивитися ввечері? Познач вибраний фільм як «У планах»."
            rows="3"
            disabled={isRunning}
          />
        </label>

        <button
          className="submit-button ai-agent-submit"
          type="submit"
          disabled={isRunning}
        >
          {isRunning && (
            <span className="ai-agent-spinner" aria-hidden="true" />
          )}
          {isRunning ? 'Виконуємо запит…' : 'Виконати'}
        </button>
      </form>

      {error && (
        <p className="form-message form-error ai-qa-message" role="alert">
          {error}
        </p>
      )}
      {isRunning && (
        <p className="list-status ai-qa-loading" role="status">
          AI-агент працює. Запит може тривати до хвилини…
        </p>
      )}

      {result && (
        <div className="ai-agent-result">
          <section aria-labelledby="ai-agent-answer-title">
            <h3 id="ai-agent-answer-title">Відповідь агента</h3>
            <p className="ai-answer">{result.answer}</p>
          </section>

          <section aria-labelledby="ai-agent-actions-title">
            <h3 id="ai-agent-actions-title">Виконані дії</h3>
            {result.actions.length ? (
              <ol className="ai-agent-action-list">
                {result.actions.map((action, index) => (
                  <li
                    className="ai-agent-action"
                    key={`${action.tool || 'tool'}-${index}`}
                  >
                    <strong>{action.tool || 'Невідомий інструмент'}</strong>
                    <dl>
                      <dt>Аргументи</dt>
                      <dd>
                        <pre>{formatValue(action.arguments)}</pre>
                      </dd>
                      <dt>Результат</dt>
                      <dd>
                        <pre>{formatValue(action.result)}</pre>
                      </dd>
                    </dl>
                  </li>
                ))}
              </ol>
            ) : (
              <p>Інструментів не викликано.</p>
            )}
          </section>
        </div>
      )}
    </section>
  )
}

export default AiAgentPanel
