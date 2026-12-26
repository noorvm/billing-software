import { useMemo, useState } from 'react'
import { useBilling } from '../context/useBilling'
import { SearchIcon } from './Icons'

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function getRoleBadgeClass(role) {
  if (role === 'Admin') return 'badge-green'
  if (role === 'Accountant') return 'badge-amber'
  return 'badge-blue'
}

export default function Messages() {
  const { messages, branches, users, sendMessage } = useBilling()

  const [activeAccountId, setActiveAccountId] = useState('admin')
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [composeBranch, setComposeBranch] = useState(branches[0]?.name || 'Kochi Branch')
  const [search, setSearch] = useState('')
  const [draftText, setDraftText] = useState('')
  const [notice, setNotice] = useState('')

  const activeUser = useMemo(() => {
    if (activeAccountId === 'admin') {
      return {
        id: 'admin',
        name: 'Admin',
        role: 'Admin',
        branch: 'all',
        avatarColor: '#132622',
        photoUrl: '',
      }
    }
    return (
      users.find((u) => u.id === activeAccountId) || {
        id: 'admin',
        name: 'Admin',
        role: 'Admin',
        branch: 'all',
        avatarColor: '#132622',
        photoUrl: '',
      }
    )
  }, [activeAccountId, users])

  const isAdmin = activeUser.role === 'Admin'

  // Admin can view all branches; Staff and Accountant can only see their assigned branch.
  const visibleBranches = useMemo(() => {
    if (isAdmin) return branches
    return branches.filter((b) => b.name === activeUser.branch)
  }, [isAdmin, branches, activeUser.branch])

  const effectiveSelectedBranch = isAdmin ? selectedBranch : activeUser.branch

  const scopedMessages = useMemo(() => {
    if (isAdmin) {
      if (effectiveSelectedBranch === 'all') return messages
      return messages.filter((m) => m.branch === effectiveSelectedBranch)
    }
    return messages.filter((m) => m.branch === activeUser.branch)
  }, [isAdmin, messages, effectiveSelectedBranch, activeUser.branch])

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return scopedMessages
    return scopedMessages.filter(
      (m) =>
        m.senderName.toLowerCase().includes(q) ||
        m.senderRole.toLowerCase().includes(q) ||
        m.branch.toLowerCase().includes(q) ||
        m.text.toLowerCase().includes(q),
    )
  }, [scopedMessages, search])

  const channelSummaries = useMemo(() => {
    return visibleBranches.map((branch) => {
      const branchMsgs = messages.filter((m) => m.branch === branch.name)
      const latest = branchMsgs[branchMsgs.length - 1]
      return {
        ...branch,
        count: branchMsgs.length,
        latestText: latest?.text || 'No messages yet',
        latestTime: latest ? `${latest.date} • ${latest.time}` : '',
      }
    })
  }, [visibleBranches, messages])

  const targetBranchForSend = isAdmin
    ? effectiveSelectedBranch === 'all'
      ? composeBranch
      : effectiveSelectedBranch
    : activeUser.branch

  const handleAccountChange = (nextId) => {
    setActiveAccountId(nextId)
    if (nextId === 'admin') {
      setSelectedBranch('all')
    } else {
      const user = users.find((u) => u.id === nextId)
      if (user) {
        setSelectedBranch(user.branch)
      }
    }
  }

  const handleSend = (e) => {
    e.preventDefault()
    if (!draftText.trim() || !targetBranchForSend) return
    sendMessage({
      branch: targetBranchForSend,
      senderName: activeUser.name,
      senderRole: activeUser.role,
      avatarColor: activeUser.avatarColor,
      text: draftText,
    })
    setDraftText('')
    setNotice(`Message sent to ${targetBranchForSend} as ${activeUser.name} (${activeUser.role}).`)
  }

  const getSenderPhoto = (senderName) => {
    const matched = users.find((u) => u.name.toLowerCase() === senderName.toLowerCase())
    return matched?.photoUrl || ''
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="page-kicker">ADMIN /</div>
          <h1 className="page-title">Messages</h1>
        </div>

        <div className="header-actions">
          <div className="search-wrap">
            <span className="search-icon">
              <SearchIcon size={15} />
            </span>
            <input
              type="text"
              className="search-box"
              placeholder="Search messages, sender..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Switch active account view"
            className="select-pill"
            value={activeUser.id}
            onChange={(e) => handleAccountChange(e.target.value)}
          >
            <option value="admin">Admin (All Branches)</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.role} — {user.branch})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!isAdmin && (
        <div className="notice-banner" style={{ background: 'var(--amber-bg)', borderColor: 'var(--amber-border)', color: 'var(--amber-text)' }}>
          <span>
            Branch-scoped view: <strong>{activeUser.name}</strong> ({activeUser.role}) can only view
            and send messages for <strong>{activeUser.branch}</strong>.
          </span>
        </div>
      )}

      {notice && (
        <div className="notice-banner">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '2px 8px', fontSize: 12 }}
            onClick={() => setNotice('')}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid-sidebar-split" style={{ alignItems: 'start' }}>
        {/* Branch Channels List */}
        <div className="card">
          <h2 className="card-title" style={{ fontSize: 15 }}>
            {isAdmin ? 'Branch Channels (All Branches)' : 'Your Branch Channel'}
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setSelectedBranch('all')}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border:
                    effectiveSelectedBranch === 'all'
                      ? '1px solid var(--brand-primary)'
                      : '1px solid var(--border-subtle)',
                  background: effectiveSelectedBranch === 'all' ? 'var(--brand-primary-soft)' : 'var(--card-bg)',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 4,
                  }}
                >
                  <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>All Branches</strong>
                  <span className="badge badge-blue">{messages.length} msgs</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Combined Admin, Staff &amp; Accountant feed across every branch
                </div>
              </button>
            )}

            {channelSummaries.map((branch) => {
              const isSelected = effectiveSelectedBranch === branch.name
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => isAdmin && setSelectedBranch(branch.name)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: isSelected ? '1px solid var(--brand-primary)' : '1px solid var(--border-subtle)',
                    background: isSelected ? 'var(--brand-primary-soft)' : 'var(--card-bg)',
                    cursor: isAdmin ? 'pointer' : 'default',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 4,
                    }}
                  >
                    <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>{branch.name}</strong>
                    <span className="badge badge-green">{branch.count} msgs</span>
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {branch.latestText}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Message Feed & Composer */}
        <div className="card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              paddingBottom: 12,
              marginBottom: 14,
              borderBottom: '1px solid var(--border-subtle)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h2 className="card-title" style={{ fontSize: 15, margin: '0 0 2px' }}>
                {effectiveSelectedBranch === 'all'
                  ? 'All Branch Messages'
                  : `${effectiveSelectedBranch} Messages`}
              </h2>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Admin, Staff &amp; Accountant Communication
              </div>
            </div>

            <span className={`badge ${getRoleBadgeClass(activeUser.role)}`}>
              Sending as {activeUser.name} ({activeUser.role})
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              maxHeight: 380,
              overflowY: 'auto',
              marginBottom: 16,
              paddingRight: 4,
            }}
          >
            {filteredMessages.map((msg) => {
              const isFromAdmin = msg.senderRole === 'Admin'
              const senderPhoto = getSenderPhoto(msg.senderName)
              return (
                <div
                  key={msg.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: isFromAdmin ? '1px solid var(--brand-primary-border)' : '1px solid var(--border-subtle)',
                    background: isFromAdmin ? 'var(--brand-primary-soft)' : 'var(--surface-hover)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginBottom: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {senderPhoto ? (
                        <img
                          src={senderPhoto}
                          alt={msg.senderName}
                          className="avatar"
                          style={{ width: 28, height: 28, objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          className="avatar"
                          style={{
                            width: 28,
                            height: 28,
                            fontSize: 11,
                            backgroundColor: msg.avatarColor,
                          }}
                        >
                          {getInitials(msg.senderName)}
                        </div>
                      )}
                      <strong style={{ fontSize: 13 }}>{msg.senderName}</strong>
                      <span className={`badge ${getRoleBadgeClass(msg.senderRole)}`}>
                        {msg.senderRole}
                      </span>
                      <span
                        style={{
                          fontSize: 11.5,
                          color: 'var(--text-secondary)',
                          background: 'var(--card-bg)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 4,
                          padding: '1px 6px',
                        }}
                      >
                        {msg.branch}
                      </span>
                    </div>

                    <span className="tabular-nums" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {msg.date} • {msg.time}
                    </span>
                  </div>

                  <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.45 }}>
                    {msg.text}
                  </div>
                </div>
              )
            })}

            {filteredMessages.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '18px 0' }}>
                No messages found for this view.
              </p>
            )}
          </div>

          <form
            onSubmit={handleSend}
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {isAdmin && effectiveSelectedBranch === 'all' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <label
                  htmlFor="msg-target-branch"
                  style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}
                >
                  Send to Branch:
                </label>
                <select
                  id="msg-target-branch"
                  className="select-pill"
                  value={composeBranch}
                  onChange={(e) => setComposeBranch(e.target.value)}
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.name}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <textarea
                aria-label="Message text"
                rows={2}
                className="form-input"
                style={{ flex: 1, minWidth: 220, resize: 'vertical' }}
                placeholder={`Write a message to ${targetBranchForSend}...`}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary">
                Send Message
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
