import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Search, Archive, Clock, Zap, User, Loader2, Terminal, RefreshCw } from 'lucide-react';

const UserInventory = ({ inventory = [], items, activeEffects = [], userModifiers = [], pendingFish = [], userStats = [], economyRates, twitchUser, spamProtectedUsers = {}, apiUrl = '' }) => {
  const [displaySearch, setDisplaySearch] = useState(twitchUser || '');
  const [search, setSearch] = useState(twitchUser || '');
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('inventory');
  const [commandLogs, setCommandLogs] = useState([]);
  const [logEmotes, setLogEmotes] = useState({});
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState('');
  const [logSearch, setLogSearch] = useState('');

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

  const filteredInventory = inventory.filter(item => {
    if (!item.username.toLowerCase().includes(searchTrimmed)) return false;
    
    if (itemSearchTrimmed && !item.item_name.toLowerCase().includes(itemSearchTrimmed)) return false;
    if (rarityFilter !== 'All' && getRarity(item.item_name) !== rarityFilter) return false;
    if (effectFilter !== 'All' && getEffectType(item.item_name) !== effectFilter) return false;
    
    return true;
  }).sort((a, b) => {
    const rarityA = getRarity(a.item_name);
    const rarityB = getRarity(b.item_name);
    return rarityOrder[rarityA] - rarityOrder[rarityB];
  });

  const filteredEffects = activeEffects.filter(eff => eff.target_user.toLowerCase().includes(searchTrimmed) || eff.target_user === 'GLOBAL');
  const filteredModifiers = userModifiers.filter(mod => mod.username.toLowerCase().includes(searchTrimmed));
  const matchedPendingFish = pendingFish.find(pf => pf.username.toLowerCase().includes(searchTrimmed));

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
      username: eff.target_user
    };
  };

  const validEffects = filteredEffects.map(getEffectDisplay).filter(Boolean);

  const matchedUser = searchTrimmed ? userStats.find(u => u.username && u.username.toLowerCase().includes(searchTrimmed)) : null;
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

  useEffect(() => {
    if (activeSubTab === 'commands' && targetLogUsername) {
      fetchCommandLogs();
    }
  }, [activeSubTab, targetLogUsername, fetchCommandLogs]);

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
  const renderUserStats = () => {
    if (!matchedUser) return null;
    
    const lvl = matchedUser.level || 1;
    const xp = matchedUser.xp || 0;
    
    let ptGain = '0.0';
    let legChance = '0.00';
    let rareChance = '0.00';
    let xpNeeded = 0;

    if (economyRates) {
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
    if (userStats && userStats.length > 0) {
      const sorted = [...userStats].sort((a, b) => (b.xp || 0) - (a.xp || 0));
      const index = sorted.findIndex(u => u.username === matchedUser.username);
      if (index !== -1) globalRank = index + 1;
    }

    return (
      <div className="card" style={{ padding: '20px', background: 'linear-gradient(135deg, rgba(201, 124, 255, 0.1), rgba(124, 58, 237, 0.1))', border: '1px solid var(--accent-color, #c97cff)', marginBottom: '20px' }}>
        <h3 style={{ margin: '0 0 15px 0', color: 'var(--accent-color, #c97cff)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <User size={24} /> {matchedUser.username}'s Profile
          {spamProtectedUsers && spamProtectedUsers[matchedUser.username] && (
            <span style={{ fontSize: '0.6em', background: '#ef4444', color: 'white', padding: '2px 8px', borderRadius: '12px', marginLeft: '10px' }}>
              Spam Blocked ({Math.ceil((spamProtectedUsers[matchedUser.username] - Date.now()) / 1000 / 60)}m left)
            </span>
          )}
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '20px' }}>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9em' }}>Level</div>
            <div style={{ fontSize: '1.4em', fontWeight: 'bold', color: 'var(--accent-color, #c97cff)' }}>{lvl}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9em' }}>Current XP</div>
            <div style={{ fontSize: '1.4em', fontWeight: 'bold' }}>{xp.toLocaleString()}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9em' }}>Points</div>
            <div style={{ fontSize: '1.4em', fontWeight: 'bold', color: '#ffb86c' }}>{(matchedUser.points || 0).toLocaleString()}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9em' }}>Rank {`(level)` } </div>
            <div style={{ fontSize: '1.4em', fontWeight: 'bold', color: '#fbbf24' }}>#{globalRank}</div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9em' }}>Duels Won</div>
            <div style={{ fontSize: '1.4em', fontWeight: 'bold', color: 'var(--success-color, #4ade80)' }}>{matchedUser.duels_won || 0}</div>
          </div>
        </div>

        <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-muted)' }}>✨ Active Passives & Bonuses</h4>
        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85em' }}>Point Gain Bonus</div>
            <div style={{ fontSize: '1.1em', fontWeight: 'bold', color: parseFloat(ptGain) >= 0 ? 'var(--success-color, #4ade80)' : '#ef4444' }}>
              {parseFloat(ptGain) > 0 ? '+' : ''}{ptGain}%
            </div>
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85em' }}>Legendary Catch</div>
            <div style={{ fontSize: '1.1em', fontWeight: 'bold', color: '#fbbf24' }}>+{legChance}%</div>
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85em' }}>Rare Catch</div>
            <div style={{ fontSize: '1.1em', fontWeight: 'bold', color: '#60a5fa' }}>+{rareChance}%</div>
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85em' }}>
              {economyRates?.levelCap && lvl >= economyRates.levelCap.currentCap ? 'Level Cap Status' : 'Next Level In'}
            </div>
            {economyRates?.levelCap && lvl >= economyRates.levelCap.currentCap ? (
              <div style={{ fontSize: '1.05em', fontWeight: 'bold', color: '#fbbf24' }}>
                Cap: Lvl {economyRates.levelCap.currentCap} ({economyRates.levelCap.usersAtCap}/{economyRates.levelCap.usersRequired} for Lvl {economyRates.levelCap.nextCap})
              </div>
            ) : (
              <div style={{ fontSize: '1.1em', fontWeight: 'bold' }}>
                {xpNeeded.toLocaleString()} XP
                {economyRates?.levelCap && (
                  <span style={{ fontSize: '0.78em', fontWeight: 'normal', color: 'var(--text-muted)', marginLeft: '6px' }}>
                    (Cap: Lvl {economyRates.levelCap.currentCap})
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="section">
      <h2 style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '15px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <User size={24} style={{ marginRight: '8px' }} /> User Profiles
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: '1 1 auto', justifyContent: 'flex-end' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '300px' }}>
            <div className="search-bar" style={{ width: '100%', margin: 0 }}>
              <Search size={20} />
              <input 
                type="text" 
                placeholder="Search username" 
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
              <div style={{ position: 'absolute', top: '100%', left: 0, width: '100%', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', zIndex: 10, maxHeight: '200px', overflowY: 'auto', marginTop: '5px', boxShadow: '0 4px 6px rgba(0,0,0,0.3)', boxSizing: 'border-box' }}>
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
                      style={{ padding: '10px 16px', cursor: 'pointer', borderBottom: '1px solid var(--border-color)', color: 'white', fontSize: '18px' }}
                      onMouseEnter={(e) => e.target.style.background = 'var(--bg-color)'}
                      onMouseLeave={(e) => e.target.style.background = 'transparent'}
                    >
                      {name}
                    </div>
                  ))}
              </div>
            )}
          </div>
          <button 
            onClick={() => {
              setSearch(displaySearch);
              setIsSearching(true);
              setShowSuggestions(false);
            }}
            style={{ padding: '0 20px', background: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'normal' }}
          >
            Search
          </button>
        </div>
      </h2>
      <div className="section-content">
        {!searchTrimmed ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            <Search size={48} style={{ opacity: 0.5, marginBottom: '10px' }} />
            <p>Type a username to view their stats, inventory, and buffs.</p>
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
            <Loader2 size={48} style={{ color: 'var(--accent)', marginBottom: '15px', animation: 'spin-loader 1s linear infinite' }} />
            <p style={{ fontSize: '1.2em' }}>Fetching user data...</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {renderUserStats()}
            
    
            {matchedPendingFish && (
              <div className="buffs-container" style={{ background: 'var(--bg-secondary)', padding: '15px', borderRadius: '8px', marginBottom: '10px' }}>
                <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#60a5fa' }}>
                  🎣 Currently Fishing
                </h3>
                <div style={{ background: 'rgba(96, 165, 250, 0.1)', border: '1px solid #60a5fa', padding: '8px 12px', borderRadius: '6px', fontSize: '14px', display: 'inline-block' }}>
                  <strong style={{ color: '#60a5fa' }}>Fishing Line Cast</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', marginTop: '4px', color: 'var(--text-muted)' }}>
                    <Clock size={12} /> {Math.max(0, Math.ceil((matchedPendingFish.catch_time - Date.now()) / 60000))}m left
                  </div>
                </div>
              </div>
            )}

            {(validEffects.length > 0 || filteredModifiers.length > 0) && (
              <div className="buffs-container" style={{ background: 'var(--bg-secondary)', padding: '15px', borderRadius: '8px' }}>
                <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#ffb86c' }}>
                  <Zap size={20} /> Active Buffs & Effects
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {validEffects.map((eff, i) => (
                    <div key={i} style={{ 
                      background: 'rgba(255, 184, 108, 0.1)', 
                      border: '1px solid #ffb86c', 
                      padding: '8px 12px', 
                      borderRadius: '6px',
                      fontSize: '14px'
                    }}>
                      <strong style={{ color: '#ffb86c' }}>{eff.type} {eff.isGlobal ? '(Global)' : ''}</strong>
                      <span style={{ marginLeft: '8px', color: (String(eff.value).startsWith('-') || eff.type.includes('debuff')) ? '#ef4444' : '#f8f8f2' }}>{eff.value}</span>
                      {(eff.time || eff.uses) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', marginTop: '4px', color: 'var(--text-muted)' }}>
                          <Clock size={12} /> {eff.time} {eff.uses}
                        </div>
                      )}
                      {!eff.isGlobal && <div style={{ fontSize: '11px', opacity: 0.6, marginTop: '4px' }}>@{eff.username}</div>}
                    </div>
                  ))}
                  {filteredModifiers.map((mod, i) => (
                    <div key={`mod-${i}`} style={{ 
                      background: 'rgba(189, 147, 249, 0.1)', 
                      border: '1px solid #bd93f9', 
                      padding: '8px 12px', 
                      borderRadius: '6px',
                      fontSize: '14px'
                    }}>
                      <strong style={{ color: '#bd93f9' }}>{mod.modifier}</strong>
                      <span style={{ marginLeft: '8px', color: '#f8f8f2' }}>
                        {mod.modifier === 'delayed_fish' ? `+${Math.round(mod.value / 60000)} mins` : `${mod.value} uses`}
                      </span>
                      <div style={{ fontSize: '11px', opacity: 0.6, marginTop: '4px' }}>@{mod.username}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inventory & Commands Controls */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '15px', marginBottom: '15px', marginTop: '20px' }}>
              {activeSubTab === 'inventory' ? (
                <>
                  <div className="search-bar" style={{ width: '250px', margin: 0 }}>
                    <Search size={20} />
                    <input 
                      type="text" 
                      placeholder="Search item name..." 
                      value={itemSearch}
                      onChange={e => setItemSearch(e.target.value)}
                    />
                  </div>
                  <select 
                    className="nav-dropdown" 
                    style={{ margin: 0, padding: '8px 12px' }}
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
                    className="nav-dropdown" 
                    style={{ margin: 0, padding: '8px 12px' }}
                    value={effectFilter}
                    onChange={e => setEffectFilter(e.target.value)}
                  >
                    {Array.from(effectTypes).map(type => (
                      <option key={type} value={type}>{type === 'All' ? 'All Effects' : type}</option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <div className="search-bar" style={{ width: '280px', margin: 0 }}>
                    <Search size={20} />
                    <input
                      type="text"
                      placeholder="Search commands or responses..."
                      value={logSearch}
                      onChange={e => setLogSearch(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={fetchCommandLogs}
                    disabled={logsLoading}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      background: 'var(--panel-bg)',
                      color: 'white',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      cursor: logsLoading ? 'default' : 'pointer',
                      fontSize: '14px',
                    }}
                    title="Refresh command logs"
                  >
                    <RefreshCw size={15} style={logsLoading ? { animation: 'spin-loader 1s linear infinite' } : undefined} />
                    Refresh
                  </button>
                </>
              )}

              {/* Sub-tab switcher on the right side of All Effects */}
              <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                <button
                  onClick={() => setActiveSubTab('inventory')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: `1px solid ${activeSubTab === 'inventory' ? 'var(--accent, #c97cff)' : 'var(--border-color)'}`,
                    background: activeSubTab === 'inventory' ? 'rgba(201, 124, 255, 0.2)' : 'var(--panel-bg)',
                    color: activeSubTab === 'inventory' ? '#fff' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: activeSubTab === 'inventory' ? 600 : 400,
                    fontSize: '14px',
                  }}
                >
                  <Archive size={16} /> Inventory
                </button>
                <button
                  onClick={() => setActiveSubTab('commands')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: `1px solid ${activeSubTab === 'commands' ? 'var(--accent, #c97cff)' : 'var(--border-color)'}`,
                    background: activeSubTab === 'commands' ? 'rgba(201, 124, 255, 0.2)' : 'var(--panel-bg)',
                    color: activeSubTab === 'commands' ? '#fff' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: activeSubTab === 'commands' ? 600 : 400,
                    fontSize: '14px',
                  }}
                >
                  <Terminal size={16} /> Commands Used
                </button>
              </div>
            </div>

            {activeSubTab === 'inventory' ? (
              /* Inventory Table */
              <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Item Name</th>
                      <th>Description</th>
                      <th>Rarity</th>
                      <th style={{ textAlign: 'right' }}>Quantity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInventory.map((item, i) => (
                      <tr key={i}>
                        <td style={{ color: 'var(--text-muted)' }}>{item.username}</td>
                        <td style={{ fontWeight: 'bold' }}>{getProperName(item.item_name)}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.9em' }}>
                          {getDescription(item.item_name)}
                        </td>
                        <td>
                          <span className={`rarity-badge rarity-${getRarity(item.item_name).toLowerCase()}`}>
                            {getRarity(item.item_name)}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--success-color, #4ade80)' }}>x{item.quantity}</td>
                      </tr>
                    ))}
                    {filteredInventory.length === 0 && (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                          No inventory items found for this user.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Commands Used Table */
              <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th style={{ width: '130px' }}>Time</th>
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
                            style={{ color: 'var(--text-muted)', fontSize: '0.88em', whiteSpace: 'nowrap' }}
                            title={log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                          >
                            {formatLogTime(log.created_at)}
                          </td>
                          <td style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--accent-color, #c97cff)', wordBreak: 'break-word' }}>
                            {renderTextWithEmotes(log.command)}
                          </td>
                          <td style={{ color: log.response ? '#f8f8f2' : 'var(--text-muted)', fontSize: '0.92em', wordBreak: 'break-word' }}>
                            {log.response ? renderTextWithEmotes(log.response) : '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserInventory;
