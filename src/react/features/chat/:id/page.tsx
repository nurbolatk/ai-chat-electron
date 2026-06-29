import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { ChatInput } from '../components/ChatInput'
import { useChat, useChatActions, useChatMessages } from '../store'
import { ChatLayout } from '../wrappers'

export const ChatPage = () => {
  const { id: chatId } = useParams()
  const chat = useChat(chatId)
  const messageBucket = useChatMessages(chatId)
  const { applyEvent, upsertSnapshot, sendMessage } = useChatActions()
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const messages = useMemo(
    () => messageBucket.ids.map(id => messageBucket.byId[id]),
    [messageBucket],
  )
  const latestMessage = messages[messages.length - 1]
  const isAwaitingResponse =
    chat?.generationStatus === 'generating' ||
    (!!chat &&
      chat.generationStatus !== 'failed' &&
      latestMessage?.role === 'user')

  useEffect(() => {
    if (!chatId) return

    let isCurrent = true
    let watchStarted = false
    const unsubscribe = window.chats.onChanged(applyEvent)

    const hydrate = async () => {
      setError(null)
      try {
        await window.chats.watch(chatId)
        watchStarted = true

        if (!isCurrent) {
          await window.chats.unwatch(chatId)
          return
        }

        const snapshot = await window.chats.get(chatId)
        if (isCurrent) upsertSnapshot(snapshot)
      } catch (cause) {
        if (!isCurrent) return
        setError(
          cause instanceof Error ? cause.message : 'Unable to load chat.',
        )
      }
    }

    void hydrate()
    return () => {
      isCurrent = false
      unsubscribe()
      if (watchStarted) void window.chats.unwatch(chatId)
    }
  }, [applyEvent, chatId, upsertSnapshot])

  return (
    <ChatLayout messages={messages}>
      {isAwaitingResponse && (
        <p
          role="status"
          aria-live="polite"
          className="mb-4 text-sm text-muted-foreground"
        >
          AI is thinking…
        </p>
      )}
      {(error || !chatId) && (
        <p
          role="alert"
          className="mb-4 text-sm text-destructive"
        >
          {error ?? 'The chat could not be found.'}
        </p>
      )}
      <ChatInput
        value={message}
        onChange={event => setMessage(event.target.value)}
        onSubmit={async () => {
          const formatted = message.trim()
          if (
            chatId &&
            chat &&
            formatted &&
            !isAwaitingResponse
          ) {
            setError(null)
            setMessage('')
            try {
              await sendMessage(formatted, chatId)
            } catch (cause) {
              setMessage(formatted)
              setError(
                cause instanceof Error
                  ? cause.message
                  : 'Unable to send the message.',
              )
            }
          }
        }}
        disabled={!chatId || !chat || isAwaitingResponse}
      />
    </ChatLayout>
  )
}
