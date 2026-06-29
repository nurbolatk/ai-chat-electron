import { useEffect, useState } from 'react'
import { useChatActions, useChatNewChat } from '../store'
import { useNavigate } from 'react-router'
import { ChatLayout } from '../wrappers'
import { ChatInput } from '../components/ChatInput'
import { useChatsActions } from '@/features/chats/store'

export const NewChatPage = () => {
  const navigate = useNavigate()
  const newChat = useChatNewChat()
  const { resetNewChat, start } = useChatActions()
  const { list } = useChatsActions()

  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    resetNewChat()
  }, [resetNewChat])

  const startNewChat = async () => {
    const formatted = message.trim()
    if (!formatted || newChat.status === 'generating') return

    setError(null)
    setMessage('')
    try {
      const chatId = await start(formatted)
      await list()
      navigate(`/chats/${chatId}`)
    } catch (cause) {
      setMessage(formatted)
      setError(
        cause instanceof Error ? cause.message : 'Unable to start the chat.',
      )
    }
  }

  return (
    <ChatLayout messages={newChat.messages}>
      <h1 className="text-center text-xl font-medium mb-4">Start chatting</h1>
      {newChat.status === 'generating' && (
        <p
          role="status"
          aria-live="polite"
          className="mb-4 text-sm text-muted-foreground"
        >
          AI is thinking…
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mb-4 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <ChatInput
        value={message}
        onChange={event => setMessage(event.target.value)}
        onSubmit={startNewChat}
        disabled={newChat.status === 'generating'}
      />
    </ChatLayout>
  )
}
