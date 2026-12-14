import * as Dialog from '@radix-ui/react-dialog'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Member } from './api'

export function Avatar({ member }: { member: Member }) {
  return (
    <span aria-hidden className={'avatar person' + member.id}>
      {member.name
        .split(' ')
        .map((n) => n[0])
        .join('')}
    </span>
  )
}

export function Profile({
  team,
  me,
  onSwitch,
}: {
  team: Member[]
  me: Member
  onSwitch: (id: number) => void
}) {
  return (
    <Menu.Root>
      <Menu.Trigger className="profile" aria-label={'Switch demo account, ' + me.name}>
        <Avatar member={me} />
        <span className="user-label">
          {me.name}
          <small>Demo account</small>
        </span>
        <ChevronDown size={16} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu profiles" align="end" sideOffset={10}>
          <Menu.Label>Switch demo account</Menu.Label>
          {team.map((m) => (
            <Menu.Item key={m.id} onSelect={() => onSwitch(m.id)}>
              <Avatar member={m} />
              {m.name}
              {m.id === me.id && <Check className="ml-auto text-blue-600" size={17} />}
            </Menu.Item>
          ))}
          <Menu.Separator />
          <p>These accounts share a demo workspace on this browser.</p>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

export function Modal({
  title,
  description,
  children,
  close,
}: {
  title: string
  description: string
  children: ReactNode
  close: () => void
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="modal">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <Dialog.Close aria-label="Close" className="icon close">
            <X size={19} />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
