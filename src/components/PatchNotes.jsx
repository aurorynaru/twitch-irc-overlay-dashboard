import React from 'react';
import { Shield, Fish, Volume2, Sparkles } from 'lucide-react';

const PatchNotes = () => {
  return (
    <div className="pn-wrap">
      <div className="pn-head">
        <h2 style={{ margin: '0 0 6px 0', border: 'none', padding: 0, fontSize: '1.5rem', cursor: 'default' }}>
          Patch Notes
        </h2>
        <p className="pn-subtitle">Bot updates, balance changes, and dashboard improvements.</p>
      </div>

      <article className="pn-entry">
        <div className="pn-meta">
          <div className="pn-date">December 31, 2026</div>
          <span className="pn-tag pn-tag-accent">Major Update</span>
        </div>
        <div className="pn-body">
          <h3 className="pn-title">
            <Sparkles size={20} color="#bf94ff" /> Dynamic Level Cap, Emote Stats, Balance &amp; Dashboard Revamp
          </h3>

          <h4 className="pn-group">Dynamic Global Level Cap</h4>
          <ul className="pn-list">
            <li><strong>Community-Unlocked Cap:</strong> Base max level starts at Level 100 and rises by +10 each milestone as more users reach the cap (required users double every milestone).</li>
            <li><strong>Exact Spend on Level Up:</strong> <code>!lvlup all</code> stops automatically at the current cap without spending extra points.</li>
            <li><strong>Live Progress on Home:</strong> Added a live Global Level Cap progress bar, scrolling max-level user marquee, and FAQ breakdown.</li>
          </ul>

          <h4 className="pn-group">Emote Tracking &amp; Commands</h4>
          <ul className="pn-list">
            <li><strong>Emotes Per Minute:</strong> Added <code>!epm</code> (aliases: <code>!emoteperminute</code>, <code>!ecmoteperminute</code>) to check how many messages used an emote in the last 60 seconds or view top emotes.</li>
            <li><strong>Bet Alias:</strong> Added <code>!closebet</code> as an alias for <code>!betstop</code>.</li>
            <li><strong>Most Used Emotes:</strong> Added a Most Used Emotes leaderboard with emote images and dedicated emote search.</li>
            <li><strong>Command History:</strong> Added a Commands Used tab on User Profiles with inline emote rendering.</li>
          </ul>

          <h4 className="pn-group">Command Limits &amp; Item Balance</h4>
          <ul className="pn-list">
            <li><strong>Wager Clamping:</strong> Added configurable max wager limits on <code>!bet</code>, <code>!duel</code>, and <code>!gamble</code> (amounts over the limit clamp to the max).</li>
            <li><strong>Playsound Combo Limit:</strong> Added a configurable max combo limit (default 5 sounds) on <code>!playsound</code>.</li>
            <li><strong>Shoot Timeout Cap:</strong> Added a configurable max timeout cap on <code>!shoot</code> that clamps single or stacked timeouts to the max seconds.</li>
            <li><strong>Item Exploits &amp; Rounding:</strong> Capped percentage drain, steal, and destroy items at 25%, added a 1-minute / 15% floor on stacked fishing time reductions, fixed shield/mirror/multiplier edge cases, and enforced whole-integer points and stats.</li>
            <li><strong>Whisper Fallback Fix:</strong> Fixed duplicate <code>!use</code> chat responses when whispers are disabled.</li>
          </ul>

          <h4 className="pn-group">Fair Play (Raffles &amp; Duels)</h4>
          <ul className="pn-list">
            <li><strong>Anti-Alt Checks:</strong> Added account-age and chat-activity eligibility checks for <code>!join</code> and <code>!duel</code> to prevent alt-account abuse.</li>
          </ul>

          <h4 className="pn-group">Dashboard Revamp</h4>
          <ul className="pn-list">
            <li><strong>Direct Routes:</strong> Added per-category URLs (<code>/playsounds</code>, <code>/leaderboards</code>, <code>/items</code>, <code>/users/&lt;username&gt;</code>, <code>/contribute</code>, <code>/feedback</code>, <code>/patch-notes</code>).</li>
            <li><strong>Feedback Page:</strong> Added a public <code>/feedback</code> board where logged-in Twitch users can post suggestions or bug reports (with optional anonymous display), upvote or downvote posts, filter by category and status, and read admin notes.</li>
            <li><strong>Earn Points for Feedback:</strong> Helpful suggestions and bug reports on <code>/feedback</code> can be rewarded with points by an admin. Rewarded posts show how many points they earned.</li>
            <li><strong>New Navigation &amp; Layouts:</strong> Replaced the header dropdown with a two-tier horizontal tab bar and redesigned Home, User Profiles (sticky profile sidebar and scrollable tables), and Leaderboards (clickable #1 leader cards and single sortable table).</li>
          </ul>
        </div>
      </article>

      <article className="pn-entry">
        <div className="pn-meta">
          <div className="pn-date">October 4, 2026</div>
          <span className="pn-tag pn-tag-accent">Playsounds</span>
        </div>
        <div className="pn-body">
          <h3 className="pn-title">
            <Volume2 size={20} color="#bf94ff" /> Playsound Combos &amp; Speed
          </h3>
          <ul className="pn-list">
            <li><strong>Combos:</strong> Play multiple sounds in one message and they will play one after another. Example: <code>!playsound sound1 sound2</code></li>
            <li><strong>Speed:</strong> Add a number after a sound to change its speed. Higher is faster and higher pitched, lower is slower and deeper. Example: <code>!playsound sound1 2 sound2 0.5</code></li>
          </ul>
        </div>
      </article>

      <article className="pn-entry">
        <div className="pn-meta">
          <div className="pn-date">Earlier</div>
          <span className="pn-tag pn-tag-blue">Protection</span>
        </div>
        <div className="pn-body">
          <h3 className="pn-title">
            <Shield size={20} color="#60a5fa" /> Spam Protection
          </h3>
          <p className="pn-lead">Command spam protection</p>
          <ul className="pn-list">
            <li><strong>First-Time Warnings:</strong> Chatters who spam commands for the first time during a stream will now receive a warning instead of an immediate deduction of points and command block. The warning system resets automatically every time a new stream starts.</li>
            <li><strong>Progressive Punishments:</strong> If you ignore the warning, you will lose points and receive a command timeout. Continuing to try and spam commands while you are timed out will result in even more points lost and your timeout duration being extended.</li>
            <li>
              <strong>Detection:</strong> Spam limits are active to prevent focused command spam:
              <ul className="pn-sublist">
                <li><strong>Same Command Limits (e.g. 3 times in 60s):</strong> Repeatedly using the exact same command (like using <code>!gamble</code> 4 times in 60 seconds) triggers a timeout.</li>
                <li><strong>Different Command Limits (e.g. 5 times in 5s):</strong> Rapidly firing many different commands back-to-back (like using <code>!fish</code>, <code>!points</code>, <code>!inv</code>, <code>!use</code>, <code>!gamble</code>, and <code>!duel</code> within 5 seconds) also triggers a timeout.</li>
              </ul>
            </li>
          </ul>
        </div>
      </article>

      <article className="pn-entry pn-entry-last">
        <div className="pn-meta">
          <div className="pn-date">Earlier</div>
          <span className="pn-tag pn-tag-green">Fishing</span>
        </div>
        <div className="pn-body">
          <h3 className="pn-title">
            <Fish size={20} color="#4ade80" /> Fishing Timers
          </h3>
          <p className="pn-lead">The <code>!fish</code> command now reacts to whether the stream is live or offline.</p>
          <ul className="pn-list">
            <li>
              <strong>Split Base Timers:</strong> The fishing cooldown depends on the stream status:
              <ul className="pn-sublist">
                <li><strong>Online:</strong> Cooldown is 60 minutes.</li>
                <li><strong>Offline:</strong> Cooldown is 5 minutes.</li>
              </ul>
            </li>
          </ul>
        </div>
      </article>
    </div>
  );
};

export default PatchNotes;
