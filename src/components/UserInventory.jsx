import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Search, Archive, Clock, Zap, User, Loader2, Terminal, RefreshCw, Crosshair } from 'lucide-react';

const UserInventory = ({ inventory = [], items, activeEffects = [], userModifiers = [], pendingFish = [], userStats = [], economyRates, twitchUser, spamProtectedUsers = {}, apiUrl = '', initialUsername = '' }) => {
  const [displaySearch, setDisplaySearch] = useState(initialUsername || twitchUser || '');
  const [search, setSearch] = useState(initialUsername || twitchUser || '');

  useEffect(() => {
    if (initialUsername) {
      setDisplaySearch(initialUsername);
      setSearch(initialUsername);
    }
  }, [initialUsername]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('inventory');
  const [commandLogs, setCommandLogs] = useState([]);
  const [logEmotes, setLogEmotes] = useState({});
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [itemHits, setItemHits] = useState([]);
  const [hitsLoading, setHitsLoading] = useState(false);
  const [hitsError, setHitsError] = useState('');
  const [hitSearch, setHitSearch] = useState('');

  useEffect(() => {
    if (search.trim()) {
      setIsSearching(true);
      const timer = setTimeout(() => setIsSearching(false), 1500);
      return () => clearTimeout(timer);
    } else {
      setIsSearching(false);
    }
  }, [search]);
  const [itemSearch, setItemSearch] = useState('');

  const allNames = React.useMemo(() => {
    return Array.from(new Set([
      ...(userStats || []).map(u => u.username)
    ])).filter(Boolean);
  }, [userStats]);
  const [rarityFilter, setRarityFilter] = useState('All');
  const [effectFilter, setEffectFilter] = useState('All');

  const findItemDef = (itemName) => {
    if (!items || !itemName) return null;
    const cleanName = itemName.trim().toLowerCase();
    for (const [r, list] of Object.entries(items)) {
      const found = list.find(i => i.name.toLowerCase() === cleanName);
      if (found) return found;
    }
    return null;
  };

  const getRarity = (itemName) => {
    const def = findItemDef(itemName);
    return def ? def.rarity : 'Common';
  };

  const getDescription = (itemName) => {
    const def = findItemDef(itemName);
    return def ? def.description : '';
  };

  const getProperName = (itemName) => {
    const def = findItemDef(itemName);
    return def ? def.name : itemName;
  };

  const getEffectType = (itemName) => {
    const def = findItemDef(itemName);
    return def && def.effectType ? def.effectType : 'None';
  };

  const effectTypes = new Set(['All']);
  if (items) {
    Object.values(items).forEach(list => {
      list.forEach(i => {
        if (i.effectType) effectTypes.add(i.effectType);
      });
    });
  }

  const rarityOrder = { 'Legendary': 1, 'Rare': 2, 'Uncommon': 3, 'Common': 4 };
  const searchTrimmed = search.trim().toLowerCase();
  const itemSearchTrimmed = itemSearch.trim().toLowerCase();

  // A full username shows only that user, so "bob" doesn't also match "bob123"
  const isExactUser = [...userStats, ...inventory].some(u => u.username && u.username.toLowerCase() === searchTrimmed);
  const matchesSearch = (username) => {
    const name = (username || '').toLowerCase();
    return isExactUser ? name === searchTrimmed : name.includes(searchTrimmed);
  };

  const filteredInventory = inventory.filter(item => {
    if (!matchesSearch(item.username)) return false;
    
    if (itemSearchTrimmed && !item.item_name.toLowerCase().includes(itemSearchTrimmed)) return false;
    if (rarityFilter !== 'All' && getRarity(item.item_name) !== rarityFilter) return false;
    if (effectFilter !== 'All' && getEffectType(item.item_name) !== effectFilter) return false;
    
    return true;
  }).sort((a, b) => {
    const rarityA = getRarity(a.item_name);
    const rarityB = getRarity(b.item_name);
    return rarityOrder[rarityA] - rarityOrder[rarityB];
  });

  const filteredEffects = activeEffects.filter(eff => matchesSearch(eff.target_user) || eff.target_user === 'GLOBAL');
  const filteredModifiers = userModifiers.filter(mod => matchesSearch(mod.username));
  const matchedPendingFish = pendingFish.find(pf => matchesSearch(pf.username));

  const formatEffectValue = (type, val) => {
    if (type === 'gamble_multiplier' || type.includes('multiplier')) {
      return `${val}x`;
    }
    if (type === 'rarity_boost') {
      return `${val > 0 ? '+' : ''}${val}%`;
    }
    if (type.includes('boost') || type.includes('tax')) {
      return `${val > 0 ? '+' : ''}${Math.round(val * 100)}%`;
    }
    if (type.includes('debuff')) {
      return `${Math.round(val * 100)}%`;
    }
    return val;
  };

  const getEffectDisplay = (eff) => {
    const now = Date.now();
    let timeLeft = '';
    if (eff.expires_at) {
      const msLeft = eff.expires_at - now;
      if (msLeft <= 0) return null; // Expired
      const mins = Math.ceil(msLeft / 60000);
      timeLeft = `${mins}m left`;
    }

    let usesStr = '';
    if (eff.uses_left) {
      usesStr = `${eff.uses_left} uses`;
    }

    return {
      type: eff.effect_type,
      value: formatEffectValue(eff.effect_type, eff.effect_value),
      time: timeLeft,
      uses: usesStr,
      isGlobal: eff.target_user === 'GLOBAL',
      username: eff.target_user,
      caster: eff.caster || ''
    };
  };

  const validEffects = filteredEffects.map(getEffectDisplay).filter(Boolean);

  const matchedUser = searchTrimmed ? userStats.find(u => u.username && matchesSearch(u.username)) : null;
  const targetLogUsername = matchedUser ? matchedUser.username : searchTrimmed;

  const fetchCommandLogs = useCallback(async () => {
    if (!targetLogUsername || !apiUrl) {
      setCommandLogs([]);
      return;
    }
    setLogsLoading(true);
    setLogsError('');
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await axios.get(
        `${cleanUrl}/api/dashboard/user-logs/${encodeURIComponent(targetLogUsername)}?limit=100`
      );
      if (res.data && res.data.success) {
        setCommandLogs(res.data.logs || []);
        setLogEmotes(res.data.emotes || {});
      } else {
        setLogsError((res.data && res.data.error) || 'Failed to load command logs.');
      }
    } catch (err) {
      setLogsError('Could not fetch command logs.');
    } finally {
      setLogsLoading(false);
    }
  }, [targetLogUsername, apiUrl]);

  const fetchItemHits = useCallback(async () => {
    if (!targetLogUsername || !apiUrl) {
      setItemHits([]);
      return;
    }
    setHitsLoading(true);
    setHitsError('');
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const res = await axios.get(
        `${cleanUrl}/api/dashboard/user-item-hits/${encodeURIComponent(targetLogUsername)}?limit=100`
      );
      if (res.data && res.data.success) {
        setItemHits(res.data.hits || []);
      } else {
        setHitsError((res.data && res.data.error) || 'Failed to load item usage history.');
      }
    } catch (err) {
      setHitsError('Could not fetch item usage history.');
    } finally {
      setHitsLoading(false);
    }
  }, [targetLogUsername, apiUrl]);

  useEffect(() => {
    if (activeSubTab === 'commands' && targetLogUsername) {
      fetchCommandLogs();
    }
  }, [activeSubTab, targetLogUsername, fetchCommandLogs]);

  useEffect(() => {
    if (activeSubTab === 'targeted' && targetLogUsername) {
      fetchItemHits();
    }
  }, [activeSubTab, targetLogUsername, fetchItemHits]);

  useEffect(() => {
    if (!targetLogUsername || !apiUrl) {
      setAvatarUrl(null);
      return;
    }
    let ignore = false;
    setAvatarUrl(null);
    const cleanUrl = apiUrl.replace(/\/$/, '');
    axios
      .get(`${cleanUrl}/api/dashboard/user-avatar/${encodeURIComponent(targetLogUsername)}`)
      .then((res) => {
        if (!ignore && res.data && res.data.success) {
          setAvatarUrl(res.data.avatarUrl || null);
        }
      })
      .catch(() => {
        if (!ignore) setAvatarUrl(null);
      });
    return () => {
      ignore = true;
    };
  }, [targetLogUsername, apiUrl]);

  const formatLogTime = (ts) => {
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const hitSearchTrimmed = hitSearch.trim().toLowerCase();
  const filteredItemHits = itemHits.filter((hit) => {
    if (!hitSearchTrimmed) return true;
    return (
      (hit.caster && hit.caster.toLowerCase().includes(hitSearchTrimmed)) ||
      (hit.item_name && hit.item_name.toLowerCase().includes(hitSearchTrimmed)) ||
      (hit.summary && hit.summary.toLowerCase().includes(hitSearchTrimmed))
    );
  });

  const logSearchTrimmed = logSearch.trim().toLowerCase();
  const filteredCommandLogs = commandLogs.filter((log) => {
    if (!logSearchTrimmed) return true;
    return (
      (log.command && log.command.toLowerCase().includes(logSearchTrimmed)) ||
      (log.response && log.response.toLowerCase().includes(logSearchTrimmed))
    );
  });

  const renderTextWithEmotes = (text) => {
    if (!text) return null;
    if (!logEmotes || Object.keys(logEmotes).length === 0) return text;
    const parts = String(text).split(/(\s+)/);
    return parts.map((part, idx) => {
      if (!part || /^\s+$/.test(part)) return part;
      let prefix = '';
      let core = part;
      let suffix = '';
      let url = logEmotes[part];
      if (!url) {
        const match = part.match(/^([^A-Za-z0-9_]*)([A-Za-z0-9_]+)([^A-Za-z0-9_]*)$/);
        if (match && logEmotes[match[2]]) {
          prefix = match[1];
          core = match[2];
          suffix = match[3];
          url = logEmotes[core];
        }
      }
      if (!url) return part;
      return (
        <React.Fragment key={idx}>
          {prefix}
          <img
            src={url}
            alt={core}
            title={core}
            loading="lazy"
            onError={(ev) => {
              const span = document.createElement('span');
              span.textContent = core;
              ev.currentTarget.replaceWith(span);
            }}
            style={{
              height: '22px',
              maxWidth: '64px',
              objectFit: 'contain',
              verticalAlign: 'middle',
              margin: '0 2px',
              display: 'inline-block',
            }}
          />
          {suffix}
        </React.Fragment>
      );
    });
  };
  const renderProfileSidebar = () => {
    const displayName = matchedUser ? matchedUser.username : search.trim();
    const initial = (displayName || '?').charAt(0).toUpperCase();
    const lvl = matchedUser?.level || 1;
    const xp = matchedUser?.xp || 0;

    let ptGain = '0.0';
    let legChance = '0.00';
    let rareChance = '0.00';
    let xpNeeded = 0;

    if (matchedUser && economyRates) {
      const base = economyRates.level_base_cost || 200;
      const nextLvl = lvl + 1;
      const nextXp = base * Math.pow(nextLvl - 1, 2);
      xpNeeded = Math.max(0, nextXp - xp);

      const lvlPtBonusRate = lvl * (economyRates.lvl_bonus_rate || 0.001);
      let multiplier = 1.0;

      const userEffects = activeEffects.filter(e => e.target_user.toLowerCase() === matchedUser.username.toLowerCase() || e.target_user === 'GLOBAL');
      const personalBoosts = userEffects.filter(e => e.effect_type === 'personal_point_boost');
      const globalBoosts = userEffects.filter(e => e.effect_type === 'global_point_boost');
      const globalDebuffs = userEffects.filter(e => e.effect_type === 'global_point_debuff');

      for (const b of personalBoosts) multiplier *= (1 + b.effect_value);
      for (const b of globalBoosts) multiplier *= (1 + b.effect_value);
      for (const b of globalDebuffs) multiplier *= (1 - b.effect_value);

      const totalBonusRate = lvlPtBonusRate + (multiplier - 1);

      const rarityBoosts = userEffects.filter(e => e.effect_type === 'rarity_boost');
      let rarityBoostVal = 0;
      for (const b of rarityBoosts) rarityBoostVal += b.effect_value;

      ptGain = (totalBonusRate * 100).toFixed(1);
      legChance = ((lvl * (economyRates.leg_bonus_rate || 0.01)) + (rarityBoostVal / 2)).toFixed(2);
      rareChance = ((lvl * (economyRates.rare_bonus_rate || 0.05)) + rarityBoostVal).toFixed(2);
    }

    let globalRank = '?';
    if (matchedUser && userStats && userStats.length > 0) {
      const sorted = [...userStats].sort((a, b) => (b.xp || 0) - (a.xp || 0));
      const index = sorted.findIndex(u => u.username === matchedUser.username);
      if (index !== -1) globalRank = index + 1;
    }

    const atLevelCap = Boolean(economyRates?.levelCap && lvl >= economyRates.levelCap.currentCap);

    return (
      <aside className="profile-sidebar">
        <div className="profile-avatar-row">
          <div className="profile-avatar">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="profile-avatar-img"
                onError={() => setAvatarUrl(null)}
              />
            ) : (
              initial
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <a
              href={`https://www.twitch.tv/${encodeURIComponent(displayName.toLowerCase())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="profile-username-link"
              title={`Open ${displayName} on Twitch`}
            >
              {displayName}
            </a>
            {matchedUser ? (
              <div style={{ fontSize: '0.8rem', color: '#fbbf24', fontWeight: 600 }}>
                Rank #{globalRank} {atLevelCap ? `· Cap Lvl ${economyRates.levelCap.currentCap}` : ''}
              </div>
            ) : (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No profile stats found</div>
            )}
          </div>
        </div>

        {matchedUser && spamProtectedUsers && spamProtectedUsers[matchedUser.username] && (
          <div style={{ fontSize: '0.78rem', background: 'rgba(239, 68, 68, 0.16)', border: '1px solid rgba(239, 68, 68, 0.45)', color: '#f87171', padding: '6px 10px', borderRadius: '8px', marginBottom: '14px', fontWeight: 600 }}>
            Spam Blocked ({Math.ceil((spamProtectedUsers[matchedUser.username] - Date.now()) / 1000 / 60)}m left)
          </div>
        )}

        {matchedUser && (
          <>
            <div className="profile-kpi-grid">
              <div className="profile-kpi">
                <div className="profile-kpi-label">Level</div>
                <div className="profile-kpi-val" style={{ color: 'var(--accent)' }}>{lvl}</div>
              </div>
              <div className="profile-kpi">
                <div className="profile-kpi-label">Points</div>
                <div className="profile-kpi-val" style={{ color: '#ffb86c' }}>{(matchedUser.points || 0).toLocaleString()}</div>
              </div>
              <div className="profile-kpi">
                <div className="profile-kpi-label">Current XP</div>
                <div className="profile-kpi-val">{xp.toLocaleString()}</div>
              </div>
              <div className="profile-kpi">
                <div className="profile-kpi-label">Duels Won</div>
                <div className="profile-kpi-val" style={{ color: '#4ade80' }}>{matchedUser.duels_won || 0}</div>
              </div>
            </div>

            <div className="profile-divider" />

            <div className="profile-section-label">Passives &amp; Bonuses</div>
            <div className="profile-kv">
              <span style={{ color: 'var(--text-muted)' }}>Point Gain Bonus</span>
              <strong style={{ color: parseFloat(ptGain) >= 0 ? '#4ade80' : '#ef4444' }}>
                {parseFloat(ptGain) > 0 ? '+' : ''}{ptGain}%
              </strong>
            </div>
            <div className="profile-kv">
              <span style={{ color: 'var(--text-muted)' }}>Legendary Catch</span>
              <strong style={{ color: '#fbbf24' }}>+{legChance}%</strong>
            </div>
            <div className="profile-kv">
              <span style={{ color: 'var(--text-muted)' }}>Rare Catch</span>
              <strong style={{ color: '#60a5fa' }}>+{rareChance}%</strong>
            </div>
            <div className="profile-kv">
              <span style={{ color: 'var(--text-muted)' }}>{atLevelCap ? 'Next Unlock' : 'Next Level In'}</span>
              {atLevelCap ? (
                <strong style={{ color: '#fbbf24' }}>
                  {economyRates.levelCap.usersAtCap}/{economyRates.levelCap.usersRequired} for Lvl {economyRates.levelCap.nextCap}
                </strong>
              ) : (
                <strong>{xpNeeded.toLocaleString()} XP</strong>
              )}
            </div>
          </>
        )}

        {matchedPendingFish && (
          <>
            <div className="profile-divider" />
            <div style={{ background: 'rgba(96, 165, 250, 0.1)', border: '1px solid rgba(96, 165, 250, 0.45)', padding: '10px 12px', borderRadius: '8px', fontSize: '0.84rem' }}>
              <strong style={{ color: '#60a5fa', display: 'block', marginBottom: '4px' }}>Currently Fishing</strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                <Clock size={13} /> {Math.max(0, Math.ceil((matchedPendingFish.catch_time - Date.now()) / 60000))}m left
              </div>
            </div>
          </>
        )}
      </aside>
    );
  };

  const totalActiveBuffs = validEffects.length + filteredModifiers.length;
  const distinctInventoryUsers = new Set(filteredInventory.map(i => i.username)).size;

  return (
    <div className="section">
      <div className="profile-top-header">
        <h2 style={{ margin: 0, border: 'none', padding: 0, fontSize: '1.4rem', cursor: 'default' }}>
          <User size={22} style={{ marginRight: '8px' }} /> User Profiles
        </h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '250px', maxWidth: '100%' }}>
            <div className="search-bar" style={{ width: '100%', margin: 0 }}>
              <Search size={16} />
              <input
                type="text"
                placeholder="Search username..."
                value={displaySearch}
                onChange={e => {
                  setDisplaySearch(e.target.value);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setSearch(displaySearch);
                    setIsSearching(true);
                    setShowSuggestions(false);
                  }
                }}
              />
            </div>
            {showSuggestions && displaySearch && (
              <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', zIndex: 20, maxHeight: '220px', overflowY: 'auto', marginTop: '5px', boxShadow: '0 6px 16px rgba(0,0,0,0.45)', boxSizing: 'border-box' }}>
                {allNames
                  .filter(name => name && name.toLowerCase().includes(displaySearch.toLowerCase()))
                  .slice(0, 10)
                  .map(name => (
                    <div
                      key={name}
                      onClick={() => {
                        setDisplaySearch(name);
                        setSearch(name);
                        setIsSearching(true);
                        setShowSuggestions(false);
                      }}
                      style={{ padding: '9px 14px', cursor: 'pointer', borderBottom: '1px solid var(--border-color)', color: 'var(--text-main)', fontSize: '0.92rem' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-color)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      {name}
                    </div>
                  ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="profile-search-btn"
            onClick={() => {
              setSearch(displaySearch);
              setIsSearching(true);
              setShowSuggestions(false);
            }}
          >
            Search
          </button>
        </div>
      </div>

      <div className="section-content">
        {!searchTrimmed ? (
          <div style={{ textAlign: 'center', padding: '56px 20px', color: 'var(--text-muted)', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
            <Search size={40} style={{ opacity: 0.45, marginBottom: '10px' }} />
            <p style={{ margin: 0 }}>Type a username to view their stats, active buffs, inventory, and commands used.</p>
          </div>
        ) : isSearching ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px', color: 'var(--text-muted)' }}>
            <style>
              {`
                @keyframes spin-loader {
                  from { transform: rotate(0deg); }
                  to { transform: rotate(360deg); }
                }
              `}
            </style>
            <Loader2 size={44} style={{ color: 'var(--accent)', marginBottom: '12px', animation: 'spin-loader 1s linear infinite' }} />
            <p style={{ fontSize: '1.05rem', margin: 0 }}>Fetching user data...</p>
          </div>
        ) : (
          <div className="profile-split">
            {renderProfileSidebar()}

            <div className="profile-main">
              <div className="home-sub-tabs" style={{ marginBottom: '14px' }}>
                <div className="home-sub-tab-list" role="tablist" aria-label="Profile sections">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubTab === 'inventory'}
                    className={`home-sub-tab${activeSubTab === 'inventory' ? ' active' : ''}`}
                    onClick={() => setActiveSubTab('inventory')}
                  >
                    <Archive size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                    Inventory ({filteredInventory.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubTab === 'buffs'}
                    className={`home-sub-tab${activeSubTab === 'buffs' ? ' active' : ''}`}
                    onClick={() => setActiveSubTab('buffs')}
                  >
                    <Zap size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                    Active Buffs ({totalActiveBuffs})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubTab === 'commands'}
                    className={`home-sub-tab${activeSubTab === 'commands' ? ' active' : ''}`}
                    onClick={() => setActiveSubTab('commands')}
                  >
                    <Terminal size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                    Commands Used
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubTab === 'targeted'}
                    className={`home-sub-tab${activeSubTab === 'targeted' ? ' active' : ''}`}
                    onClick={() => setActiveSubTab('targeted')}
                  >
                    <Crosshair size={14} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                    Items Used On You
                  </button>
                </div>
              </div>

              {activeSubTab === 'inventory' && (
                <>
                  <div className="profile-filter-bar">
                    <div className="search-bar" style={{ flex: 1, minWidth: '180px', width: 'auto', margin: 0 }}>
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search item name..."
                        value={itemSearch}
                        onChange={e => setItemSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="profile-select"
                      value={rarityFilter}
                      onChange={e => setRarityFilter(e.target.value)}
                    >
                      <option value="All">All Rarities</option>
                      <option value="Common">Common</option>
                      <option value="Uncommon">Uncommon</option>
                      <option value="Rare">Rare</option>
                      <option value="Legendary">Legendary</option>
                    </select>
                    <select
                      className="profile-select"
                      value={effectFilter}
                      onChange={e => setEffectFilter(e.target.value)}
                    >
                      {Array.from(effectTypes).map(type => (
                        <option key={type} value={type}>{type === 'All' ? 'All Effects' : type}</option>
                      ))}
                    </select>
                  </div>

                  <div className="profile-table-card">
                    <div className="profile-table-scroll">
                      <table className="stats-table profile-sticky-table">
                        <thead>
                          <tr>
                            {distinctInventoryUsers > 1 && <th>User</th>}
                            <th>Item Name</th>
                            <th>Description</th>
                            <th>Rarity</th>
                            <th style={{ textAlign: 'right' }}>Qty</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredInventory.map((item, i) => (
                            <tr key={i}>
                              {distinctInventoryUsers > 1 && (
                                <td style={{ color: 'var(--text-muted)' }}>{item.username}</td>
                              )}
                              <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{getProperName(item.item_name)}</td>
                              <td style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                                {getDescription(item.item_name)}
                              </td>
                              <td>
                                <span className={`rarity-badge rarity-${getRarity(item.item_name).toLowerCase()}`}>
                                  {getRarity(item.item_name)}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 700, color: '#4ade80', whiteSpace: 'nowrap' }}>x{item.quantity}</td>
                            </tr>
                          ))}
                          {filteredInventory.length === 0 && (
                            <tr>
                              <td colSpan={distinctInventoryUsers > 1 ? 5 : 4} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                                No inventory items found for this user.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {activeSubTab === 'buffs' && (
                <div className="profile-buffs-panel">
                  {totalActiveBuffs === 0 && !matchedPendingFish ? (
                    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
                      No active buffs or effects right now.
                    </div>
                  ) : (
                    <div className="profile-buffs-grid">
                      {validEffects.map((eff, i) => (
                        <div key={i} className="profile-buff-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ color: '#ffb86c' }}>{eff.type} {eff.isGlobal ? '(Global)' : ''}</strong>
                            <span style={{ fontWeight: 700, color: (String(eff.value).startsWith('-') || eff.type.includes('debuff')) ? '#ef4444' : '#f8f8f2' }}>{eff.value}</span>
                          </div>
                          {(eff.time || eff.uses) && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', marginTop: '6px', color: 'var(--text-muted)' }}>
                              <Clock size={12} /> {eff.time} {eff.uses}
                            </div>
                          )}
                          {!eff.isGlobal && (
                            <div style={{ fontSize: '0.75rem', opacity: 0.65, marginTop: '4px' }}>
                              @{eff.username}
                              {eff.caster && eff.caster.toLowerCase() !== String(eff.username || '').toLowerCase() && (
                                <span style={{ color: '#f87171', marginLeft: '6px' }}>from @{eff.caster}</span>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                      {filteredModifiers.map((mod, i) => (
                        <div key={`mod-${i}`} className="profile-buff-card modifier">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ color: '#bd93f9' }}>{mod.modifier}</strong>
                            <span style={{ fontWeight: 700, color: '#f8f8f2' }}>
                              {mod.modifier === 'delayed_fish' ? `+${Math.round(mod.value / 60000)} mins` : `${mod.value} uses`}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.75rem', opacity: 0.65, marginTop: '6px' }}>@{mod.username}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeSubTab === 'commands' && (
                <>
                  <div className="profile-filter-bar">
                    <div className="search-bar" style={{ flex: 1, minWidth: '200px', width: 'auto', margin: 0 }}>
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search commands or responses..."
                        value={logSearch}
                        onChange={e => setLogSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="refresh-btn"
                      onClick={fetchCommandLogs}
                      disabled={logsLoading}
                      title="Refresh command logs"
                    >
                      <RefreshCw size={15} className={logsLoading ? 'spin' : ''} />
                      <span>Refresh</span>
                    </button>
                  </div>

                  <div className="profile-table-card">
                    <div className="profile-table-scroll">
                      <table className="stats-table profile-sticky-table">
                        <thead>
                          <tr>
                            <th style={{ width: '110px' }}>Time</th>
                            <th style={{ width: '32%' }}>Command Used</th>
                            <th>Bot Response</th>
                          </tr>
                        </thead>
                        <tbody>
                          {logsLoading && commandLogs.length === 0 ? (
                            <tr>
                              <td colSpan="3" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                                Loading command history...
                              </td>
                            </tr>
                          ) : logsError ? (
                            <tr>
                              <td colSpan="3" style={{ textAlign: 'center', padding: '24px', color: '#ef4444' }}>
                                {logsError}
                              </td>
                            </tr>
                          ) : filteredCommandLogs.length === 0 ? (
                            <tr>
                              <td colSpan="3" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                                No recent commands logged for this user yet.
                              </td>
                            </tr>
                          ) : (
                            filteredCommandLogs.map((log) => (
                              <tr key={log.id}>
                                <td
                                  style={{ color: 'var(--text-muted)', fontSize: '0.84rem', whiteSpace: 'nowrap' }}
                                  title={log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                                >
                                  {formatLogTime(log.created_at)}
                                </td>
                                <td style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--accent)', wordBreak: 'break-word' }}>
                                  {renderTextWithEmotes(log.command)}
                                </td>
                                <td style={{ color: log.response ? '#f8f8f2' : 'var(--text-muted)', fontSize: '0.9rem', wordBreak: 'break-word' }}>
                                  {log.response ? renderTextWithEmotes(log.response) : '-'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {activeSubTab === 'targeted' && (
                <>
                  <div className="profile-filter-bar">
                    <div className="search-bar" style={{ flex: 1, minWidth: '200px', width: 'auto', margin: 0 }}>
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search by caster, item, or effect..."
                        value={hitSearch}
                        onChange={e => setHitSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="refresh-btn"
                      onClick={fetchItemHits}
                      disabled={hitsLoading}
                      title="Refresh item hits"
                    >
                      <RefreshCw size={15} className={hitsLoading ? 'spin' : ''} />
                      <span>Refresh</span>
                    </button>
                  </div>

                  <div className="profile-table-card">
                    <div className="profile-table-scroll">
                      <table className="stats-table profile-sticky-table">
                        <thead>
                          <tr>
                            <th style={{ width: '105px' }}>Time</th>
                            <th style={{ width: '160px' }}>Used By</th>
                            <th style={{ width: '160px' }}>Item</th>
                            <th style={{ width: '64px' }}>Qty</th>
                            <th>Result</th>
                          </tr>
                        </thead>
                        <tbody>
                          {hitsLoading && itemHits.length === 0 ? (
                            <tr>
                              <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                                Loading item usage history...
                              </td>
                            </tr>
                          ) : hitsError ? (
                            <tr>
                              <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: '#ef4444' }}>
                                {hitsError}
                              </td>
                            </tr>
                          ) : filteredItemHits.length === 0 ? (
                            <tr>
                              <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                                No items have been used on this user yet.
                              </td>
                            </tr>
                          ) : (
                            filteredItemHits.map((hit) => (
                              <tr key={hit.id}>
                                <td
                                  style={{ color: 'var(--text-muted)', fontSize: '0.84rem', whiteSpace: 'nowrap' }}
                                  title={hit.created_at ? new Date(hit.created_at).toLocaleString() : ''}
                                >
                                  {formatLogTime(hit.created_at)}
                                </td>
                                <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDisplaySearch(hit.caster);
                                      setSearch(hit.caster);
                                      setActiveSubTab('inventory');
                                    }}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      padding: 0,
                                      color: 'var(--accent)',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      fontSize: 'inherit',
                                    }}
                                    title={`View ${hit.caster}'s profile`}
                                  >
                                    {hit.caster}
                                  </button>
                                </td>
                                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{getProperName(hit.item_name)}</td>
                                <td style={{ color: '#fbbf24', fontWeight: 700 }}>x{hit.quantity}</td>
                                <td style={{ color: 'var(--text-muted)', fontSize: '0.88rem', wordBreak: 'break-word' }}>
                                  {hit.summary || '-'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserInventory;
