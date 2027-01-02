import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Search, Play, Pause, Volume2, Database, Terminal, Settings, ChevronDown, ChevronRight, Copy, RefreshCw, Shield, Clock } from 'lucide-react';
import Leaderboards from './components/Leaderboards';
import ItemsDirectory from './components/ItemsDirectory';
import Submissions from './components/Submissions';
import UserInventory from './components/UserInventory';
import Feedback from './components/Feedback';
import PatchNotes from './components/PatchNotes';
import PointStreams from './components/PointStreams';
import { pitchShiftBuffer } from './pitchShift';

const commandInstructions = {
  '!playsound': 'Play an audio file. Usage: !playsound <sound_name> [speed] ... | Examples: !playsound sound1 sound2, !playsound sound1 2',
  '!showemote': 'Display an emote on the overlay. Usage: !showemote <emote> <modifier> | Examples: !showemote PogChamp RainTime hyper',
  '!betstart': 'Start a betting session. Usage: !betstart <Description> <choice1,choice2> <time_in_seconds> ',
  '!betstop': 'Resolve a bet. Usage: !betstop <winning_choice>',
  '!betstatus': 'Check current bet info. Usage: !betstatus',
  '!betcancel': 'Cancel a bet and refund points (Admin). Usage: !betcancel',
  '!bet': 'Place a bet on an active betting session. Usage: !bet <choice> <amount>',
  '!points': 'Check your points. Usage: !points',
  '!gamble': 'Gamble your points. Usage: !gamble <amount>',
  '!chatwar': 'Start a chat war. Usage: !chatwar <emote1> <emote2> <cost> <time_in_minutes>',
  '!chatwarcancel': 'Cancel the chat war. Usage: !chatwarcancel',
  '!global': 'Global command settings (cooldown).',
  '!commandlist': 'Show all commands.',
  '!addcommand': 'Add a custom command (Admin). Usage: !addcommand <cmd> <action>',
  '!removecommand': 'Remove a custom command (Admin). Usage: !removecommand <cmd>',
  '!editcommand': 'Edit custom command cost/cooldown (Admin). Usage: !editcommand <cmd> <setting> <value> !editcommand !gamble offlineonly true | !editcommand !gamble sub true',
  '!duel': 'Challenge another user for points! Usage: !duel @user <amount>',
  '!acceptduel': 'Accept a pending duel request.',
  '!declineduel': 'Decline a pending duel request.',
  '!disable': '!disable a command. Usage !disable  <cmd> optional<time>. sample !disable !playsound 10m',
  '!enable': 'Enable a command. Usage !enable <cmd>.  sample !enable !playsound',
  '!subonly': 'Make a command subscriber-only (Admin). Usage: !subonly <cmd> <true/false>. sample: !subonly !playsound true',
  '!raffle': 'Start a raffle. Usage !raffle <points amount> <time_in_minutes>. Use -<amount> to deduct points.',
  '!multiraffle': 'Start a multi-winner raffle. Usage !multiraffle <points amount> <time_in_minutes> <number_of_winners>. Use -<amount> to deduct points.',
  '!join': 'Join a raffle. Usage !join',
  '!toppoints': 'Display the top point earners. Usage: !toppoints [number] (default: 5)',
  '!editpoints': 'Edit user points. Usage: !editpoints <username> <amount>',
  '!masspointsadd': 'Add points to all users who chatted in the last <time>. Usage !masspointsadd <amount> <time>. sample !masspointsadd 1000 10m',
  '!masspointssub': 'Remove points from all users who chatted in the last <time>. Usage !masspointssub <amount> <time>. sample !masspointssub 1000 10m',
  '!chatcooldown': 'set global cooldown for chat commands. Usage: !chatcooldown <time>. sample !chatcooldown 10s or !chatcooldown !playsound 10s',
  '!givepoints': 'Give points to users. Usage !givepoints <amount> <username>. sample !givepoints 50 username',
  '!removepoints': 'Remove points from users (Admin). Usage: !removepoints <amount> <username>',
  '!deleteplaysound': 'Delete a playsound. Usage !deleteplaysound <soundname>. sample !deleteplaysound 5dollars',
  '!editplaysound': 'Edit a specific playsound cost or cooldown (Admin). Usage: !editplaysound <soundname> <cost|cooldown> <value|default> | Examples: !editplaysound 5dollars cost 500, !editplaysound 5dollars cooldown 30s, !editplaysound 5dollars cost default',
  '!psvolume': 'Set a specific playsound volume as a percentage, 0-300 (Admin). Usage: !psvolume <soundname> [percent|default] | Examples: !psvolume 5dollars 150, !psvolume 5dollars default, !psvolume 5dollars (shows current volume)',
  '!editrewards': 'Edit rewards. Usage !editrewards <type> <val1> [val2]. Types: sub, giftsub, watchstreak, raffle, multiraffle | !editrewards raffle 5000 50000 | !editrewards multiraffle 5 20 | !editrewards sub 10000',
  '!lvlup': 'Level up using points. Usage: !lvlup <amount>, !lvlup 30%, or !lvlup all',
  '!use': 'Use an item from your inventory. Usage: !use <item> [qty] or !use all <item>',
  '!shoot': 'Pay points to timeout a user. Usage: !shoot @username',
  '!fish': 'Go fishing to earn items. Usage: !fish',
  '!inventory': 'Check your items. Usage: !inventory or !inv',
  '!buffs': 'Check your active buffs and effects. Usage: !buffs',
  '!emotesize': 'Set the size of emotes on the overlay (Admin). Usage: !emotesize <size>',
  '!emoteduration': 'Set how long emotes stay on the overlay (Admin). Usage: !emoteduration <seconds>',
  '!clearoverlay': 'Clear all emotes and sounds from the screen (Admin). Usage: !clearoverlay',
  '!editconfig': 'Edit configuration variables (Admin). Usage: !editconfig <key> <value>',
  '!refreshemotes': 'Refresh third party emotes (Admin). Usage: !refreshemotes',
  '!dueltax': 'Check or set the duel tax percentage (Admin). Usage: !dueltax [percentage]',
  '!giveitem': 'Give an item to a user (Admin). Usage: !giveitem <username> <item name> [amount]',
  '!reloaditems': 'Reload items from items.json (Admin). Usage: !reloaditems',
  '!setfishtime': 'Check or set the fishing cooldown in minutes for online/offline streams (Admin). Usage: !setfishtime <online|offline> <minutes> | Example: !setfishtime offline 5',
  '!disableplaysound': 'Disable a playsound, permanently or for a number of seconds (Admin). Usage: !disableplaysound <soundname> [seconds] | Examples: !disableplaysound 5dollars, !disableplaysound 5dollars 600',
  '!enableplaysound': 'Re-enable a disabled playsound (Admin). Usage: !enableplaysound <soundname>',
  '!disableemote': 'Disable an emote on the overlay, permanently or for a number of seconds. Case-sensitive (Admin). Usage: !disableemote <emote> [seconds] | Example: !disableemote Kappa 60',
  '!enableemote': 'Re-enable a disabled emote. Case-sensitive (Admin). Usage: !enableemote <emote>',
  '!disablemodifier': 'Disable an emote modifier, permanently or for a number of seconds (Admin). Usage: !disablemodifier <modifier> [seconds] | Example: !disablemodifier hyper 60',
  '!enablemodifier': 'Re-enable a disabled emote modifier (Admin). Usage: !enablemodifier <modifier>',
  '!blacklisted': 'List all currently disabled playsounds, emotes and modifiers (Admin). Usage: !blacklisted',
  '!mybet': 'Check your own or another user\'s bet on the current betting session and the potential payout. Usage: !mybet or !mybet <username> | Example: !mybet @username',
  '!removebet': 'Remove your bet and get a refund while betting is still open. Usage: !removebet',
  '!triviastart': 'Start a trivia game in chat. Usage: !triviastart',
  '!triviastop': 'Stop the current trivia game. Usage: !triviastop',
  '!lastseen': 'See how long ago a user last chatted and what they said (commands included). Usage: !lastseen <username> | Example: !lastseen @username',
  '!emotecount': 'See how many times an emote has been used in chat (Twitch, 7TV, BTTV and FFZ emotes). Usage: !emotecount <emote> | Example: !emotecount Kappa',
  '!epm': 'See how many messages used an emote in the last minute, or top emotes in the last minute. Usage: !epm [emote] | Example: !epm Kappa',
};

const builtInAliases = {
  '!point': '!points',
  '!pts': '!points',
  '!givepoint': '!givepoints',
  '!givept': '!givepoints',
  '!givepts': '!givepoints',
  '!startbet': '!betstart',
  '!stopbet': '!betstop',
  '!closebet': '!betstop',
  '!checkbet': '!betstatus',
  '!statusbet': '!betstatus',
  '!editpoint': '!editpoints',
  '!toppoint': '!toppoints',
  '!top': '!toppoints',
  '!leaderboard': '!toppoints',
  '!addpoint': '!masspointsadd',
  '!subpoint': '!masspointssub',
  '!delcommand': '!removecommand',
  '!deletecommand': '!removecommand',
  '!commands': '!commandlist',
  '!cmds': '!commandlist',
  '!cmdlist': '!commandlist',
  '!roulette': '!gamble',
  '!roll': '!gamble',
  '!setrewards': '!editrewards',
   '!buylvl': '!lvlup',
  '!buylevel': '!lvlup',
  '!buylevels': '!lvlup',
  '!levelup': '!lvlup',
  '!inv': '!inventory',
  '!redeem': '!use',
  '!playsoundvolume': '!psvolume',
  '!psvol': '!psvolume',
  '!playsoundvol': '!psvolume',
  '!seen': '!lastseen',
  '!ecount': '!emotecount',
  '!ecmoteperminute': '!epm',
  '!emoteperminute': '!epm',
  '!showbet': '!mybet'
};

const adminCommands = [
  '!betcancel', '!addcommand', '!removecommand', '!editcommand', 
  '!disable', '!enable', '!subonly', '!editpoints', '!masspointsadd', 
  '!masspointssub', '!chatcooldown', '!givepoints', '!removepoints', 
  '!deleteplaysound', '!editplaysound', '!psvolume', '!editrewards', '!emotesize', '!emoteduration', 
  '!clearoverlay', '!editconfig', '!refreshemotes', '!dueltax', 
  '!giveitem', '!reloaditems', '!global', '!raffle', '!multiraffle', 
  '!chatwar', '!chatwarcancel', '!betstart', '!betstop',
  '!setfishtime', '!disableplaysound', '!enableplaysound', '!disableemote',
  '!enableemote', '!disablemodifier', '!enablemodifier', '!blacklisted'
];

const TAB_TO_PATH = {
  home: '/',
  sounds: '/playsounds',
  stats: '/leaderboards',
  items: '/items',
  inventory: '/users',
  contribute: '/contribute',
  feedback: '/feedback',
  'patch-notes': '/patch-notes',
};

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'sounds', label: 'Playsounds' },
  { id: 'stats', label: 'Leaderboards' },
  { id: 'items', label: 'Items' },
  { id: 'inventory', label: 'Users' },
  { id: 'contribute', label: 'Contribute' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'patch-notes', label: 'Patch Notes' },
];

function parseRouteFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  const lower = clean.toLowerCase();
  if (lower === '/' || lower === '/home' || lower === '/commands') return { tab: 'home', username: '' };
  if (lower === '/playsounds' || lower === '/sounds') return { tab: 'sounds', username: '' };
  if (lower === '/leaderboards' || lower === '/stats') return { tab: 'stats', username: '' };
  if (lower === '/items') return { tab: 'items', username: '' };
  if (lower === '/contribute') return { tab: 'contribute', username: '' };
  if (lower === '/feedback') return { tab: 'feedback', username: '' };
  if (lower === '/patch-notes') return { tab: 'patch-notes', username: '' };
  if (lower === '/users' || lower === '/inventory') return { tab: 'inventory', username: '' };
  if (lower.startsWith('/users/')) {
    const userPart = decodeURIComponent(clean.slice('/users/'.length).split('/')[0] || '');
    return { tab: 'inventory', username: userPart };
  }
  return { tab: 'home', username: '' };
}

function App() {
  const initialRoute = parseRouteFromPath(window.location.pathname);
  const [data, setData] = useState({ defaultCommands: [], customCommands: [], allowedUsers: {}, sounds: [], rewards: {}, emoteModifiers: {}, userStats: [], emoteStats: [], emoteUsageStats: [], items: {}, rarities: [], inventory: [], activeEffects: [], userModifiers: [], economyRates: null, spamProtectedUsers: {}, cooldowns: { command: {}, playsound: {} } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [apiUrl, setApiUrl] = useState(import.meta.env.VITE_API_URL); 
  const [collapsed, setCollapsed] = useState({ builtIn: false, admin: true, custom: true, sounds: false, stats: false, items: false, inventory: false, faq: false });
  const [homeSection, setHomeSection] = useState('user');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [activeTab, setActiveTabState] = useState(initialRoute.tab);
  const [routeUsername, setRouteUsername] = useState(initialRoute.username);

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    const nextPath = TAB_TO_PATH[tab] || '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    if (tab !== 'inventory') setRouteUsername('');
  };

  const openUserProfile = (username) => {
    setRouteUsername(username);
    setActiveTabState('inventory');
    window.history.pushState(null, '', `/users/${encodeURIComponent(username)}`);
    window.scrollTo(0, 0);
  };
  const [twitchToken, setTwitchToken] = useState(localStorage.getItem('twitchToken') || null);
  const [twitchUser, setTwitchUser] = useState(null);
  const [twitchClientId, setTwitchClientId] = useState(null);
  const [currentTime, setCurrentTime] = useState(Date.now());

  const [statsSort, setStatsSort] = useState({
    level: { key: 'level', dir: 'desc' },
    points: { key: 'points', dir: 'desc' },
    duels: { key: 'duels_points_won', dir: 'desc' },
    raffles: { key: 'raffles_points_won', dir: 'desc' },
    gamble: { key: 'gamble_points_won', dir: 'desc' },
    bets: { key: 'bets_points_won', dir: 'desc' },
    chatwar: { key: 'chatwar_spent', dir: 'desc' },
    emotes: { key: 'chatwar_wins', dir: 'desc' },
    emoteUsage: { key: 'usage_count', dir: 'desc' }
  });
  const [leaderboardView, setLeaderboardView] = useState({ category: 'level', searchTerm: '', emoteSearchTerm: '', pages: {} });
  const [copiedId, setCopiedId] = useState(null);
  const [volume, setVolume] = useState(1); // Default 20% volume
  const [soundCategoryFilters, setSoundCategoryFilters] = useState([]);
  const [soundCategoryInput, setSoundCategoryInput] = useState('');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [soundSortBy, setSoundSortBy] = useState('date-desc');
  
  const [playingSound, setPlayingSound] = useState(null);
  const audioRef = useRef(new Audio());
  const [pitch, setPitch] = useState(1);
  const audioCtxRef = useRef(null);
  const pitchedRef = useRef(null); // { source, gain } of the pitched preview that's playing
  const pitchedActiveRef = useRef(false); // current preview is pitched (playing or still loading)
  const playTokenRef = useRef(0);

  useEffect(() => {
    fetchData(apiUrl);
    
    const timeInterval = setInterval(() => setCurrentTime(Date.now()), 1000);
    
    // Check for Twitch OAuth callback hash
    const hash = window.location.hash;
    if (hash && hash.includes('access_token')) {
      const params = new URLSearchParams(hash.substring(1));
      const token = params.get('access_token');
      if (token) {
        localStorage.setItem('twitchToken', token);
        setTwitchToken(token);
        const returnPath = sessionStorage.getItem('twitchOAuthReturnPath');
        sessionStorage.removeItem('twitchOAuthReturnPath');
        const targetPath = (returnPath && returnPath.startsWith('/')) ? returnPath : window.location.pathname;
        window.history.replaceState(null, '', targetPath);
        const restored = parseRouteFromPath(targetPath);
        setActiveTabState(restored.tab);
        setRouteUsername(restored.username);
      }
    }

    const handlePopState = () => {
      const parsed = parseRouteFromPath(window.location.pathname);
      setActiveTabState(parsed.tab);
      setRouteUsername(parsed.username);
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      clearInterval(timeInterval);
      window.removeEventListener('popstate', handlePopState);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, [apiUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    if (pitchedRef.current) {
      pitchedRef.current.gain.gain.value = volume;
    }
  }, [volume]);

  // Keep the selected pitch inside the limits set in the admin dashboard
  const pitchRange = data.playsoundPitch || { min: 0.5, max: 2 };
  const selectedPitch = Math.min(Math.max(pitch, pitchRange.min), pitchRange.max);

  useEffect(() => {
    const fetchCooldowns = () => {
      if (document.hidden || !apiUrl) return;
      const cleanUrl = apiUrl.replace(/\/$/, '');
      axios.get(`${cleanUrl}/api/dashboard/cooldowns`).then(res => {
        if (res.data.success && res.data.cooldowns) {
          setData(prev => ({ ...prev, cooldowns: res.data.cooldowns, pointStreams: res.data.pointStreams || prev.pointStreams }));
        }
      }).catch(() => {});
    };

    const pollInterval = setInterval(fetchCooldowns, 15000);
    const handleVisibilityChange = () => {
      if (!document.hidden) fetchCooldowns();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [apiUrl]);

  useEffect(() => {
    const verifyToken = async () => {
      if (!twitchToken) {
        setTwitchUser(null);
        return;
      }
      try {
        const cleanUrl = apiUrl.replace(/\/$/, '');
        const res = await axios.post(`${cleanUrl}/api/auth/verify`, { token: twitchToken });
        if (res.data.success) {
          setTwitchUser(res.data.username);
        } else {
          localStorage.removeItem('twitchToken');
          setTwitchToken(null);
          setTwitchUser(null);
        }
      } catch (err) {
        console.error('Failed to verify Twitch token', err);
        localStorage.removeItem('twitchToken');
        setTwitchToken(null);
        setTwitchUser(null);
      }
    };
    verifyToken();
  }, [twitchToken, apiUrl]);

  const fetchData = async (url) => {
    setLoading(true);
    setError('');
    try {
      const cleanUrl = url.replace(/\/$/, '');
      const [cmdRes, soundsRes, configRes, statsRes, itemsRes, invRes, economyRes, clientRes] = await Promise.all([
        axios.get(`${cleanUrl}/api/dashboard/commands`),
        axios.get(`${cleanUrl}/api/dashboard/sounds`),
        axios.get(`${cleanUrl}/api/dashboard/config`),
        axios.get(`${cleanUrl}/api/dashboard/stats`),
        axios.get(`${cleanUrl}/api/dashboard/items`).catch(() => ({ data: { success: false } })),
        axios.get(`${cleanUrl}/api/dashboard/inventory`).catch(() => ({ data: { success: false } })),
        axios.get(`${cleanUrl}/api/economy-rates`).catch(() => ({ data: null })),
        axios.get(`${cleanUrl}/api/config/client_id`).catch(() => ({ data: { client_id: null } }))
      ]);
      
      if (cmdRes.data.success && soundsRes.data.success && configRes.data.success && statsRes.data.success) {
        setData({
          defaultCommands: cmdRes.data.defaultCommands,
          customCommands: cmdRes.data.customCommands,
          allowedUsers: cmdRes.data.allowedUsers || {},
          sounds: soundsRes.data.sounds,
          rewards: configRes.data.rewards,
          watchBanner: configRes.data.watchBanner || null,
          pointStreams: configRes.data.pointStreams || [],
          emoteModifiers: configRes.data.emoteModifiers || {},
          userStats: statsRes.data.userStats,
          emoteStats: statsRes.data.emoteStats,
          emoteUsageStats: statsRes.data.emoteUsageStats || [],
          items: itemsRes.data?.items || {},
          rarities: itemsRes.data?.rarities || [],
          inventory: invRes.data?.inventory || [],
          activeEffects: invRes.data?.activeEffects || [],
          userModifiers: invRes.data?.userModifiers || [],
          pendingFish: invRes.data?.pendingFish || [],
          spamProtectedUsers: invRes.data?.spamProtectedUsers || {},
          economyRates: economyRes.data || null,
          cooldowns: configRes.data.cooldowns || { command: {}, playsound: {} },
          playsoundPitch: configRes.data.playsoundPitch || { min: 0.5, max: 2 }
        });
        if (clientRes && clientRes.data && clientRes.data.client_id) {
          setTwitchClientId(clientRes.data.client_id);
        }
      } else {
        setError('Failed to fetch data from one or more endpoints.');
      }
    } catch (err) {
      setError('Could not connect to the server. Make sure your server is running and CORS is enabled.');
    } finally {
      setLoading(false);
    }
  };

  const stopPitchedSound = () => {
    if (pitchedRef.current) {
      pitchedRef.current.source.onended = null;
      try { pitchedRef.current.source.stop(); } catch { /* already stopped */ }
      pitchedRef.current = null;
    }
  };

  const playPitchedSound = async (soundName, soundUrl, token) => {
    setPlayingSound(soundName);
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const ctx = audioCtxRef.current;
      ctx.resume();
      const response = await fetch(soundUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const decoded = await ctx.decodeAudioData(await response.arrayBuffer());
      // Another sound was clicked while this one was loading
      if (token !== playTokenRef.current) return;

      const source = ctx.createBufferSource();
      source.buffer = pitchShiftBuffer(ctx, decoded, selectedPitch);
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        if (pitchedRef.current?.source === source) {
          pitchedRef.current = null;
          pitchedActiveRef.current = false;
          setPlayingSound(null);
        }
      };
      pitchedRef.current = { source, gain };
      source.start();
    } catch (err) {
      console.error('Failed to play pitched preview', err);
      if (token === playTokenRef.current) {
        pitchedActiveRef.current = false;
        setPlayingSound(null);
      }
    }
  };

  const playSound = (soundName) => {
    const cleanUrl = apiUrl.replace(/\/$/, '');
    const soundUrl = `${cleanUrl}/playsounds/${soundName}`;

    if (playingSound === soundName) {
      if (pitchedActiveRef.current) {
        // Pitched previews can't pause, so clicking again stops them (also while still loading)
        playTokenRef.current++;
        pitchedActiveRef.current = false;
        stopPitchedSound();
        setPlayingSound(null);
      } else if (audioRef.current.paused) {
        audioRef.current.play();
      } else {
        audioRef.current.pause();
        setPlayingSound(null);
      }
      return;
    }

    const token = ++playTokenRef.current;
    stopPitchedSound();
    pitchedActiveRef.current = selectedPitch !== 1;
    if (selectedPitch !== 1) {
      audioRef.current.pause();
      playPitchedSound(soundName, soundUrl, token);
      return;
    }

    audioRef.current.src = soundUrl;
    audioRef.current.play();
    setPlayingSound(soundName);

    audioRef.current.onended = () => {
      setPlayingSound(null);
    };
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const renderAllowedUsers = (cmdName) => {
    const users = data.allowedUsers?.[cmdName];
    if (!users || users.length === 0) return null;
    return (
      <div className="card-instruction" style={{ marginTop: '5px', color: 'var(--text-muted)', fontSize: '0.9em' }}>
        <strong>Allowed Users: </strong> {users.join(', ')}
      </div>
    );
  };

  const toggleSection = (section) => {
    setCollapsed(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const filteredDefaults = data.defaultCommands.filter(c => !adminCommands.includes(c.command) && c.command.toLowerCase().includes(searchTerm.toLowerCase()));
  const adminFromDefault = data.defaultCommands.filter(c => adminCommands.includes(c.command));
  const missingAdminCmdNames = adminCommands.filter(ac => !data.defaultCommands.some(c => c.command === ac));
  const missingAdminCmds = missingAdminCmdNames.map(ac => ({ command: ac, settings: {} }));
  const allAdminCmds = [...adminFromDefault, ...missingAdminCmds];
  const filteredAdmin = allAdminCmds.filter(c => c.command.toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredCustoms = data.customCommands.filter(c => c.command.toLowerCase().includes(searchTerm.toLowerCase()) || c.action.toLowerCase().includes(searchTerm.toLowerCase()));
  
  const uniqueCategories = ['All', ...new Set(data.sounds.flatMap(s => (s.categories && s.categories.length > 0) ? s.categories : ['Uncategorized']).filter(Boolean))];

  // Older bot versions don't send play counts
  const hasPlayCounts = data.sounds.some(s => s.plays !== undefined);

  const filteredSounds = data.sounds
    .filter(s => (s.filename || '').toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(s => {
      if (soundCategoryFilters.length === 0) return true;
      const cats = (s.categories && s.categories.length > 0) ? s.categories : ['Uncategorized'];
      return soundCategoryFilters.some(filter => cats.includes(filter));
    })
    .sort((a, b) => {
      if (soundSortBy === 'plays-desc') return (b.plays || 0) - (a.plays || 0) || (a.filename || '').localeCompare(b.filename || '');
      if (soundSortBy === 'name-asc') return (a.filename || '').localeCompare(b.filename || '');
      if (soundSortBy === 'name-desc') return (b.filename || '').localeCompare(a.filename || '');
      if (soundSortBy === 'date-asc') return (a.uploadedAt || 0) - (b.uploadedAt || 0);
      return (b.uploadedAt || 0) - (a.uploadedAt || 0); 
    });

  return (
    <div className="app-shell">
      <header className="top-shell">
        {!bannerDismissed && data.watchBanner?.enabled && data.watchBanner?.channel && (
          <div className="watch-promo-banner">
            <div className="watch-promo-inner">
              <span>
                Earn points by watching{' '}
                <a
                  href={`https://www.twitch.tv/${encodeURIComponent(data.watchBanner.channel)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="watch-promo-link"
                >
                  twitch.tv/{data.watchBanner.channel}
                </a>
                : <strong>{Number(data.watchBanner.nonsubPoints || 0).toLocaleString()} pts</strong> every{' '}
                <strong>{data.watchBanner.intervalMinutes} mins</strong> (
                <strong>{Number(data.watchBanner.subPoints || 0).toLocaleString()} pts</strong> for subs — chat once to verify your sub badge!).
              </span>
              <button
                type="button"
                className="watch-promo-close"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss banner"
                title="Dismiss"
              >
                ×
              </button>
            </div>
          </div>
        )}
        <div className="utility-bar">
          <button
            type="button"
            className="brand-link"
            onClick={() => setActiveTab('home')}
          >
            <img src="/favicon.png" alt="AdmiralClanker" className="brand-logo" />
            <span>AdmiralClanker</span>
          </button>

          <div className="utility-right">
            <div className="search-bar">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search commands, sounds..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="volume-control">
              <Volume2 size={18} color="#bf94ff" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
              />
              <span>{Math.round(volume * 100)}%</span>
            </div>

            <button
              type="button"
              className="refresh-btn"
              onClick={() => fetchData(apiUrl)}
              title="Refresh Data"
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
              <span>Refresh</span>
            </button>

            <div className="twitch-auth" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {twitchUser ? (
                <>
                  <span style={{ color: 'var(--text-main)', fontWeight: 600, fontSize: '0.9rem' }}>{twitchUser}</span>
                  <button
                    type="button"
                    className="logout-btn"
                    onClick={() => {
                      localStorage.removeItem('twitchToken');
                      setTwitchToken(null);
                      setTwitchUser(null);
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <a
                  href={twitchClientId ? `https://id.twitch.tv/oauth2/authorize?client_id=${twitchClientId}&redirect_uri=${encodeURIComponent(window.location.origin + '/')}&response_type=token&scope=&force_verify=false` : '#'}
                  onClick={() => {
                    try {
                      sessionStorage.setItem('twitchOAuthReturnPath', window.location.pathname);
                    } catch {}
                  }}
                  className="twitch-login-btn"
                  style={{ opacity: twitchClientId ? 1 : 0.5 }}
                  title={twitchClientId ? '' : 'Loading Client ID...'}
                >
                  <img src="/glitch_flat_purple.png" alt="Twitch Logo" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
                  Login with Twitch
                </a>
              )}
            </div>
          </div>
        </div>

        <nav className="tab-bar-wrap" aria-label="Primary">
          <div className="tab-bar">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-tab${activeTab === item.id ? ' active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <div className="dashboard-container">

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="skeleton-page" aria-busy="true" aria-label="Loading dashboard">
          {activeTab === 'stats' ? (
            <>
              <div className="lb-top-row">
                <div className="skeleton-box" style={{ width: '160px', height: '28px' }} />
                <div className="skeleton-box" style={{ width: '280px', height: '38px' }} />
              </div>
              <div className="lb-summary-grid">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="skeleton-card" style={{ padding: '14px' }}>
                    <div className="skeleton-box" style={{ width: '55%', height: '12px', marginBottom: '10px' }} />
                    <div className="skeleton-box" style={{ width: '80%', height: '16px', marginBottom: '8px' }} />
                    <div className="skeleton-box" style={{ width: '45%', height: '13px' }} />
                  </div>
                ))}
              </div>
              <div className="lb-pill-row">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton-box" style={{ width: '82px', height: '32px', borderRadius: '8px' }} />
                ))}
              </div>
              <div className="skeleton-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="skeleton-box" style={{ width: '100%', height: '34px' }} />
                ))}
              </div>
            </>
          ) : activeTab === 'inventory' ? (
            <>
              <div className="profile-top-header">
                <div className="skeleton-box" style={{ width: '170px', height: '28px' }} />
                <div className="skeleton-box" style={{ width: '320px', height: '38px' }} />
              </div>
              <div className="profile-split">
                <div className="skeleton-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div className="skeleton-box" style={{ width: '44px', height: '44px', borderRadius: '50%' }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div className="skeleton-box" style={{ width: '70%', height: '16px' }} />
                      <div className="skeleton-box" style={{ width: '45%', height: '12px' }} />
                    </div>
                  </div>
                  <div className="profile-kpi-grid">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="skeleton-box" style={{ height: '58px', borderRadius: '8px' }} />
                    ))}
                  </div>
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="skeleton-box" style={{ width: '100%', height: '18px' }} />
                  ))}
                </div>
                <div className="skeleton-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div className="skeleton-box" style={{ width: '110px', height: '28px' }} />
                    <div className="skeleton-box" style={{ width: '110px', height: '28px' }} />
                    <div className="skeleton-box" style={{ width: '120px', height: '28px' }} />
                  </div>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="skeleton-box" style={{ width: '100%', height: '38px' }} />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {activeTab === 'home' && (
                <div className="home-overview-row">
                  <div className="skeleton-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                      <div className="skeleton-box" style={{ width: '240px', height: '20px' }} />
                      <div className="skeleton-box" style={{ width: '130px', height: '18px' }} />
                    </div>
                    <div className="skeleton-box" style={{ width: '100%', height: '8px', borderRadius: '999px' }} />
                    <div className="skeleton-box" style={{ width: '100%', height: '34px', borderRadius: '8px' }} />
                  </div>
                  <div className="skeleton-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="skeleton-box" style={{ width: '65%', height: '18px' }} />
                    <div className="skeleton-box" style={{ width: '90%', height: '14px' }} />
                    <div className="skeleton-box" style={{ width: '75%', height: '14px' }} />
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: '14px', marginBottom: '18px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="skeleton-box" style={{ width: '110px', height: '24px' }} />
                ))}
              </div>
              <div className="grid">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="skeleton-box" style={{ width: '48%', height: '20px' }} />
                    <div className="skeleton-box" style={{ width: '100%', height: '42px' }} />
                    <div className="skeleton-box" style={{ width: '80%', height: '14px' }} />
                    <div className="skeleton-box" style={{ width: '65%', height: '14px' }} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {activeTab === 'home' && (
            <>
              <div className="home-overview-row">
                {data.economyRates?.levelCap && (() => {
                  const lc = data.economyRates.levelCap;
                  const maxLevelUsers = (data.userStats || [])
                    .filter(u => (u.level || 1) >= lc.currentCap)
                    .sort((a, b) => (b.xp || 0) - (a.xp || 0) || (a.username || '').localeCompare(b.username || ''));
                  const progressPct = Math.min(100, Math.round((lc.usersAtCap / Math.max(1, lc.usersRequired)) * 100));
                  const marqueeItems = maxLevelUsers.length > 0 ? [...maxLevelUsers, ...maxLevelUsers] : [];
                  const marqueeDuration = Math.max(14, maxLevelUsers.length * 4);

                  return (
                    <div className="overview-panel level-panel">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--accent, #bf94ff)' }}>
                            Global Level Cap: Level {lc.currentCap}
                          </h3>
                          <span style={{ fontSize: '0.78rem', padding: '2px 9px', borderRadius: '999px', background: 'rgba(251, 191, 36, 0.14)', border: '1px solid rgba(251, 191, 36, 0.4)', color: '#fbbf24', fontWeight: 600 }}>
                            Next: Level {lc.nextCap} (+{lc.step})
                          </span>
                        </div>
                        <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          {lc.usersAtCap} / {lc.usersRequired} users ({progressPct}%)
                        </span>
                      </div>

                      <div style={{ width: '100%', height: '8px', background: 'var(--bg-color)', borderRadius: '999px', overflow: 'hidden', marginBottom: '10px' }}>
                        <div
                          style={{
                            width: `${progressPct}%`,
                            height: '100%',
                            background: 'var(--accent)',
                            borderRadius: '999px',
                            transition: 'width 0.4s ease',
                          }}
                        />
                      </div>

                      {maxLevelUsers.length > 0 ? (
                        <div className="level-cap-marquee-wrapper" style={{ padding: '6px 10px' }}>
                          <span className="level-cap-marquee-label">At cap:</span>
                          <div className="level-cap-marquee">
                            <div
                              className="level-cap-marquee-track"
                              style={{ animationDuration: `${marqueeDuration}s` }}
                            >
                              {marqueeItems.map((u, idx) => (
                                <span key={`${u.username}-${idx}`} className="level-cap-user-pill" style={{ padding: '3px 10px', fontSize: '0.8rem' }}>
                                  <strong>{u.username}</strong>
                                  <span style={{ color: '#fbbf24', fontSize: '0.85em' }}>{u.level}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                          No users at Level {lc.currentCap} yet. Be the first to help unlock Level {lc.nextCap}.
                        </div>
                      )}
                    </div>
                  );
                })()}

                {(() => {
                  const activeGlobalCooldowns = [];
                  if (data.cooldowns?.command) {
                    Object.keys(data.cooldowns.command).forEach(key => {
                      if (key.startsWith('GLOBAL_')) {
                        const cmdName = key.replace('GLOBAL_', '');
                        const startTime = data.cooldowns.command[key];
                        const cmdConfig = data.defaultCommands?.find(c => c.command === cmdName);
                        let cdDuration = 0;
                        if (cmdConfig && cmdConfig.settings?.global_chat_cooldown) {
                          cdDuration = Number(cmdConfig.settings.global_chat_cooldown);
                        } else if (cmdConfig && cmdConfig.settings?.cooldown) {
                          cdDuration = Number(cmdConfig.settings.cooldown);
                        }
                        
                        if (cdDuration > 0) {
                          const expiresAt = startTime + cdDuration;
                          if (expiresAt > currentTime) {
                            activeGlobalCooldowns.push({
                              name: cmdName,
                              type: 'Command',
                              timeLeft: Math.ceil((expiresAt - currentTime) / 1000)
                            });
                          }
                        }
                      }
                    });
                  }

                  if (data.cooldowns?.playsound) {
                    Object.keys(data.cooldowns.playsound).forEach(cmdName => {
                      const startTime = data.cooldowns.playsound[cmdName];
                      const soundObj = data.sounds?.find(s => s.command === cmdName);
                      let cdDuration = 10000;
                      if (soundObj?.customCooldown !== undefined) {
                        cdDuration = Number(soundObj.customCooldown);
                      } else if (data.rewards?.playsound_cooldown) {
                        cdDuration = Number(data.rewards.playsound_cooldown);
                      }
                      
                      const expiresAt = startTime + cdDuration;
                      if (expiresAt > currentTime) {
                        activeGlobalCooldowns.push({
                          name: cmdName,
                          type: 'Sound',
                          timeLeft: Math.ceil((expiresAt - currentTime) / 1000)
                        });
                      }
                    });
                  }

                  activeGlobalCooldowns.sort((a, b) => b.timeLeft - a.timeLeft);

                  return (
                    <div className="overview-panel">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Clock size={16} color="#bf94ff" /> Active Global Cooldowns
                        </h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {activeGlobalCooldowns.length} active
                        </span>
                      </div>
                      {activeGlobalCooldowns.length === 0 ? (
                        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                          No commands are currently on global cooldown. Ready to use in chat.
                        </p>
                      ) : (
                        <div className="cooldown-mini-list">
                          {activeGlobalCooldowns.map(cd => (
                            <div key={cd.name} className="cooldown-mini-item">
                              <span style={{ fontWeight: 600, color: 'var(--accent)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cd.name}</span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                <span style={{ background: cd.type === 'Sound' ? '#9146FF' : '#00C851', color: 'white', padding: '1px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700 }}>{cd.type}</span>
                                <span style={{ color: '#ff4444', fontWeight: 700 }}>{cd.timeLeft}s</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              <PointStreams streams={data.pointStreams} currentTime={currentTime} onOpenUser={openUserProfile} />

              <div className="home-sub-tabs">
                <div className="home-sub-tab-list" role="tablist" aria-label="Home sections">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={homeSection === 'user'}
                    className={`home-sub-tab${homeSection === 'user' ? ' active' : ''}`}
                    onClick={() => setHomeSection('user')}
                  >
                    User Commands ({filteredDefaults.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={homeSection === 'admin'}
                    className={`home-sub-tab${homeSection === 'admin' ? ' active' : ''}`}
                    onClick={() => setHomeSection('admin')}
                  >
                    Admin Commands ({filteredAdmin.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={homeSection === 'custom'}
                    className={`home-sub-tab${homeSection === 'custom' ? ' active' : ''}`}
                    onClick={() => setHomeSection('custom')}
                  >
                    Custom Commands ({filteredCustoms.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={homeSection === 'rewards'}
                    className={`home-sub-tab${homeSection === 'rewards' ? ' active' : ''}`}
                    onClick={() => setHomeSection('rewards')}
                  >
                    Rewards
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={homeSection === 'faq'}
                    className={`home-sub-tab${homeSection === 'faq' ? ' active' : ''}`}
                    onClick={() => setHomeSection('faq')}
                  >
                    FAQ
                  </button>
                </div>
                {(homeSection === 'user' || homeSection === 'admin' || homeSection === 'custom') && (
                  <span className="home-sub-hint">Click any card to copy</span>
                )}
              </div>

              {homeSection === 'rewards' && data.rewards && Object.keys(data.rewards).length > 0 && (
            <div className="section rewards-section">
              <div className="grid">
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Subscription</h3></div>
                  <div className="card-body"><span className="stat-value">{data.rewards.sub} pts</span></div>
                </div>
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Bits</h3></div>
                  <div className="card-body"><span className="stat-value">{data.rewards.bits} pts per bit</span></div>
                </div>
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Gift Sub{data.rewards.giftsub_cap ? ` (max reward ${data.rewards.giftsub_cap.toLocaleString()})` : ''}</h3></div>
                  <div className="card-body"><span className="stat-value">({data.rewards.giftsub} × total gifted subs) {data.rewards.giftsub_scaling ? `+ ((total gifted subs × total gifted subs) × ${data.rewards.giftsub_scaling} )` : ''} </span></div>
                </div>
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Max Buff Bonus (Gamble/Bets)</h3></div>
                  <div className="card-body"><span className="stat-value">{data.rewards.active_action_bonus_cap ? data.rewards.active_action_bonus_cap.toLocaleString() : '5,000'} pts</span></div>
                </div>
                <div className="card">
                        <div className="card-header"><h3 className="card-title">Watch Streak{data.rewards.watchstreak_cap ? ` (max reward ${data.rewards.watchstreak_cap.toLocaleString()})` : ''}</h3></div>
                  <div className="card-body"><span className="stat-value">{data.rewards.watchstreak} {data.rewards.watchstreak_scaling ? `+ ((streak amount × streak amount / 3 ) × ${data.rewards.watchstreak_scaling} )` : ''} </span></div>
                </div>
                <div className="card">
                  <div className="card-header"><h3 className="card-title" title="triggered when someone sub,re-sub,gift sub or donate bits" style={{ cursor: 'help', borderBottom: '1px dotted var(--text-muted)', display: 'inline-block' }}>Raffle Points</h3></div>
                  <div className="card-body"><span className="stat-value">{data.rewards.raffle_min} - {data.rewards.raffle_max} pts</span></div>
                </div>
                <div className="card">
                  <div className="card-header"><h3 className="card-title" title="triggered when someone sub,re-sub,gift sub or donate bits" style={{ cursor: 'help', borderBottom: '1px dotted var(--text-muted)', display: 'inline-block' }}>Multi-Raffle Winners</h3></div>
                  <div className="card-body"><span className="stat-value">{data.rewards.multiraffle_min} - {data.rewards.multiraffle_max} winners</span></div>
                </div>
                <div className="card">
                  <div className="card-header"><h3 className="card-title">Reward: Chat Cooldown (mins)</h3></div>
                  <div className="card-body"><span className="stat-value">{data.rewards.chat_cooldown} mins</span></div>
                </div>
                {data.economyRates && (
                  <>
                    <div className="card">
                      <div className="card-header"><h3 className="card-title">Point Gain Level Bonus</h3></div>
                      <div className="card-body"><span className="stat-value">{((data.economyRates.lvl_bonus_rate || 0.001) * 100).toFixed(1)}% per level</span></div>
                    </div>
                    <div className="card">
                      <div className="card-header"><h3 className="card-title">Legendary Catch Bonus</h3></div>
                      <div className="card-body"><span className="stat-value">+{data.economyRates.leg_bonus_rate || 0.01}% per level</span></div>
                    </div>
                    <div className="card">
                      <div className="card-header"><h3 className="card-title">Rare Catch Bonus</h3></div>
                      <div className="card-body"><span className="stat-value">+{data.economyRates.rare_bonus_rate || 0.05}% per level</span></div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
       
          {homeSection === 'user' && (
          <div className="section">
            <div className="section-content">
              <div className="grid">
                {filteredDefaults.map(cmd => (
                  <div key={cmd.command} className="card command-card" onClick={() => copyToClipboard(cmd.command, cmd.command)}>
                    {copiedId === cmd.command && <div className="copy-toast">Copied!</div>}
                    <div className="card-header" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      <h3 className="card-title" style={{ margin: 0 }}>{cmd.command}</h3>
                      {cmd.isDisabled && <span style={{ background: '#ff4444', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Disabled</span>}
                      {cmd.isSubOnly && <span style={{ background: '#9146FF', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Sub Only</span>}
                      {cmd.isOfflineOnly && <span style={{ background: '#555', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Offline Only</span>}
                      <Copy size={18} className="copy-icon" style={{ marginLeft: 'auto' }} />
                    </div>
                    <div className="card-scroll-content">
                      {commandInstructions[cmd.command] && (
                        <div className="card-instruction">{commandInstructions[cmd.command]}</div>
                      )}
                      {(() => {
                        const aliases = Object.keys(builtInAliases).filter(alias => builtInAliases[alias] === cmd.command);
                        if (aliases.length > 0) {
                          return (
                            <div className="card-instruction" style={{ marginTop: '5px', color: 'var(--text-muted)', fontSize: '0.9em' }}>
                              <strong>Aliases: </strong> {aliases.join(', ')}
                            </div>
                          );
                        }
                        return null;
                      })()}
                      {renderAllowedUsers(cmd.command)}
                      <div className="card-body">
                        {Object.entries(cmd.settings).map(([key, val]) => {
                          let displayVal = val !== undefined ? val : 'Default';
                          if (val !== undefined && key === 'max_timeout' && !isNaN(val)) {
                            displayVal = Number(val) > 0 ? `${Number(val)}s` : 'Unlimited';
                          } else if (val !== undefined && (key.toLowerCase().includes('cooldown') || key.toLowerCase().includes('duration')) && !isNaN(val)) {
                            displayVal = `${(Number(val) / 1000).toFixed(1).replace(/\.0$/, '')}s`;
                          }
                          
                          let displayKey = key;
                          if (key === 'global_chat_cooldown') {
                            displayKey = 'Global Cooldown';
                          } else if (key === 'cooldown') {
                            displayKey = 'User Cooldown';
                          } else if (key === 'max_timeout') {
                            displayKey = 'Max Timeout';
                          } else if (key === 'max_limit') {
                            displayKey = 'Max Limit';
                          } else if (key === 'max_combo') {
                            displayKey = 'Max Combo';
                          } else {
                            displayKey = key.charAt(0).toUpperCase() + key.slice(1);
                          }

                          let isGlobalCd = false;
                          let globalCdLeft = 0;
                          if (displayKey === 'Global Cooldown' && data.cooldowns?.command) {
                            const startTime = data.cooldowns.command[`GLOBAL_${cmd.command}`];
                            if (startTime) {
                              const cdDuration = Number(val); // ensure val is a number
                              const expiresAt = startTime + cdDuration;
                              if (expiresAt > currentTime) {
                                isGlobalCd = true;
                                globalCdLeft = Math.ceil((expiresAt - currentTime) / 1000);
                              }
                            }
                          }

                          return (
                            <div className="stat-row" key={key}>
                              <span className="stat-label">{displayKey}:</span>
                              <span className="stat-value">
                                {displayVal}
                                {isGlobalCd && (
                                  <span style={{ marginLeft: '10px', color: '#ff4444', fontSize: '0.85em', fontWeight: 'bold' }}>
                                    ({globalCdLeft}s left)
                                  </span>
                                )}
                              </span>
                            </div>
                          );
                        })}
                        {cmd.command === '!showemote' && data.emoteModifiers && Object.keys(data.emoteModifiers).length > 0 && (
                          <div style={{ marginTop: '15px' }}>
                            <h4 style={{ margin: '0 0 10px 0', color: 'var(--accent)', borderBottom: '1px solid var(--border)', paddingBottom: '4px' }}>Available Modifiers</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {[
                                { key: 'wide', desc: 'Stretches emote horizontally' },
                                { key: 'cursed', desc: 'Grayscale and distorted' },
                                { key: 'flipx', desc: 'Flips horizontally' },
                                { key: 'flipy', desc: 'Flips vertically' },
                                { key: 'bounce', desc: 'Bounces up and down' },
                                { key: 'leave', desc: 'Slides out' },
                                { key: 'arrive', desc: 'Slides in' },
                                { key: 'jam', desc: 'Tilts back and forth' },
                                { key: 'rainbow', desc: 'Rainbow hue effect' },
                                { key: 'hyper', desc: 'Deep fried + fast shaking effect' }
                              ].map(mod => {
                                const modData = data.emoteModifiers[mod.key] || {};
                                return (
                                  <div className="stat-row" key={mod.key} title={mod.desc} style={{ cursor: 'help' }}>
                                    <span className="stat-label" style={{ borderBottom: '1px dotted var(--text-muted)' }}>{mod.key}:</span>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                      <span className="stat-value">+{modData.cost || 0} pts</span>
                                      {modData.isDisabled ? (
                                        <span style={{ background: '#ff4444', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.70em', fontWeight: 'bold' }}>Disabled</span>
                                      ) : (
                                        <span style={{ background: '#00C851', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.70em', fontWeight: 'bold' }}>Enabled</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {filteredDefaults.length === 0 && <p style={{color: 'var(--text-muted)'}}>No default commands found.</p>}
              </div>
            </div>
          </div>
          )}

          {homeSection === 'admin' && (
          <div className="section">
            <div className="section-content">
              <div className="grid">
                {filteredAdmin.map(cmd => (
                  <div key={cmd.command} className="card command-card" onClick={() => copyToClipboard(cmd.command, cmd.command)}>
                    {copiedId === cmd.command && <div className="copy-toast">Copied!</div>}
                    <div className="card-header" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      <h3 className="card-title" style={{ margin: 0 }}>{cmd.command}</h3>
                      <span style={{ background: '#e53e3e', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Admin</span>
                      {cmd.isDisabled && <span style={{ background: '#ff4444', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Disabled</span>}
                      {cmd.isSubOnly && <span style={{ background: '#9146FF', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Sub Only</span>}
                      {cmd.isOfflineOnly && <span style={{ background: '#555', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Offline Only</span>}
                      <Copy size={18} className="copy-icon" style={{ marginLeft: 'auto' }} />
                    </div>
                    <div className="card-scroll-content">
                      {commandInstructions[cmd.command] && (
                        <div className="card-instruction">{commandInstructions[cmd.command]}</div>
                      )}
                      {(() => {
                        const aliases = Object.keys(builtInAliases).filter(alias => builtInAliases[alias] === cmd.command);
                        if (aliases.length > 0) {
                          return (
                            <div className="card-instruction" style={{ marginTop: '5px', color: 'var(--text-muted)', fontSize: '0.9em' }}>
                              <strong>Aliases: </strong> {aliases.join(', ')}
                            </div>
                          );
                        }
                        return null;
                      })()}
                      {renderAllowedUsers(cmd.command)}
                      <div className="card-body">
                        {cmd.settings && Object.entries(cmd.settings).map(([key, val]) => {
                          let displayVal = val !== undefined ? val : 'Default';
                          if (val !== undefined && (key.toLowerCase().includes('cooldown') || key.toLowerCase().includes('duration')) && !isNaN(val)) {
                            displayVal = `${(Number(val) / 1000).toFixed(1).replace(/\.0$/, '')}s`;
                          }
                          return (
                            <div className="stat-row" key={key}>
                              <span className="stat-label">{key}:</span>
                              <span className="stat-value">{displayVal}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
                {filteredAdmin.length === 0 && <p style={{color: 'var(--text-muted)'}}>No admin commands found.</p>}
              </div>
            </div>
          </div>
          )}

          {homeSection === 'custom' && (
          <div className="section">
            <div className="section-content">
              <div className="grid">
                {filteredCustoms.map(cmd => (
                  <div key={cmd.command} className="card command-card" onClick={() => copyToClipboard(cmd.command, cmd.command)}>
                    {copiedId === cmd.command && <div className="copy-toast">Copied!</div>}
                    <div className="card-header" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                      <h3 className="card-title" style={{ margin: 0 }}>{cmd.command}</h3>
                      {cmd.isDisabled && <span style={{ background: '#ff4444', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Disabled</span>}
                      {cmd.isSubOnly && <span style={{ background: '#9146FF', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Sub Only</span>}
                      {cmd.isOfflineOnly && <span style={{ background: '#555', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75em', fontWeight: 'bold' }}>Offline Only</span>}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
                        <span className="badge">{cmd.cost} pts</span>
                        <Copy size={18} className="copy-icon" />
                      </div>
                    </div>
                    <div className="card-scroll-content">
                      <div className="card-body">
                        {cmd.action}
                      </div>
                    </div>
                  </div>
                ))}
                {filteredCustoms.length === 0 && <p style={{color: 'var(--text-muted)'}}>No custom commands found.</p>}
              </div>
            </div>
          </div>
          )}

          {homeSection === 'faq' && (
          <div className="section faq-section">
            <div className="section-content">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="card">
                  <h3 className="card-title" style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>How much points do I get?</h3>
                  <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    {data?.watchBanner?.enabled && data?.watchBanner?.channel && (
                      <>
                        <p style={{ margin: 0 }}>
                          Watch{' '}
                          <a
                            href={`https://www.twitch.tv/${encodeURIComponent(data.watchBanner.channel)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: 'var(--accent)', fontWeight: 700 }}
                          >
                            twitch.tv/{data.watchBanner.channel}
                          </a>{' '}
                          to earn points every <strong>{data.watchBanner.intervalMinutes} minutes</strong>:
                        </p>
                        <ul style={{ paddingLeft: '20px', margin: 0 }}>
                          <li><strong>Verified Subscribers:</strong> {Number(data.watchBanner.subPoints || 0).toLocaleString()} points every {data.watchBanner.intervalMinutes} mins</li>
                          <li><strong>Non-Subs / Lurkers:</strong> {Number(data.watchBanner.nonsubPoints || 0).toLocaleString()} points every {data.watchBanner.intervalMinutes} mins</li>
                        </ul>
                        {data.watchBanner.chatNote && (
                          <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)', fontSize: '0.9em' }}>
                            {data.watchBanner.chatNote}
                          </p>
                        )}
                      </>
                    )}
                    <p style={{ margin: data?.watchBanner?.enabled ? '8px 0 0 0' : 0 }}>
                      Chatting in stream every {data?.rewards?.chat_cooldown || 25} minutes (when legacy chat rewards are active):
                    </p>
                    <ul style={{ paddingLeft: '20px', margin: 0 }}>
                      <li><strong>Subs:</strong> {data?.rewards?.chat_sub || 1500} points</li>
                      <li><strong>Non-subs:</strong> {data?.rewards?.chat_nonsub || 1000} points</li>
                    </ul>
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title" style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>How does spam protection work?</h3>
                  <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '10px' }}>
                    <div>
                      <strong>First-Time Warnings:</strong>
                      <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)' }}>Chatters who spam commands for the first time during a stream will now receive a warning instead of an immediate deduction of points and command block. The warning system resets automatically every time a new stream starts.</p>
                    </div>
                    <div>
                      <strong>Progressive Punishments:</strong>
                      <p style={{ margin: '4px 0 0 0', color: 'var(--text-muted)' }}>If you ignore the warning, you will lose points and receive a command timeout. Furthermore, continuing to try and spam commands while you are timed out will result in even more points lost and your timeout duration being extended!</p>
                    </div>
                    <div>
                      <strong>Detection limits:</strong>
                      <ul style={{ paddingLeft: '20px', margin: '4px 0 0 0', color: 'var(--text-muted)' }}>
                        <li><strong>Same Command Limits (e.g. 3 times in 60s):</strong> If you repeatedly use the exact same command over and over again (like using !gamble 4 times in 60 seconds), you will receive a timeout.</li>
                        <li><strong>Different Command Limits (e.g. 5 times in 5s):</strong> If you rapidly fire many different commands back-to-back (like using !fish, !points, !inv, !use, !gamble, and !duel all within 5 seconds), you will also receive a timeout.</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title" style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>How long do I have to wait so I won't get flagged as a spammer?</h3>
                  <div className="card-body" style={{ marginTop: '10px' }}>
                    <p style={{ margin: 0 }}>Just wait 1 minute between every command (except for !join and !shoot, which are exempt).</p>
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title" style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>What does leveling do?</h3>
                  <div className="card-body" style={{ marginTop: '10px' }}>
                    <p style={{ margin: 0 }}>Levels increase the amount of points you earn (except for gambling, subs, resubs, bits, and redeeming watch streaks). It also increases your chance to catch legendary fish and rare fish per level.</p>
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title" style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>How does the Max Level Cap system work?</h3>
                  <div className="card-body" style={{ marginTop: '10px' }}>
                    {(() => {
                      const lc = data.economyRates?.levelCap;
                      const baseCap = lc?.baseCap ?? 100;
                      const step = lc?.step ?? 10;
                      const maxUsers = lc?.maxUsers ?? 16;
                      const currentCap = lc?.currentCap ?? baseCap;
                      const nextCap = lc?.nextCap ?? (currentCap + step);
                      return (
                        <ul style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <li><strong>Community-Unlocked Cap:</strong> Everyone shares a global max level starting at <strong>Level {baseCap}</strong> (currently <strong>Level {currentCap}</strong>).</li>
                          <li><strong>Raising the Cap:</strong> When enough users reach the current cap, the max level increases by <strong>+{step} levels</strong> for everyone (next unlock: <strong>Level {nextCap}</strong>).</li>
                          <li><strong>Scaling Requirement:</strong> The number of users needed at the cap <strong>doubles</strong> each milestone (1 → 2 → 4 → 8{maxUsers > 0 ? ` → up to ${maxUsers} max` : ' → ...'}).</li>
                          <li><strong>No Wasted Points:</strong> Running <code>!lvlup all</code> automatically stops at the current cap and only spends the exact points needed—any leftover points stay in your balance.</li>
                        </ul>
                      );
                    })()}
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title" style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>Why isn't the bot responding to a command?</h3>
                  <div className="card-body" style={{ marginTop: '10px' }}>
                    <p style={{ margin: 0 }}>If the bot doesn't respond to a specific command regardless of who uses it, that means the command is currently on a <strong>Global Cooldown</strong>. You'll need to wait for the cooldown to expire before the command can be used again.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          )}
          </>
          )}

          {activeTab === 'sounds' && (
            <div className="section">
            <div className="section-header-flex " onClick={() => toggleSection('sounds')} style={{marginBottom: '16px'}}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', fontSize: '1.4rem' }}>
                {collapsed.sounds ? <ChevronRight size={24} style={{marginRight: '8px', flexShrink: 0}} /> : <ChevronDown size={24} style={{marginRight: '8px', flexShrink: 0}} />}
                <Volume2 size={24} style={{marginRight: '8px', flexShrink: 0}}/>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Available Playsounds ({filteredSounds.length})</span>
              </h2>
              {!collapsed.sounds && (
                <div className="sort-controls" onClick={(e) => e.stopPropagation()} style={{ marginTop: '5px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
                  <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <div style={{display:'flex', alignItems:'center', gap:'5px'}} title="Lower or higher pitch. The sound keeps the same length.">
                      <label style={{ color: 'var(--text-muted)' }}>Pitch:</label>
                      <input
                        type="range"
                        min={pitchRange.min}
                        max={pitchRange.max}
                        step="0.05"
                        value={selectedPitch}
                        onChange={(e) => setPitch(Number(parseFloat(e.target.value).toFixed(2)))}
                        style={{ width: '110px', cursor: 'pointer' }}
                      />
                      <span style={{ color: 'white', minWidth: '40px' }}>{selectedPitch.toFixed(2)}</span>
                      {/* Always rendered so the layout doesn't shift; dimmed when there's nothing to reset */}
                      <button
                        onClick={() => setPitch(1)}
                        disabled={selectedPitch === 1}
                        style={{ background: 'var(--bg-secondary)', color: 'white', border: '1px solid var(--border-color)', padding: '3px 8px', borderRadius: '4px', cursor: selectedPitch === 1 ? 'default' : 'pointer', opacity: selectedPitch === 1 ? 0.4 : 1 }}
                      >
                        Reset
                      </button>
                    </div>
                    <div style={{display:'flex', alignItems:'center', gap:'5px'}}>
                      <label style={{ color: 'var(--text-muted)' }}>Categories:</label>
                      <div style={{ position: 'relative' }}>
                        <input 
                          value={soundCategoryInput} 
                          onChange={(e) => {
                            setSoundCategoryInput(e.target.value);
                            setShowCategoryDropdown(true);
                          }}
                          onFocus={() => setShowCategoryDropdown(true)}
                          onBlur={() => setTimeout(() => setShowCategoryDropdown(false), 200)}
                          placeholder="Type or select..."
                          style={{ background: 'var(--bg-secondary)', color: 'white', border: '1px solid var(--border-color)', padding: '5px 10px', borderRadius: '4px', width: '150px' }}
                        />
                        {showCategoryDropdown && (
                          <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '4px', zIndex: 10, maxHeight: '200px', overflowY: 'auto', marginTop: '4px' }}>
                            {uniqueCategories.filter(c => c !== 'All' && !soundCategoryFilters.includes(c) && c.toLowerCase().includes(soundCategoryInput.toLowerCase())).map(cat => (
                              <div 
                                key={cat}
                                style={{ padding: '8px 10px', cursor: 'pointer', color: 'white' }}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setSoundCategoryFilters(prev => [...prev, cat]);
                                  setSoundCategoryInput('');
                                  setShowCategoryDropdown(false);
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#333'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                              >
                                {cat}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{display:'flex', alignItems:'center', gap:'5px'}}>
                      <label style={{ color: 'var(--text-muted)' }}>Sort by:</label>
                      <select 
                        value={soundSortBy} 
                        onChange={(e) => setSoundSortBy(e.target.value)}
                        style={{ background: 'var(--bg-secondary)', color: 'white', border: '1px solid var(--border-color)', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
                      >
                        {hasPlayCounts && <option value="plays-desc">Most Played</option>}
                        <option value="date-desc">Date (Newest)</option>
                        <option value="date-asc">Date (Oldest)</option>
                        <option value="name-asc">Name (A-Z)</option>
                        <option value="name-desc">Name (Z-A)</option>
                      </select>
                    </div>
                  </div>
                  {soundCategoryFilters.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', justifyContent: 'flex-end', maxWidth: '400px' }}>
                      {soundCategoryFilters.map(filter => (
                        <span key={filter} style={{ background: 'var(--accent-color, #c97cff)', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', color: '#fff' }}>
                          {filter}
                          <button onClick={(e) => { e.stopPropagation(); setSoundCategoryFilters(prev => prev.filter(f => f !== filter)); }} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: 0, fontSize: '14px', lineHeight: '1' }}>&times;</button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className={`section-content ${collapsed.sounds ? 'collapsed' : ''}`}>
              <div className="grid">
                {filteredSounds.map(soundObj => {
                  const sound = soundObj.filename;
                  const soundName = sound.split('.').slice(0, -1).join('.');
                  const commandStr = selectedPitch !== 1 ? `!playsound ${soundName} ${selectedPitch}` : `!playsound ${soundName}`;
                  return (
                    <div key={sound} className="card sound-card" onClick={() => copyToClipboard(commandStr, sound)}>
                      {copiedId === sound && <div className="copy-toast">Copied!</div>}
                      <button className="play-button" onClick={(e) => { e.stopPropagation(); playSound(sound); }}>
                        {playingSound === sound ? <Pause fill="white" /> : <Play fill="white" />}
                      </button>
                      <div className="sound-info">
                        <p className="sound-name" title={soundName}>{soundName}</p>
                        <p className="sound-command">{commandStr}</p>
                        <div style={{ display: 'flex', gap: '5px', marginTop: '4px', flexWrap: 'wrap' }}>
                          {(soundObj.categories || (soundObj.category ? [soundObj.category] : ['Uncategorized'])).map(cat => (
                            <span 
                              key={cat}
                              title="Add to filter"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!soundCategoryFilters.includes(cat)) {
                                  setSoundCategoryFilters(prev => [...prev, cat]);
                                }
                              }}
                              style={{ fontSize: '0.7rem', background: 'rgba(201, 124, 255, 0.2)', color: 'var(--accent-color, #c97cff)', padding: '2px 6px', borderRadius: '4px', cursor: 'pointer', border: '1px solid rgba(201, 124, 255, 0.4)' }}
                              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(201, 124, 255, 0.4)'}
                              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(201, 124, 255, 0.2)'}
                            >
                              {cat}
                            </span>
                          ))}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '5px' }}>
                            {soundObj.plays > 0 && <span title="Times played in chat since December 31, 2026" style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.08)', color: 'var(--text-muted)', padding: '2px 6px', borderRadius: '4px' }}>{soundObj.plays.toLocaleString('en-US')} {soundObj.plays === 1 ? 'play' : 'plays'}</span>}
                            {soundObj.isOfflineOnly && <span style={{ fontSize: '0.7rem', background: '#555', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>Offline Only</span>}
                            {soundObj.customCost && <span style={{ fontSize: '0.7rem', background: 'rgba(255,170,0,0.2)', color: '#ffaa00', padding: '2px 6px', borderRadius: '4px' }}>Cost: {soundObj.customCost}</span>}
                            {(() => {
                              const startTime = data.cooldowns?.playsound?.[soundObj.command];
                              if (startTime) {
                                const cdDuration = soundObj.customCooldown !== undefined ? Number(soundObj.customCooldown) : (data.rewards?.playsound_cooldown || 10000);
                                const expiresAt = startTime + cdDuration;
                                if (expiresAt > currentTime) {
                                  return (
                                    <span style={{ fontSize: '0.7rem', background: 'rgba(255,68,68,0.2)', color: '#ff4444', padding: '2px 6px', borderRadius: '4px' }}>
                                      CD: {Math.ceil((expiresAt - currentTime) / 1000)}s
                                    </span>
                                  );
                                }
                              }
                              return null;
                            })()}
                            {soundObj.customCooldown && <span style={{ fontSize: '0.7rem', background: 'rgba(46,139,87,0.2)', color: '#2e8b57', padding: '2px 6px', borderRadius: '4px' }}>CD: {!isNaN(soundObj.customCooldown) ? `${(Number(soundObj.customCooldown) / 1000).toFixed(1).replace(/\.0$/, '')}s` : `${soundObj.customCooldown}ms`}</span>}
                          </div>
                        </div>
                      </div>
                      <Copy size={18} className="copy-icon" />
                    </div>
                  )
                })}
                {filteredSounds.length === 0 && <p style={{color: 'var(--text-muted)'}}>No sounds found.</p>}
              </div>
            </div>
          </div>

          )}

          {activeTab === 'stats' && (
            <Leaderboards
              userStats={data.userStats}
              emoteStats={data.emoteStats}
              emoteUsageStats={data.emoteUsageStats}
              statsSort={statsSort}
              setStatsSort={setStatsSort}
              view={leaderboardView}
              setView={setLeaderboardView}
              onOpenUser={openUserProfile}
            />
          )}

          {activeTab === 'items' && (
            <ItemsDirectory items={data.items} rarities={data.rarities} />
          )}

          {activeTab === 'contribute' && (
          <Submissions twitchUser={twitchUser} twitchToken={twitchToken} apiUrl={apiUrl} />
        )}

        {activeTab === 'feedback' && (
            <Feedback
              twitchUser={twitchUser}
              twitchToken={twitchToken}
              twitchClientId={twitchClientId}
              apiUrl={apiUrl}
            />
          )}

        {activeTab === 'inventory' && (
            <UserInventory inventory={data.inventory} items={data.items} activeEffects={data.activeEffects} userModifiers={data.userModifiers} pendingFish={data.pendingFish} userStats={data.userStats} economyRates={data.economyRates} twitchUser={twitchUser} spamProtectedUsers={data.spamProtectedUsers} apiUrl={apiUrl} initialUsername={routeUsername} />
          )}

        {activeTab === 'patch-notes' && (
            <PatchNotes />
          )}
        </>
      )}
      </div>
    </div>
  );
}

export default App;
