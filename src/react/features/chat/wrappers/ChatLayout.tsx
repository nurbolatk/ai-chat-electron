import type { PropsWithChildren } from 'react'
import type { ChatViewMessage } from '../store'

type Props = PropsWithChildren<{
  messages: ChatViewMessage[]
}>

export const ChatLayout = ({ messages, children }: Props) => {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl grow flex-col gap-6 overflow-hidden p-6 pb-12">
      <div className="flex min-h-0 grow flex-col gap-4 overflow-y-auto">
        {messages.map(message => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <p
              className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                message.role === 'user'
                  ? 'rounded-br-sm bg-primary text-primary-foreground'
                  : 'rounded-bl-sm bg-muted text-foreground'
              }`}
            >
              {message.content}
            </p>
          </div>
        ))}
      </div>
      <section className="shrink-0">
        <div>{children}</div>
      </section>
    </div>
  )
}
