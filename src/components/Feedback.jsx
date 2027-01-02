import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { ChevronUp, ChevronDown, RefreshCw, Search, Smile } from 'lucide-react';

const CATEGORY_OPTIONS = [
  { value: 'feature', label: 'Feature' },
  { value: 'bug', label: 'Bug' },
  { value: 'balance', label: 'Balance' },
  { value: 'general', label: 'General' },
];

const STATUS_LABELS = {
  open: 'Open',
  reviewed: 'Reviewed',
  planned: 'Planned',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

const formatRelativeTime = (ts) => {
  if (!ts) return '';
  const parsed = typeof ts === 'string' && !ts.endsWith('Z') && !ts.includes('+')
    ? new Date(ts.replace(' ', 'T') + 'Z')
    : new Date(ts);
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000));
  if (isNaN(diffSec)) return '';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const TIP_GAP = 8;

const InlineEmote = ({ name, url }) => {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef(null);
  const tipRef = useRef(null);

  // Place the tooltip above the emote, kept inside the viewport
  useLayoutEffect(() => {
    const img = imgRef.current;
    const tip = tipRef.current;
    if (!open || !img || !tip) return;
    const anchor = img.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const center = anchor.left + anchor.width / 2;
    const maxLeft = document.documentElement.clientWidth - width - TIP_GAP;
    const left = Math.max(TIP_GAP, Math.min(center - width / 2, maxLeft));
    const below = anchor.top - height - TIP_GAP < TIP_GAP;
    tip.style.left = `${left}px`;
    tip.style.top = `${below ? anchor.bottom + TIP_GAP : anchor.top - height - TIP_GAP}px`;
    tip.style.setProperty('--tip-arrow-x', `${center - left}px`);
    tip.classList.toggle('below', below);
  }, [open, name]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const closeOnOutsidePress = (e) => {
      if (e.target !== imgRef.current) close();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      document.removeEventListener('pointerdown', closeOnOutsidePress);
    };
  }, [open]);

  if (failed) return <span>{name}</span>;

  return (
    <>
      <img
        ref={imgRef}
        src={url}
        alt={name}
        loading="lazy"
        className="fb-inline-emote"
        onError={() => setFailed(true)}
        onPointerEnter={(e) => e.pointerType !== 'touch' && setOpen(true)}
        onPointerLeave={(e) => e.pointerType !== 'touch' && setOpen(false)}
        onClick={() => setOpen(true)}
      />
      {open && createPortal(
        <div ref={tipRef} className="fb-emote-tip" aria-hidden="true">{name}</div>,
        document.body
      )}
    </>
  );
};

const Feedback = ({ twitchUser, twitchToken, twitchClientId, apiUrl }) => {
  const [items, setItems] = useState([]);
  const [postEmotes, setPostEmotes] = useState({});
  const [emoteCatalog, setEmoteCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sortBy, setSortBy] = useState('top');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [category, setCategory] = useState('feature');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formNotice, setFormNotice] = useState({ text: '', type: '' });
  const [votingId, setVotingId] = useState(null);

  // Emote picker state
  const [pickerTarget, setPickerTarget] = useState(null); // 'title' | 'message' | null
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerProvider, setPickerProvider] = useState('all'); // 'all' | '7tv' | 'twitch' | 'other'
  const pickerWrapRef = useRef(null);
  const titleInputRef = useRef(null);
  const msgInputRef = useRef(null);

  // :emote autocomplete state
  const [acState, setAcState] = useState({
    field: null, // 'title' | 'message' | null
    query: '',
    start: 0,
    end: 0,
    index: 0,
  });

  const fetchFeedback = useCallback(async () => {
    if (!apiUrl) return;
    setLoading(true);
    setError('');
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const headers = twitchToken ? { Authorization: `Bearer ${twitchToken}` } : {};
      const res = await axios.get(`${cleanUrl}/api/feedback`, { headers });
      if (res.data && res.data.success) {
        setItems(res.data.items || []);
        setPostEmotes(res.data.emotes || {});
      } else {
        setError('Could not load feedback.');
      }
    } catch (err) {
      setError('Could not connect to feedback service.');
    } finally {
      setLoading(false);
    }
  }, [apiUrl, twitchToken]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  useEffect(() => {
    if (!apiUrl) return;
    const cleanUrl = apiUrl.replace(/\/$/, '');
    axios
      .get(`${cleanUrl}/api/dashboard/emotes`)
      .then((res) => {
        if (res.data && res.data.success && Array.isArray(res.data.emotes)) {
          setEmoteCatalog(res.data.emotes);
        }
      })
      .catch(() => {});
  }, [apiUrl]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (pickerWrapRef.current && !pickerWrapRef.current.contains(e.target)) {
        setPickerTarget(null);
      }
    };
    if (pickerTarget) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [pickerTarget]);

  const combinedEmoteMap = useMemo(() => {
    const map = { ...postEmotes };
    for (const e of emoteCatalog) {
      if (e && e.name && e.url && !map[e.name]) {
        map[e.name] = e.url;
      }
    }
    return map;
  }, [postEmotes, emoteCatalog]);

  const renderTextWithEmotes = useCallback(
    (text) => {
      if (!text) return null;
      if (!combinedEmoteMap || Object.keys(combinedEmoteMap).length === 0) return text;
      const parts = String(text).split(/(\s+)/);
      return parts.map((part, idx) => {
        if (!part || /^\s+$/.test(part)) return part;
        let prefix = '';
        let core = part;
        let suffix = '';
        let url = combinedEmoteMap[part];
        if (!url) {
          const match = part.match(/^([^A-Za-z0-9_]*)([A-Za-z0-9_]+)([^A-Za-z0-9_]*)$/);
          if (match && combinedEmoteMap[match[2]]) {
            prefix = match[1];
            core = match[2];
            suffix = match[3];
            url = combinedEmoteMap[core];
          }
        }
        if (!url) return part;
        return (
          <React.Fragment key={idx}>
            {prefix}
            <InlineEmote key={url} name={core} url={url} />
            {suffix}
          </React.Fragment>
        );
      });
    },
    [combinedEmoteMap]
  );

  const acMatches = useMemo(() => {
    if (!acState.field || acState.query.length < 2) return [];
    const q = acState.query.toLowerCase();
    const starts = [];
    const contains = [];
    for (const e of emoteCatalog) {
      const lower = (e.name || '').toLowerCase();
      if (lower.startsWith(q)) starts.push(e);
      else if (lower.includes(q)) contains.push(e);
      if (starts.length >= 10 && contains.length >= 10) break;
    }
    return [...starts, ...contains].slice(0, 8);
  }, [acState.field, acState.query, emoteCatalog]);

  const pickerMatches = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const list = emoteCatalog.filter((e) => {
      if (pickerProvider === '7tv' && e.provider !== '7tv') return false;
      if (pickerProvider === 'twitch' && e.provider !== 'twitch') return false;
      if (pickerProvider === 'other' && e.provider !== 'bttv' && e.provider !== 'ffz') return false;
      if (q && !(e.name || '').toLowerCase().includes(q)) return false;
      return true;
    });
    return list.slice(0, 80);
  }, [emoteCatalog, pickerSearch, pickerProvider]);

  const detectColonAutocomplete = (field, value, cursorPos) => {
    const beforeCursor = value.slice(0, cursorPos);
    const match = beforeCursor.match(/(?:^|\s):([A-Za-z0-9_]{2,})$/);
    if (match) {
      const query = match[1];
      const start = cursorPos - query.length - 1; // include ':'
      setAcState({ field, query, start, end: cursorPos, index: 0 });
    } else if (acState.field === field) {
      setAcState({ field: null, query: '', start: 0, end: 0, index: 0 });
    }
  };

  const applyEmoteInsertion = (field, emoteName, replaceRange = null) => {
    const isTitle = field === 'title';
    const current = isTitle ? title : message;
    const maxLen = isTitle ? 120 : 1500;
    const inputEl = isTitle ? titleInputRef.current : msgInputRef.current;

    let start = current.length;
    let end = current.length;
    if (replaceRange) {
      start = replaceRange.start;
      end = replaceRange.end;
    } else if (inputEl && typeof inputEl.selectionStart === 'number') {
      start = inputEl.selectionStart;
      end = inputEl.selectionEnd;
    }

    const before = current.slice(0, start);
    const after = current.slice(end);
    const needsLeadSpace = before.length > 0 && !/\s$/.test(before);
    const insertText = `${needsLeadSpace ? ' ' : ''}${emoteName} `;
    const nextVal = (before + insertText + after).slice(0, maxLen);

    if (isTitle) setTitle(nextVal);
    else setMessage(nextVal);

    setAcState({ field: null, query: '', start: 0, end: 0, index: 0 });

    requestAnimationFrame(() => {
      if (inputEl) {
        inputEl.focus();
        const pos = Math.min(nextVal.length, before.length + insertText.length);
        inputEl.setSelectionRange(pos, pos);
      }
    });
  };

  const handleFieldKeyDown = (field, e) => {
    if (acState.field !== field || acMatches.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAcState((prev) => ({ ...prev, index: (prev.index + 1) % acMatches.length }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAcState((prev) => ({ ...prev, index: (prev.index - 1 + acMatches.length) % acMatches.length }));
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const chosen = acMatches[acState.index] || acMatches[0];
      if (chosen) {
        applyEmoteInsertion(field, chosen.name, { start: acState.start, end: acState.end });
      }
    } else if (e.key === 'Escape') {
      setAcState({ field: null, query: '', start: 0, end: 0, index: 0 });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!twitchToken) return;
    const cleanTitle = title.trim();
    const cleanMsg = message.trim();
    if (!cleanTitle || !cleanMsg) {
      setFormNotice({ text: 'Please fill in both title and details.', type: 'error' });
      return;
    }
    setSubmitting(true);
    setFormNotice({ text: '', type: '' });
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await axios.post(`${cleanUrl}/api/feedback`, {
        token: twitchToken,
        category,
        title: cleanTitle,
        message: cleanMsg,
        is_anonymous: isAnonymous,
      });
      if (res.data && res.data.success && res.data.item) {
        setItems((prev) => [res.data.item, ...prev]);
        setTitle('');
        setMessage('');
        setIsAnonymous(false);
        setPickerTarget(null);
        setFormNotice({ text: 'Feedback posted.', type: 'success' });
      } else {
        setFormNotice({ text: res.data?.error || 'Failed to submit feedback.', type: 'error' });
      }
    } catch (err) {
      setFormNotice({
        text: err.response?.data?.error || 'Failed to submit feedback.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (id, voteDir) => {
    if (!twitchToken) {
      setFormNotice({ text: 'Log in with Twitch to vote on feedback.', type: 'error' });
      return;
    }
    if (votingId === id) return;
    setVotingId(id);
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await axios.post(`${cleanUrl}/api/feedback/${id}/vote`, {
        token: twitchToken,
        vote: voteDir,
      });
      if (res.data && res.data.success) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  score: res.data.score,
                  upvotes: res.data.upvotes,
                  downvotes: res.data.downvotes,
                  user_vote: res.data.user_vote,
                  has_voted: res.data.has_voted,
                }
              : item
          )
        );
      }
    } catch (err) {
      setFormNotice({
        text: err.response?.data?.error || 'Could not update vote.',
        type: 'error',
      });
    } finally {
      setVotingId(null);
    }
  };

  const filteredItems = items
    .filter((item) => {
      if (sortBy === 'mine' && !item.is_own) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hit =
          (item.title || '').toLowerCase().includes(q) ||
          (item.message || '').toLowerCase().includes(q) ||
          (item.author || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'new') {
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      const scoreA = a.score !== undefined ? a.score : (a.upvotes || 0);
      const scoreB = b.score !== undefined ? b.score : (b.upvotes || 0);
      return scoreB - scoreA || (b.id || 0) - (a.id || 0);
    });

  const oauthHref = twitchClientId
    ? `https://id.twitch.tv/oauth2/authorize?client_id=${twitchClientId}&redirect_uri=${encodeURIComponent(window.location.origin + '/')}&response_type=token&scope=&force_verify=false`
    : '#';

  const renderAutocompleteMenu = (field) => {
    if (acState.field !== field || acMatches.length === 0) return null;
    return (
      <div className="fb-ac-menu" role="listbox" aria-label="Emote suggestions">
        {acMatches.map((e, i) => (
          <button
            key={e.name}
            type="button"
            className={`fb-ac-item${i === acState.index ? ' active' : ''}`}
            onMouseDown={(ev) => {
              ev.preventDefault();
              applyEmoteInsertion(field, e.name, { start: acState.start, end: acState.end });
            }}
            onMouseEnter={() => setAcState((prev) => ({ ...prev, index: i }))}
          >
            <img src={e.url} alt={e.name} className="fb-ac-img" loading="lazy" />
            <span className="fb-ac-name">{e.name}</span>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="section">
      <div className="fb-split">
        <div className="fb-feed-col">
          <div className="fb-toolbar">
            <div className="fb-pills" role="tablist" aria-label="Sort feedback">
              <button
                type="button"
                className={`lb-pill${sortBy === 'top' ? ' active' : ''}`}
                onClick={() => setSortBy('top')}
              >
                Top
              </button>
              <button
                type="button"
                className={`lb-pill${sortBy === 'new' ? ' active' : ''}`}
                onClick={() => setSortBy('new')}
              >
                New
              </button>
              {twitchUser && (
                <button
                  type="button"
                  className={`lb-pill${sortBy === 'mine' ? ' active' : ''}`}
                  onClick={() => setSortBy('mine')}
                >
                  My Posts
                </button>
              )}
            </div>

            <div className="fb-filters">
              <div className="search-bar" style={{ width: '190px', margin: 0 }}>
                <Search size={15} />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <select
                className="profile-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <select
                className="profile-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <button
                type="button"
                className="refresh-btn"
                onClick={fetchFeedback}
                disabled={loading}
                title="Refresh feedback"
                style={{ padding: '8px 10px' }}
              >
                <RefreshCw size={15} className={loading ? 'spin' : ''} />
              </button>
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="fb-post-list">
            {loading && items.length === 0 ? (
              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton-box" style={{ width: '100%', height: '84px', borderRadius: '8px' }} />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No feedback posts match your filters yet.
              </div>
            ) : (
              filteredItems.map((item) => (
                <div key={item.id} className="fb-post">
                  <div className="fb-post-body">
                    <div className="fb-post-badges">
                      <span className={`fb-status fb-status-${item.status || 'open'}`}>
                        {STATUS_LABELS[item.status] || 'Open'}
                      </span>
                      <span className="fb-cat-tag">
                        {(CATEGORY_OPTIONS.find((c) => c.value === item.category) || { label: item.category }).label}
                      </span>
                      {item.is_own && item.is_anonymous && (
                        <span className="fb-own-tag">Your anonymous post</span>
                      )}
                      {item.points_awarded > 0 && (
                        <span className="fb-points-tag">+{item.points_awarded.toLocaleString()} pts earned</span>
                      )}
                    </div>
                    <h3 className="fb-post-title">{renderTextWithEmotes(item.title)}</h3>
                    <p className="fb-post-msg">{renderTextWithEmotes(item.message)}</p>
                    {item.admin_note && (
                      <div className="fb-admin-note">
                        <strong>Admin note:</strong> {renderTextWithEmotes(item.admin_note)}
                      </div>
                    )}
                    <div className="fb-post-meta">
                      <span>{item.author}</span>
                      {item.created_at && <span>· {formatRelativeTime(item.created_at)}</span>}
                    </div>
                  </div>
                  <div className="fb-vote-box">
                    <button
                      type="button"
                      className={`fb-vote-btn${item.user_vote === 1 ? ' voted-up' : ''}`}
                      onClick={() => handleVote(item.id, 1)}
                      disabled={votingId === item.id}
                      title={twitchToken ? (item.user_vote === 1 ? 'Remove upvote' : 'Upvote') : 'Log in with Twitch to vote'}
                      aria-label="Upvote"
                    >
                      <ChevronUp size={18} />
                    </button>
                    <span
                      className={`fb-vote-score${item.user_vote === 1 ? ' voted-up' : item.user_vote === -1 ? ' voted-down' : ''}`}
                      title={`${item.upvotes || 0} upvotes, ${item.downvotes || 0} downvotes`}
                    >
                      {item.score !== undefined ? item.score : (item.upvotes || 0)}
                    </span>
                    <button
                      type="button"
                      className={`fb-vote-btn${item.user_vote === -1 ? ' voted-down' : ''}`}
                      onClick={() => handleVote(item.id, -1)}
                      disabled={votingId === item.id}
                      title={twitchToken ? (item.user_vote === -1 ? 'Remove downvote' : 'Downvote') : 'Log in with Twitch to vote'}
                      aria-label="Downvote"
                    >
                      <ChevronDown size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <aside className="fb-form-card" ref={pickerWrapRef}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.08rem', color: 'var(--text-main)' }}>
            Submit Feedback
          </h3>
          <p className="fb-earn-note">
            <strong>Earn points:</strong> helpful ideas and bug reports can be rewarded with points by an admin.
          </p>
          {twitchUser && twitchToken ? (
            <>
              <p style={{ margin: '0 0 14px 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Posting as <strong style={{ color: 'var(--text-main)' }}>{twitchUser}</strong> · Type <code>:emote</code> to autocomplete
              </p>
              <form onSubmit={handleSubmit} className="fb-form">
                <label className="fb-label">
                  Category
                  <select
                    className="fb-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </label>

                <div className="fb-label">
                  <div className="fb-label-row">
                    <span>Title</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="fb-char-count">{title.length}/120</span>
                      {emoteCatalog.length > 0 && (
                        <button
                          type="button"
                          className={`fb-emote-trigger${pickerTarget === 'title' ? ' active' : ''}`}
                          onClick={() => setPickerTarget(pickerTarget === 'title' ? null : 'title')}
                          title="Insert emote into title"
                        >
                          <Smile size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      ref={titleInputRef}
                      type="text"
                      className="fb-input"
                      maxLength={120}
                      placeholder="Short summary of your idea or bug..."
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        detectColonAutocomplete('title', e.target.value, e.target.selectionStart || 0);
                      }}
                      onKeyDown={(e) => handleFieldKeyDown('title', e)}
                      onBlur={() => setTimeout(() => setAcState((prev) => (prev.field === 'title' ? { field: null, query: '', start: 0, end: 0, index: 0 } : prev)), 150)}
                      required
                    />
                    {renderAutocompleteMenu('title')}
                  </div>
                </div>

                <div className="fb-label">
                  <div className="fb-label-row">
                    <span>Details</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="fb-char-count">{message.length}/1500</span>
                      {emoteCatalog.length > 0 && (
                        <button
                          type="button"
                          className={`fb-emote-trigger${pickerTarget === 'message' ? ' active' : ''}`}
                          onClick={() => setPickerTarget(pickerTarget === 'message' ? null : 'message')}
                          title="Insert emote into details"
                        >
                          <Smile size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <textarea
                      ref={msgInputRef}
                      className="fb-input fb-textarea"
                      maxLength={1500}
                      rows={4}
                      placeholder="Explain what you'd like added, changed, or fixed..."
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        detectColonAutocomplete('message', e.target.value, e.target.selectionStart || 0);
                      }}
                      onKeyDown={(e) => handleFieldKeyDown('message', e)}
                      onBlur={() => setTimeout(() => setAcState((prev) => (prev.field === 'message' ? { field: null, query: '', start: 0, end: 0, index: 0 } : prev)), 150)}
                      required
                    />
                    {renderAutocompleteMenu('message')}
                  </div>
                </div>

                {pickerTarget && (
                  <div className="fb-emote-picker">
                    <div className="fb-emote-picker-head">
                      <input
                        type="text"
                        className="fb-input"
                        style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                        placeholder="Search for Emotes..."
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        autoFocus
                      />
                      <div className="fb-emote-provider-tabs">
                        {[
                          { id: 'all', label: 'All' },
                          { id: '7tv', label: '7TV' },
                          { id: 'twitch', label: 'Twitch' },
                          { id: 'other', label: 'BTTV/FFZ' },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            className={`fb-ep-tab${pickerProvider === tab.id ? ' active' : ''}`}
                            onClick={() => setPickerProvider(tab.id)}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="fb-emote-grid">
                      {pickerMatches.map((e) => (
                        <button
                          key={e.name}
                          type="button"
                          className="fb-emote-tile"
                          title={e.name}
                          onClick={() => applyEmoteInsertion(pickerTarget, e.name)}
                        >
                          <img src={e.url} alt={e.name} loading="lazy" />
                        </button>
                      ))}
                      {pickerMatches.length === 0 && (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '16px', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                          No emotes found.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <label className="fb-anon-row">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                  />
                  <span>Hide my name publicly</span>
                </label>

                {formNotice.text && (
                  <div className={`fb-notice ${formNotice.type === 'error' ? 'error' : 'success'}`}>
                    {formNotice.text}
                  </div>
                )}

                <button type="submit" className="fb-submit-btn" disabled={submitting}>
                  {submitting ? 'Posting...' : 'Post Feedback'}
                </button>
              </form>
            </>
          ) : (
            <div style={{ marginTop: '10px' }}>
              <p style={{ margin: '0 0 14px 0', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Log in with Twitch to submit feedback or vote on posts on the board.
              </p>
              <a
                href={oauthHref}
                onClick={() => {
                  try {
                    sessionStorage.setItem('twitchOAuthReturnPath', window.location.pathname);
                  } catch {}
                }}
                className="twitch-login-btn"
                style={{ width: '100%', justifyContent: 'center', boxSizing: 'border-box', opacity: twitchClientId ? 1 : 0.5 }}
              >
                <img src="/glitch_flat_purple.png" alt="Twitch Logo" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
                Login with Twitch
              </a>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default Feedback;
