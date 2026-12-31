import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { ChevronUp, ChevronDown, RefreshCw, Search } from 'lucide-react';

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

const Feedback = ({ twitchUser, twitchToken, twitchClientId, apiUrl }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sortBy, setSortBy] = useState('top'); // 'top' | 'new' | 'mine'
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
                    </div>
                    <h3 className="fb-post-title">{item.title}</h3>
                    <p className="fb-post-msg">{item.message}</p>
                    {item.admin_note && (
                      <div className="fb-admin-note">
                        <strong>Admin note:</strong> {item.admin_note}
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

        <aside className="fb-form-card">
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.08rem', color: 'var(--text-main)' }}>
            Submit Feedback
          </h3>
          {twitchUser && twitchToken ? (
            <>
              <p style={{ margin: '0 0 14px 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Posting as <strong style={{ color: 'var(--text-main)' }}>{twitchUser}</strong>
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

                <label className="fb-label">
                  Title <span className="fb-char-count">{title.length}/120</span>
                  <input
                    type="text"
                    className="fb-input"
                    maxLength={120}
                    placeholder="Short summary of your idea or bug..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </label>

                <label className="fb-label">
                  Details <span className="fb-char-count">{message.length}/1500</span>
                  <textarea
                    className="fb-input fb-textarea"
                    maxLength={1500}
                    rows={4}
                    placeholder="Explain what you'd like added, changed, or fixed..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </label>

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
                Log in with Twitch to submit feedback or upvote posts on the board.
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
