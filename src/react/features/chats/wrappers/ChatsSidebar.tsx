import { useEffect } from 'react'
import { useChats, useChatsActions } from '../store'
import { NavLink } from 'react-router'

export const ChatsSidebar = () => {
  const chats = useChats()
  const { list } = useChatsActions()

  useEffect(() => {
    list()
  }, [list])

  return (
    <div className="min-h-0 basis-60 shrink-0 overflow-y-auto border-e border-sidebar-border bg-sidebar px-2 py-4">
      {chats.map(chat => (
        <NavLink
          className={({ isActive }) =>
            `block p-2 rounded-xl transition-colors hover:bg-sidebar-accent ${
              isActive ? 'bg-sidebar-accent text-primary' : ''
            }`
          }
          to={`/chats/${chat.id}`}
          key={chat.id}
        >
          {chat.title}
        </NavLink>
      ))}
    </div>
  )
}
