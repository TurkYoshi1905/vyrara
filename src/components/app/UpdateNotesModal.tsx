import { useEffect, useState } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useI18n } from '@/hooks/useI18n'
import { UPDATE_NOTES, localizedUpdateNote } from '@/updates'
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
  const { t, language } = useI18n()
  const noteEntry =
    UPDATE_NOTES.find((entry) => entry.version === APP_VERSION) ?? UPDATE_NOTES[0] ?? null
  const note = noteEntry ? localizedUpdateNote(noteEntry, language) : null
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!noteEntry) return
    if (!hasSeenNotes(noteEntry.version)) {
      const timer = window.setTimeout(() => setOpen(true), 600)
      return () => window.clearTimeout(timer)
    }
  }, [noteEntry])

  if (!note || !noteEntry) return null

  function close() {
    markNotesSeen(noteEntry!.version)
    setOpen(false)
  }

  return (
    <Overlay open={open} onClose={close} labelledBy="update-notes-title" className="small-modal update-notes-modal">
      <header className="modal-head update-notes__head">
        <div>
          <span className="auth-eyebrow">{t('notes.eyebrow')}</span>
          <h2 id="update-notes-title">
            {t('notes.published').replace('{version}', VERSION_LABEL)}
          </h2>
          <p className="update-notes__subtitle">{note.title}</p>
        </div>
        <button className="modal-close" type="button" onClick={close} aria-label={t('common.close')}>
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
          <i className="fa-solid fa-check" aria-hidden="true" /> {t('serverLimit.action')}
        </button>
      </div>
    </Overlay>
  )
}
