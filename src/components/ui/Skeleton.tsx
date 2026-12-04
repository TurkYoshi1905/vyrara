export function MessageListSkeleton() {
  const rows = [
    { nameW: 112, lines: ['74%', '46%'] },
    { nameW: 88, lines: ['58%'] },
    { nameW: 136, lines: ['82%', '62%'] },
    { nameW: 96, lines: ['44%'] },
    { nameW: 120, lines: ['68%', '35%'] },
  ]

  return (
    <div className="skeleton-messages" aria-busy="true" aria-label="Mesajlar yükleniyor">
      {rows.map((row, idx) => (
        <div key={idx} className="skeleton-msg">
          <span className="sk sk--circle skeleton-msg__av" />
          <div className="skeleton-msg__body">
            <div className="skeleton-msg__meta">
              <span className="sk sk--line" style={{ width: row.nameW, height: 12 }} />
              <span className="sk sk--line" style={{ width: 92, height: 10 }} />
            </div>
            {row.lines.map((w, lIdx) => (
              <span key={lIdx} className="sk sk--line" style={{ width: w, height: 12 }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function FriendListSkeleton() {
  return (
    <div className="skeleton-friends" aria-busy="true" aria-label="Arkadaşlar yükleniyor">
      {[124, 96, 140, 108, 118].map((w, idx) => (
        <div key={idx} className="skeleton-friend">
          <span className="sk sk--circle skeleton-friend__av" />
          <div className="skeleton-friend__lines">
            <span className="sk sk--line" style={{ width: w, height: 12 }} />
            <span className="sk sk--line" style={{ width: Math.round(w * 0.65), height: 10 }} />
          </div>
        </div>
      ))}
    </div>
  )
}
