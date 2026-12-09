import { useState } from 'react'
import { ResourceDialog } from './ResourceDialog'

type Props = { label: string; title: string; message: string; style?: React.CSSProperties }

// Botão que abre um popup informativo, no mesmo padrão do popup da estação meteorológica da Dashboard.
export function InfoDialogButton({ label, title, message, style }: Props) {
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" className="button primary" style={style} onClick={() => setOpen(true)}>{label}</button>
    {open && <ResourceDialog title={title} onClose={() => setOpen(false)} footer={<button type="button" className="button primary" onClick={() => setOpen(false)}>Entendi</button>}><p>{message}</p></ResourceDialog>}
  </>
}
