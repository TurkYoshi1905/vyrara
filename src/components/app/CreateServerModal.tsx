import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Overlay } from '@/components/ui/Overlay'
import { useAuth } from '@/context/auth-context'
import { useI18n } from '@/hooks/useI18n'
import { errorMessage } from '@/lib/error-message'
import { ServerLimitModal } from '@/components/app/ServerLimitModal'
import { getInviteServer, joinServer, redeemInvite } from '@/lib/social'
import { SERVER_MEMBER_LIMIT, getMyServerCount, importServerTemplate } from '@/lib/workspace'
import type { ImportServerTemplateResult } from '@/lib/workspace'
import {
  fetchDiscordTemplate,
  parseTemplateCode,
  parseTemplateJson,
} from '@/lib/discord-template'
import type { ParsedTemplate } from '@/lib/discord-template'

interface CreateServerModalProps {
  open: boolean
  onClose: () => void
  onCreate: (name: string) => Promise<void>
  onJoined?: (serverId: string) => Promise<void> | void
  onImported?: (result: ImportServerTemplateResult) => Promise<void> | void
}

function parseInviteCode(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const match = trimmed.match(/\/invite\/([a-zA-Z0-9_-]+)/)
  if (match?.[1]) return match[1]
  return trimmed.replace(/^\/+|\/+$/g, '')
}

export function CreateServerModal({
  open,
  onClose,
  onCreate,
  onJoined,
  onImported,
}: CreateServerModalProps) {
  const { t } = useI18n()
  const { user } = useAuth()
  const [mode, setMode] = useState<'create' | 'join' | 'import'>('create')
  const [name, setName] = useState('')
  const [inviteInput, setInviteInput] = useState('')
  const [templateInput, setTemplateInput] = useState('')
  const [jsonInput, setJsonInput] = useState('')
  const [parsed, setParsed] = useState<ParsedTemplate | null>(null)
  const [serverName, setServerName] = useState('')
  const [fetchBusy, setFetchBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [limitOpen, setLimitOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    setMode('create')
    setName('')
    setInviteInput('')
    setTemplateInput('')
    setJsonInput('')
    setParsed(null)
    setError(null)
  }, [open])

  function applyParsed(next: ParsedTemplate) {
    if (next.channels.length === 0) {
      setError(t('createServer.importEmpty'))
      return
    }
    setParsed(next)
    setServerName(next.name)
    setError(null)
  }

  async function handleFetchTemplate() {
    setError(null)
    const code = parseTemplateCode(templateInput)
    if (!code) {
      setError(t('createServer.importInvalidCode'))
      return
    }
    setFetchBusy(true)
    try {
      const next = await fetchDiscordTemplate(code)
      applyParsed(next)
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : ''
      setError(
        message === 'vyrara.templateNotFound'
          ? t('createServer.importNotFound')
          : t('createServer.importFailed'),
      )
    } finally {
      setFetchBusy(false)
    }
  }

  function handleParseJson() {
    setError(null)
    try {
      const value = JSON.parse(jsonInput) as unknown
      const next = parseTemplateJson(value)
      if (!next) {
        setError(t('createServer.importFailed'))
        return
      }
      applyParsed(next)
    } catch {
      setError(t('createServer.importFailed'))
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (user && (await getMyServerCount(user.id)) >= SERVER_MEMBER_LIMIT) {
        setLimitOpen(true)
        setBusy(false)
        return
      }
      if (mode === 'create') {
        await onCreate(name)
        setName('')
        onClose()
        return
      }
      if (mode === 'import') {
        if (!parsed || !user) throw new Error(t('createServer.importFailed'))
        const result = await importServerTemplate(user.id, {
          name: serverName,
          description: parsed.description,
          categories: parsed.categories,
          channels: parsed.channels,
        })
        await onImported?.(result)
        onClose()
        return
      }

      if (!user) throw new Error(t('createServer.needLogin'))
      const code = parseInviteCode(inviteInput)
      if (code.length < 4) {
        throw new Error(t('createServer.invalidCodeInput'))
      }
      const serverId = await getInviteServer(code)
      if (!serverId) {
        throw new Error(t('createServer.invalidCode'))
      }
      const redeemed = await redeemInvite(code)
      if (!redeemed) {
        throw new Error(t('createServer.invalidCode'))
      }
      await joinServer(serverId, user.id, redeemed.temporary_until)
      await onJoined?.(serverId)
      setInviteInput('')
      onClose()
    } catch (cause) {
      setError(
        errorMessage(
          cause,
          mode === 'create'
            ? t('createServer.createFailed')
            : mode === 'import'
              ? t('createServer.importFailed')
              : t('invitePage.joinFailed'),
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
    <Overlay open={open} onClose={onClose} labelledBy="create-server-title" className="small-modal">
      <header className="modal-head">
        <div>
          <span className="auth-eyebrow">
            {mode === 'create'
              ? t('createServer.eyebrowNew')
              : mode === 'import'
                ? t('createServer.tabImport')
                : t('createServer.eyebrowJoin')}
          </span>
          <h2 id="create-server-title">
            {mode === 'create'
              ? t('createServer.titleCreate')
              : mode === 'import'
                ? t('createServer.importTitle')
                : t('createServer.titleJoin')}
          </h2>
        </div>
        <button className="modal-close" type="button" onClick={onClose} aria-label={t('common.close')}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>

      <div className="create-tab-row">
        <button
          className={mode === 'create' ? 'is-active' : ''}
          type="button"
          onClick={() => {
            setMode('create')
            setError(null)
          }}
        >
          <i className="fa-solid fa-plus" aria-hidden="true" /> {t('createServer.tabCreate')}
        </button>
        <button
          className={mode === 'join' ? 'is-active' : ''}
          type="button"
          onClick={() => {
            setMode('join')
            setError(null)
          }}
        >
          <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />{' '}
          {t('createServer.tabJoin')}
        </button>
        <button
          className={mode === 'import' ? 'is-active' : ''}
          type="button"
          onClick={() => {
            setMode('import')
            setError(null)
          }}
        >
          <i className="fa-brands fa-discord" aria-hidden="true" /> {t('createServer.tabImport')}
        </button>
      </div>

      <form className="modal-body" onSubmit={handleSubmit}>
        <p className="modal-lead">
          {mode === 'create'
            ? t('createServer.leadCreate')
            : mode === 'import'
              ? t('createServer.importLead')
              : t('createServer.leadJoin')}
        </p>

        {error && (
          <div className="auth-error" role="alert">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'create' ? (
          <label className="field">
            <span className="field__label">{t('createServer.serverName')}</span>
            <span className="field__control">
              <i className="fa-regular fa-comments" aria-hidden="true" />
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t('createServer.namePlaceholder')}
                minLength={2}
                maxLength={80}
                required
                autoFocus
              />
            </span>
          </label>
        ) : mode === 'join' ? (
          <label className="field">
            <span className="field__label">{t('createServer.inviteLabel')}</span>
            <span className="field__control">
              <i className="fa-solid fa-link" aria-hidden="true" />
              <input
                type="text"
                value={inviteInput}
                onChange={(event) => setInviteInput(event.target.value)}
                placeholder="https://vyrara.vercel.app/invite/ABC123XYZ0"
                required
                autoFocus
              />
            </span>
            <span className="field__hint">{t('createServer.inviteHint')}</span>
          </label>
        ) : (
          <div className="discord-import">
            {!parsed ? (
              <>
                <label className="field">
                  <span className="field__label">{t('createServer.importLabel')}</span>
                  <span className="field__control">
                    <i className="fa-brands fa-discord" aria-hidden="true" />
                    <input
                      type="text"
                      value={templateInput}
                      onChange={(event) => setTemplateInput(event.target.value)}
                      placeholder="discord.new/…"
                      autoFocus
                    />
                  </span>
                  <span className="field__hint">{t('createServer.importHint')}</span>
                </label>
                <button
                  className="btn btn--ghost"
                  type="button"
                  disabled={fetchBusy}
                  onClick={() => void handleFetchTemplate()}
                >
                  {t('createServer.importFetch')}
                </button>
                <label className="field">
                  <span className="field__label">{t('createServer.importJsonLabel')}</span>
                  <textarea
                    className="discord-import__json"
                    value={jsonInput}
                    onChange={(event) => setJsonInput(event.target.value)}
                    rows={4}
                  />
                  <span className="field__hint">{t('createServer.importJsonHint')}</span>
                </label>
                <button
                  className="btn btn--ghost"
                  type="button"
                  disabled={!jsonInput.trim()}
                  onClick={handleParseJson}
                >
                  {t('createServer.importFetch')}
                </button>
              </>
            ) : (
              <>
                <label className="field">
                  <span className="field__label">{t('createServer.serverName')}</span>
                  <span className="field__control">
                    <input
                      type="text"
                      value={serverName}
                      onChange={(event) => setServerName(event.target.value)}
                      minLength={2}
                      maxLength={80}
                    />
                  </span>
                </label>
                <p className="field__hint">
                  {t('createServer.importSummary')
                    .replace('{categories}', String(parsed.categories.length))
                    .replace('{channels}', String(parsed.channels.length))}
                </p>
                {parsed.skipped.length > 0 && (
                  <p className="field__hint">
                    {t('createServer.importSkipped').replace('{names}', parsed.skipped.join(', '))}
                  </p>
                )}
                <div className="discord-import__list">
                  {parsed.categories.map((cat, catIndex) => (
                    <div key={cat.key} className="discord-import__group">
                      <input
                        className="discord-import__name"
                        value={cat.name}
                        maxLength={40}
                        onChange={(event) =>
                          setParsed((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  categories: prev.categories.map((item, idx) =>
                                    idx === catIndex ? { ...item, name: event.target.value } : item,
                                  ),
                                }
                              : prev,
                          )
                        }
                      />
                      {parsed.channels
                        .filter((ch) => ch.category_key === cat.key)
                        .map((ch) => (
                          <ImportChannelRow
                            key={`${ch.name}-${ch.position}`}
                            channel={ch}
                            onRename={(value) =>
                              setParsed((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      channels: prev.channels.map((item) =>
                                        item === ch ? { ...item, name: value } : item,
                                      ),
                                    }
                                  : prev,
                              )
                            }
                          />
                        ))}
                    </div>
                  ))}
                  {parsed.channels.some(
                    (ch) => !ch.category_key || !parsed.categories.some((c) => c.key === ch.category_key),
                  ) && (
                    <div className="discord-import__group">
                      <span className="discord-import__cat-label">
                        {t('createServer.importUncategorized')}
                      </span>
                      {parsed.channels
                        .filter(
                          (ch) =>
                            !ch.category_key ||
                            !parsed.categories.some((c) => c.key === ch.category_key),
                        )
                        .map((ch) => (
                          <ImportChannelRow
                            key={`${ch.name}-${ch.position}`}
                            channel={ch}
                            onRename={(value) =>
                              setParsed((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      channels: prev.channels.map((item) =>
                                        item === ch ? { ...item, name: value } : item,
                                      ),
                                    }
                                  : prev,
                              )
                            }
                          />
                        ))}
                    </div>
                  )}
                </div>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => setParsed(null)}
                >
                  {t('createServer.importBack')}
                </button>
              </>
            )}
          </div>
        )}

        <div className="modal-actions">
          <button className="btn btn--ghost" type="button" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </button>
          <button
            className="btn btn--primary"
            type="submit"
            disabled={busy || (mode === 'import' && !parsed)}
          >
            {busy ? (
              <>
                <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />{' '}
                {mode === 'join' ? t('invitePage.joining') : t('invite.creating')}
              </>
            ) : (
              <>
                {mode === 'create'
                  ? t('createServer.submitCreate')
                  : mode === 'import'
                    ? t('createServer.importSubmit')
                    : t('createServer.submitJoin')}{' '}
                <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </Overlay>
    <ServerLimitModal open={limitOpen} onClose={() => setLimitOpen(false)} />
    </>
  )
}

function ImportChannelRow({
  channel,
  onRename,
}: {
  channel: ParsedTemplate['channels'][number]
  onRename: (value: string) => void
}) {
  return (
    <label className="discord-import__row">
      <i
        className={channel.kind === 'voice' ? 'fa-solid fa-volume-high' : 'fa-solid fa-hashtag'}
        aria-hidden="true"
      />
      <input
        className="discord-import__name"
        value={channel.name}
        maxLength={60}
        onChange={(event) => onRename(event.target.value)}
      />
    </label>
  )
}
