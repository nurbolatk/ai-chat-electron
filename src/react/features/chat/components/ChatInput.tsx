import { Button } from '@/ui/button'
import { Textarea } from '@/ui/textarea'
import { type ChangeEventHandler, type KeyboardEvent } from 'react'

type ChatInputProps = {
  value: string
  onChange: ChangeEventHandler<HTMLTextAreaElement>
  onSubmit: () => void | Promise<void>
  disabled?: boolean
}

export const ChatInput = ({
  value,
  onChange,
  onSubmit,
  disabled = false,
}: ChatInputProps) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !disabled) {
      event.preventDefault()
      onSubmit()
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={event => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <Textarea
        value={value}
        onChange={onChange}
        disabled={disabled}
        name="prompt"
        onKeyDown={handleKeyDown}
        placeholder="What do you want to know?"
        className="max-h-40 overflow-y-auto p-6"
      />
      <Button
        className="self-end"
        type="submit"
        disabled={disabled}
      >
        Send
      </Button>
    </form>
  )
}
