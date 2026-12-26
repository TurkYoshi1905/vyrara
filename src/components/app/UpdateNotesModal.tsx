import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { UPDATE_NOTES } from '@/updates'
import { APP_VERSION, VERSION_LABEL } from '@/version'

function seenKey(version: string): string {
  return `vyrara.seen-update-notes.${version}`
}

function hasSeenNotes(version: string): boolean {
  try {
    return localStorage.getItem(seenKey(version)) === '1'
  } catch {
    return false
  }
}

function markNotesSeen(version: string) {
  try {
    localStorage.setItem(seenKey(version), '1')
  } catch {
    // Depolama kapalıysa modal bir sonraki açılışta tekrar görünür.
  }
}

/**
 * Sürüm güncelleme notları: Her sürümde bir kez, ekran ortasında, kaydırılabilir.
 * Kapatıldığında (buton, X, Escape, backdrop) bir daha gösterilmez.
 */
export function UpdateNotesModal() {
  const note =
    UPDATE_NOTES.find((entry) => entry.version === APP_VERSION) ?? UPDATE_NOTES[0] ?? null
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!note) return
    if (!hasSeenNotes(note.version)) {
      const timer = window.setTimeout(() => setOpen(true), 600)
      return () => window.clearTimeout(timer)
    }
  }, [note])

  if (!note) return null

  function close() {
    markNotesSeen(note!.version)
    setOpen(false)
  }

  return (
    <Overlay open={open} onClose={close} labelledBy="update-notes-title" className="small-modal update-notes-modal">
      <header className="modal-head update-notes__head">
        <div>
          <span className="auth-eyebrow">// GÜNCELLEME NOTLARI</span>
          <h2 id="update-notes-title">
            {VERSION_LABEL} yayınlandı
          </h2>
          <p className="update-notes__subtitle">{note.title}</p>
        </div>
        <button className="modal-close" type="button" onClick={close} aria-label="Kapat">
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="update-notes__body">
        <ul className="update-notes__list">
          {note.notes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="modal-actions update-notes__actions">
        <button className="btn btn--primary" type="button" onClick={close} autoFocus>
          <i className="fa-solid fa-check" aria-hidden="true" /> Anladım
        </button>
      </div>
    </Overlay>
  )
}
