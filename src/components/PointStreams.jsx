import { useState } from 'react';

const SCROLL_THRESHOLD = 9;

const formatNumber = (value) => Number(value || 0).toLocaleString();

const formatAgo = (ms) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 60) return seconds < 5 ? 'just now' : `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
};

const formatCountdown = (ms) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

const Stat = ({ label, value, hint, children }) => (
  <div className="point-stat">
    <span className="point-stat-label">{label}</span>
    <strong className="point-stat-value">{value}</strong>
    {children}
    <span className="point-stat-label">{hint}</span>
  </div>
);

const NextPayout = ({ stream, currentTime }) => {
  if (!stream.isLive) return <Stat label="Next payout in" value="Paused" hint="Resumes when live" />;
  if (!stream.nextAwardAt) return <Stat label="Next payout in" value="Soon" hint="While the stream is live" />;

  const timeLeft = Math.max(0, stream.nextAwardAt - currentTime);
  const progress = 100 - Math.min(100, (timeLeft / (stream.intervalMinutes * 60000)) * 100);
  return (
    <Stat
      label="Next payout in"
      value={timeLeft > 0 ? formatCountdown(timeLeft) : 'Any moment'}
      hint="While the stream is live"
    >
      <span className="point-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </span>
    </Stat>
  );
};

const Recipients = ({ latest, onOpenUser }) => {
  const scrolls = latest.recipients.length >= SCROLL_THRESHOLD;
  const unlisted = latest.totalUsers - latest.recipients.length;

  const renderList = (isCopy) => (
    <div className="point-recipient-group" aria-hidden={isCopy || undefined}>
      {latest.recipients.map((user) => (
        <button
          key={user.username}
          type="button"
          tabIndex={isCopy ? -1 : undefined}
          className={`point-recipient${user.isSub ? ' sub' : ''}`}
          onClick={() => onOpenUser(user.username)}
          title={`${user.username}${user.isSub ? ' (sub)' : ''}: view profile`}
        >
          {user.isSub && <span aria-hidden="true">★</span>}
          <strong>{user.username}</strong>
          <span className="point-recipient-amount">+{formatNumber(user.amount)}</span>
        </button>
      ))}
      {unlisted > 0 && <span className="point-unlisted">and {formatNumber(unlisted)} more</span>}
    </div>
  );

  return (
    <div className="level-cap-marquee-wrapper">
      <span className="level-cap-marquee-label point-recipients-label">Rewarded:</span>
      <div className={scrolls ? 'level-cap-marquee' : 'point-recipients-static'}>
        <div
          className={scrolls ? 'level-cap-marquee-track' : undefined}
          style={scrolls ? { animationDuration: `${latest.recipients.length * 3}s` } : undefined}
        >
          {renderList(false)}
          {scrolls && renderList(true)}
        </div>
      </div>
    </div>
  );
};

// The bot sends the watch banner's channel first, so that one opens by default.
const PointStreams = ({ streams = [], currentTime, onOpenUser }) => {
  const [pickedChannel, setPickedChannel] = useState(null);
  if (streams.length === 0) return null;

  const stream = streams.find((s) => s.channel === pickedChannel) || streams[0];
  const { latest } = stream;
  const isPassive = stream.mode === 'passive';
  const rates = `${formatNumber(stream.subPoints)} per sub, ${formatNumber(stream.nonsubPoints)} per non-sub`;
  const subSplit = latest && `${formatNumber(latest.subUsers)} subs, ${formatNumber(latest.nonsubUsers)} non-subs`;

  return (
    <section className="point-streams" aria-label="Latest points">
      <div className="point-streams-header">
        <div className="point-streams-title">
          <h3>Latest Points</h3>
          {streams.length > 1 && (
            <div className="point-streams-switch" role="group" aria-label="Stream">
              {streams.map((s) => (
                <button
                  key={s.channel}
                  type="button"
                  aria-pressed={s.channel === stream.channel}
                  onClick={() => setPickedChannel(s.channel)}
                >
                  {s.isLive && <span className="point-live-dot" role="img" aria-label="Live" />}
                  {s.isMain ? 'Main stream' : s.channel}
                </button>
              ))}
            </div>
          )}
        </div>
        <a
          href={`https://www.twitch.tv/${encodeURIComponent(stream.channel)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="watch-promo-link"
        >
          twitch.tv/{stream.channel}
        </a>
      </div>

      {latest ? (
        <>
          <div className="point-stats">
            <Stat
              label={isPassive ? 'Users rewarded' : 'Chatters rewarded'}
              value={formatNumber(latest.totalUsers)}
              hint={isPassive ? subSplit : `In the last ${stream.windowMinutes} mins`}
            />
            <Stat label="Points given" value={formatNumber(latest.totalPoints)} hint={rates} />
            <Stat
              label={isPassive ? 'Last payout' : 'Latest reward'}
              value={formatAgo(currentTime - latest.awardedAt)}
              hint={isPassive ? `Pays every ${stream.intervalMinutes} mins` : 'For chatting while live'}
            />
            {isPassive ? (
              <NextPayout stream={stream} currentTime={currentTime} />
            ) : (
              <Stat
                label="Earn again after"
                value={`${stream.intervalMinutes} mins`}
                hint="Each chatter has their own timer"
              />
            )}
          </div>
          <Recipients key={stream.channel} latest={latest} onOpenUser={onOpenUser} />
        </>
      ) : (
        <p className="point-streams-empty">
          {stream.isLive ? 'No points given recently. ' : 'The stream is offline. '}
          {isPassive
            ? `While it is live, everyone in chat earns points every ${stream.intervalMinutes} mins`
            : 'While it is live, you earn points by chatting'}
          {` (${rates}).`}
        </p>
      )}
    </section>
  );
};

export default PointStreams;
