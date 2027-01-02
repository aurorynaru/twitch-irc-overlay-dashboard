import React from 'react';
import { Search } from 'lucide-react';

const CATEGORIES = [
  { id: 'level', label: 'Level', isEmote: false },
  { id: 'points', label: 'Points', isEmote: false },
  { id: 'duels', label: 'Duels', isEmote: false },
  { id: 'raffles', label: 'Raffles', isEmote: false },
  { id: 'gamble', label: 'Gamble', isEmote: false },
  { id: 'bets', label: 'Bets', isEmote: false },
  { id: 'chatwar', label: 'Chatwar', isEmote: false },
  { id: 'emoteUsage', label: 'Most Used Emotes', isEmote: true },
  { id: 'emotes', label: 'Chatwar Emotes', isEmote: true },
];

const Leaderboards = ({ userStats = [], emoteStats = [], emoteUsageStats = [], statsSort, setStatsSort, view, setView, onOpenUser }) => {
  // `view` lives in App so that Back from a user's page returns to the same spot
  const { category: activeCategory, searchTerm, emoteSearchTerm, pages } = view;

  const ITEMS_PER_PAGE = 10;

  const setActiveCategory = (category) => setView(prev => ({ ...prev, category }));

  // A new search sends the tables it filters back to page 1
  const handleSearchChange = (value, isEmote) => {
    setView(prev => ({
      ...prev,
      [isEmote ? 'emoteSearchTerm' : 'searchTerm']: value,
      pages: Object.fromEntries(
        CATEGORIES.map(c => [c.id, c.isEmote === isEmote ? 1 : prev.pages[c.id] || 1])
      ),
    }));
  };

  const handleSort = (table, key) => {
    setStatsSort(prev => {
      const current = prev[table];
      if (current.key === key) {
        return { ...prev, [table]: { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } };
      }
      return { ...prev, [table]: { key, dir: 'desc' } };
    });
  };

  const SortIndicator = ({ table, column }) => {
    const config = statsSort[table];
    if (config?.key === column) {
      return <span>{config.dir === 'asc' ? ' ▲' : ' ▼'}</span>;
    }
    return null;
  };

  const getSortedUnfiltered = (table, isEmotes = false, customSource = null) => {
    const sourceData = customSource || (isEmotes ? emoteStats : userStats) || [];
    const sortConfig = statsSort[table];
    const sorted = [...sourceData];
    if (sortConfig) {
      sorted.sort((a, b) => {
        const valA = a[sortConfig.key] || 0;
        const valB = b[sortConfig.key] || 0;
        if (valA < valB) return sortConfig.dir === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.dir === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sorted.map((item, index) => ({ ...item, _rank: index + 1 }));
  };

  const filterRanked = (ranked, isEmotes = false) => {
    const activeSearch = isEmotes ? emoteSearchTerm : searchTerm;
    if (!activeSearch) return ranked;
    const needle = activeSearch.toLowerCase();
    return ranked.filter(item => {
      const name = isEmotes ? item.emote : item.username;
      return name && name.toLowerCase().includes(needle);
    });
  };

  const levelRanked = getSortedUnfiltered('level');
  const pointsRanked = getSortedUnfiltered('points');
  const duelsRanked = getSortedUnfiltered('duels');
  const rafflesRanked = getSortedUnfiltered('raffles');
  const gambleRanked = getSortedUnfiltered('gamble');
  const betsRanked = getSortedUnfiltered('bets');
  const chatwarRanked = getSortedUnfiltered('chatwar');
  const emoteUsageRanked = getSortedUnfiltered('emoteUsage', true, emoteUsageStats);
  const emotesRanked = getSortedUnfiltered('emotes', true);

  const dataByCategory = {
    level: filterRanked(levelRanked, false),
    points: filterRanked(pointsRanked, false),
    duels: filterRanked(duelsRanked, false),
    raffles: filterRanked(rafflesRanked, false),
    gamble: filterRanked(gambleRanked, false),
    bets: filterRanked(betsRanked, false),
    chatwar: filterRanked(chatwarRanked, false),
    emoteUsage: filterRanked(emoteUsageRanked, true),
    emotes: filterRanked(emotesRanked, true),
  };

  const formatCompact = (n) => {
    const num = Number(n || 0);
    if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (Math.abs(num) >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
    return num.toLocaleString();
  };

  const summaryCards = [
    {
      id: 'level',
      title: 'Top Level',
      leader: levelRanked[0]?.username || '-',
      value: levelRanked[0] ? `Lvl ${levelRanked[0].level || 1}` : '-',
      color: 'var(--accent)',
    },
    {
      id: 'points',
      title: 'Top Points',
      leader: pointsRanked[0]?.username || '-',
      value: pointsRanked[0] ? `${formatCompact(pointsRanked[0].points)} pts` : '-',
      color: '#4ade80',
    },
    {
      id: 'duels',
      title: 'Top Duels',
      leader: duelsRanked[0]?.username || '-',
      value: duelsRanked[0] ? `+${formatCompact(duelsRanked[0].duels_points_won)} pts` : '-',
      color: '#4ade80',
    },
    {
      id: 'emoteUsage',
      title: 'Most Used Emote',
      leader: emoteUsageRanked[0]?.emote || '-',
      emoteUrl: emoteUsageRanked[0]?.url || null,
      value: emoteUsageRanked[0] ? `${formatCompact(emoteUsageRanked[0].usage_count)} uses` : '-',
      color: 'var(--accent)',
    },
    {
      id: 'raffles',
      title: 'Top Raffles',
      leader: rafflesRanked[0]?.username || '-',
      value: rafflesRanked[0] ? `+${formatCompact(rafflesRanked[0].raffles_points_won)} pts` : '-',
      color: '#fbbf24',
    },
  ];

  const activeMeta = CATEGORIES.find(c => c.id === activeCategory) || CATEGORIES[0];
  const activeData = dataByCategory[activeCategory] || [];
  const currentPage = pages[activeCategory] || 1;
  const maxPage = Math.max(1, Math.ceil(activeData.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, maxPage);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const visibleRows = activeData.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handlePageChange = (delta) => {
    setView(prev => ({
      ...prev,
      pages: {
        ...prev.pages,
        [activeCategory]: Math.min(maxPage, Math.max(1, (prev.pages[activeCategory] || 1) + delta)),
      },
    }));
  };

  const renderRankCell = (rank) => {
    if (rank === 1) return <span className="lb-medal lb-medal-1">1</span>;
    if (rank === 2) return <span className="lb-medal lb-medal-2">2</span>;
    if (rank === 3) return <span className="lb-medal lb-medal-3">3</span>;
    return <span style={{ color: 'var(--text-muted)', paddingLeft: '6px' }}>#{rank}</span>;
  };

  const renderUserLink = (username) => (
    <a
      href={`/users/${encodeURIComponent(username)}`}
      className="lb-user-link"
      onClick={(e) => {
        // Leave new-tab and new-window clicks to the browser
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onOpenUser(username);
      }}
    >
      {username}
    </a>
  );

  const renderEmoteCell = (e) => (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', maxWidth: '100%' }}>
      {e.url && (
        <img
          src={e.url}
          alt={e.emote}
          loading="lazy"
          onError={(ev) => { ev.currentTarget.style.display = 'none'; }}
          style={{ height: '28px', maxWidth: '72px', objectFit: 'contain', flexShrink: 0 }}
        />
      )}
      <span className="emote-name-scroll" title={e.emote}>{e.emote}</span>
    </div>
  );

  return (
    <div className="section">
      <div className="lb-top-row">
        <h2 style={{ margin: 0, border: 'none', padding: 0, fontSize: '1.4rem', cursor: 'default' }}>
          Leaderboards
        </h2>
        <div className="search-bar" style={{ width: '280px', margin: 0 }}>
          <Search size={16} />
          <input
            type="text"
            placeholder={activeMeta.isEmote ? 'Search by emote...' : 'Search by username...'}
            value={activeMeta.isEmote ? emoteSearchTerm : searchTerm}
            onChange={(e) => handleSearchChange(e.target.value, activeMeta.isEmote)}
          />
        </div>
      </div>

      <div className="lb-summary-grid">
        {summaryCards.map(card => (
          <button
            key={card.id}
            type="button"
            className={`lb-summary-card${activeCategory === card.id ? ' active' : ''}`}
            onClick={() => setActiveCategory(card.id)}
          >
            <div className="lb-cc-label">{card.title}</div>
            <div className="lb-cc-leader">
              {card.emoteUrl && (
                <img
                  src={card.emoteUrl}
                  alt={card.leader}
                  onError={(ev) => { ev.currentTarget.style.display = 'none'; }}
                  style={{ height: '18px', maxWidth: '32px', objectFit: 'contain', verticalAlign: 'middle', marginRight: '6px' }}
                />
              )}
              <span>#1 {card.leader}</span>
            </div>
            <div className="lb-cc-val" style={{ color: card.color }}>{card.value}</div>
          </button>
        ))}
      </div>

      <div className="lb-pill-row" role="tablist" aria-label="Leaderboard categories">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat.id}
            className={`lb-pill${activeCategory === cat.id ? ' active' : ''}`}
            onClick={() => setActiveCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="lb-table-card">
        <div style={{ overflowX: 'auto' }}>
          <table className="stats-table" style={{ marginTop: 0 }}>
            {activeCategory === 'level' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Username</th>
                    <th onClick={() => handleSort('level', 'level')}>Level <SortIndicator table="level" column="level" /></th>
                    <th onClick={() => handleSort('level', 'xp')} style={{ textAlign: 'right' }}>Total XP <SortIndicator table="level" column="xp" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(u => (
                    <tr key={u.username}>
                      <td>{renderRankCell(u._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderUserLink(u.username)}</td>
                      <td style={{ color: 'var(--accent)', fontWeight: 700 }}>{u.level || 1}</td>
                      <td style={{ textAlign: 'right' }}>{(u.xp || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'points' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Username</th>
                    <th onClick={() => handleSort('points', 'points')}>Points <SortIndicator table="points" column="points" /></th>
                    <th onClick={() => handleSort('points', 'level')} style={{ textAlign: 'right' }}>Level <SortIndicator table="points" column="level" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(u => (
                    <tr key={u.username}>
                      <td>{renderRankCell(u._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderUserLink(u.username)}</td>
                      <td style={{ color: '#4ade80', fontWeight: 700 }}>{(u.points || 0).toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>{u.level || 1}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'duels' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Username</th>
                    <th onClick={() => handleSort('duels', 'level')}>Level <SortIndicator table="duels" column="level" /></th>
                    <th onClick={() => handleSort('duels', 'duels_played')}>Played <SortIndicator table="duels" column="duels_played" /></th>
                    <th onClick={() => handleSort('duels', 'duels_won')}>Won <SortIndicator table="duels" column="duels_won" /></th>
                    <th onClick={() => handleSort('duels', 'duels_lost')}>Lost <SortIndicator table="duels" column="duels_lost" /></th>
                    <th onClick={() => handleSort('duels', 'duels_points_won')}>Pts Won <SortIndicator table="duels" column="duels_points_won" /></th>
                    <th onClick={() => handleSort('duels', 'duels_points_lost')}>Pts Lost <SortIndicator table="duels" column="duels_points_lost" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(u => (
                    <tr key={u.username}>
                      <td>{renderRankCell(u._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderUserLink(u.username)}</td>
                      <td style={{ color: 'var(--accent)' }}>{u.level || 1}</td>
                      <td>{u.duels_played}</td>
                      <td>{u.duels_won}</td>
                      <td>{u.duels_lost}</td>
                      <td style={{ color: '#4ade80' }}>+{(u.duels_points_won || 0).toLocaleString()}</td>
                      <td style={{ color: '#ef4444' }}>-{(u.duels_points_lost || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'raffles' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Username</th>
                    <th onClick={() => handleSort('raffles', 'level')}>Level <SortIndicator table="raffles" column="level" /></th>
                    <th onClick={() => handleSort('raffles', 'raffles_joined')}>Joined <SortIndicator table="raffles" column="raffles_joined" /></th>
                    <th onClick={() => handleSort('raffles', 'raffles_won')}>Won <SortIndicator table="raffles" column="raffles_won" /></th>
                    <th onClick={() => handleSort('raffles', 'raffles_points_won')} style={{ textAlign: 'right' }}>Pts Won <SortIndicator table="raffles" column="raffles_points_won" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(u => (
                    <tr key={u.username}>
                      <td>{renderRankCell(u._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderUserLink(u.username)}</td>
                      <td style={{ color: 'var(--accent)' }}>{u.level || 1}</td>
                      <td>{u.raffles_joined}</td>
                      <td>{u.raffles_won}</td>
                      <td style={{ color: '#4ade80', textAlign: 'right' }}>+{(u.raffles_points_won || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'gamble' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Username</th>
                    <th onClick={() => handleSort('gamble', 'level')}>Level <SortIndicator table="gamble" column="level" /></th>
                    <th onClick={() => handleSort('gamble', 'gamble_played')}>Played <SortIndicator table="gamble" column="gamble_played" /></th>
                    <th onClick={() => handleSort('gamble', 'gamble_won')}>Won <SortIndicator table="gamble" column="gamble_won" /></th>
                    <th onClick={() => handleSort('gamble', 'gamble_lost')}>Lost <SortIndicator table="gamble" column="gamble_lost" /></th>
                    <th onClick={() => handleSort('gamble', 'gamble_points_won')}>Pts Won <SortIndicator table="gamble" column="gamble_points_won" /></th>
                    <th onClick={() => handleSort('gamble', 'gamble_points_lost')}>Pts Lost <SortIndicator table="gamble" column="gamble_points_lost" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(u => (
                    <tr key={u.username}>
                      <td>{renderRankCell(u._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderUserLink(u.username)}</td>
                      <td style={{ color: 'var(--accent)' }}>{u.level || 1}</td>
                      <td>{u.gamble_played}</td>
                      <td>{u.gamble_won}</td>
                      <td>{u.gamble_lost}</td>
                      <td style={{ color: '#4ade80' }}>+{(u.gamble_points_won || 0).toLocaleString()}</td>
                      <td style={{ color: '#ef4444' }}>-{(u.gamble_points_lost || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'bets' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Username</th>
                    <th onClick={() => handleSort('bets', 'level')}>Level <SortIndicator table="bets" column="level" /></th>
                    <th onClick={() => handleSort('bets', 'bets_played')}>Played <SortIndicator table="bets" column="bets_played" /></th>
                    <th onClick={() => handleSort('bets', 'bets_won')}>Won <SortIndicator table="bets" column="bets_won" /></th>
                    <th onClick={() => handleSort('bets', 'bets_lost')}>Lost <SortIndicator table="bets" column="bets_lost" /></th>
                    <th onClick={() => handleSort('bets', 'bets_points_bet')}>Pts Bet <SortIndicator table="bets" column="bets_points_bet" /></th>
                    <th onClick={() => handleSort('bets', 'bets_points_won')}>Pts Won <SortIndicator table="bets" column="bets_points_won" /></th>
                    <th onClick={() => handleSort('bets', 'bets_points_lost')}>Pts Lost <SortIndicator table="bets" column="bets_points_lost" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(u => (
                    <tr key={u.username}>
                      <td>{renderRankCell(u._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderUserLink(u.username)}</td>
                      <td style={{ color: 'var(--accent)' }}>{u.level || 1}</td>
                      <td>{u.bets_played}</td>
                      <td>{u.bets_won}</td>
                      <td>{u.bets_lost}</td>
                      <td>{(u.bets_points_bet || 0).toLocaleString()}</td>
                      <td style={{ color: '#4ade80' }}>+{(u.bets_points_won || 0).toLocaleString()}</td>
                      <td style={{ color: '#ef4444' }}>-{(u.bets_points_lost || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'chatwar' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Username</th>
                    <th onClick={() => handleSort('chatwar', 'level')}>Level <SortIndicator table="chatwar" column="level" /></th>
                    <th onClick={() => handleSort('chatwar', 'chatwar_spent')}>Pts Spent <SortIndicator table="chatwar" column="chatwar_spent" /></th>
                    <th onClick={() => handleSort('chatwar', 'chatwar_lost')} style={{ textAlign: 'right' }}>Pts Lost <SortIndicator table="chatwar" column="chatwar_lost" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(u => (
                    <tr key={u.username}>
                      <td>{renderRankCell(u._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderUserLink(u.username)}</td>
                      <td style={{ color: 'var(--accent)' }}>{u.level || 1}</td>
                      <td>{(u.chatwar_spent || 0).toLocaleString()}</td>
                      <td style={{ color: '#ef4444', textAlign: 'right' }}>-{(u.chatwar_lost || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'emoteUsage' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Emote</th>
                    <th onClick={() => handleSort('emoteUsage', 'usage_count')} style={{ textAlign: 'right' }}>Times Used <SortIndicator table="emoteUsage" column="usage_count" /></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(e => (
                    <tr key={e.emote}>
                      <td>{renderRankCell(e._rank)}</td>
                      <td style={{ fontWeight: 700 }}>{renderEmoteCell(e)}</td>
                      <td style={{ color: 'var(--accent)', fontWeight: 700, textAlign: 'right' }}>{(e.usage_count || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeCategory === 'emotes' && (
              <>
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Rank</th>
                    <th>Emote</th>
                    <th onClick={() => handleSort('emotes', 'chatwar_battles')}>Battles <SortIndicator table="emotes" column="chatwar_battles" /></th>
                    <th onClick={() => handleSort('emotes', 'chatwar_wins')}>Wins <SortIndicator table="emotes" column="chatwar_wins" /></th>
                    <th style={{ textAlign: 'right' }}>Win %</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(e => {
                    const winRatio = e.chatwar_battles > 0 ? ((e.chatwar_wins / e.chatwar_battles) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={e.emote}>
                        <td>{renderRankCell(e._rank)}</td>
                        <td style={{ fontWeight: 700 }}>{renderEmoteCell(e)}</td>
                        <td>{e.chatwar_battles}</td>
                        <td>{e.chatwar_wins}</td>
                        <td style={{ textAlign: 'right' }}>{winRatio}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}

            {visibleRows.length === 0 && (
              <tbody>
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                    No matching entries found.
                  </td>
                </tr>
              </tbody>
            )}
          </table>
        </div>

        <div className="lb-pager">
          <span>
            {activeData.length > 0
              ? `Showing ${startIndex + 1}-${Math.min(startIndex + ITEMS_PER_PAGE, activeData.length)} of ${activeData.length.toLocaleString()}`
              : '0 entries'}
          </span>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              className="lb-page-btn"
              onClick={() => handlePageChange(-1)}
              disabled={safePage === 1}
            >
              Previous
            </button>
            <span>Page {safePage} of {maxPage}</span>
            <button
              type="button"
              className="lb-page-btn"
              onClick={() => handlePageChange(1)}
              disabled={safePage >= maxPage}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Leaderboards;
