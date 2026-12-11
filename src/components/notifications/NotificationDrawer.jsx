import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, ArrowLeft, ArrowRight, Bell, BellOff, Building2, CheckCheck, CreditCard, Download, PlugZap, Send, Users, Webhook, Workflow } from 'lucide-react';
import { useApp } from '../../context/useApp';
import { fmtDateTime, relTime } from '../../utils/dates';
import { num } from '../../utils/format';
import { BaseDrawer } from '../drawers';
import { Empty, Segment } from '../ui';

export const NOTE_CATEGORIES = {
  lead: { label: 'Leads', icon: Users },
  transfer: { label: 'Transfers', icon: Send },
  automation: { label: 'Automation', icon: Workflow },
  webhook: { label: 'Webhooks', icon: Webhook },
  export: { label: 'Exports', icon: Download },
  account: { label: 'Accounts', icon: PlugZap },
  team: { label: 'Team', icon: Users },
  org: { label: 'Organization', icon: Building2 },
  billing: { label: 'Billing', icon: CreditCard },
};
const catOf = n => NOTE_CATEGORIES[n.category] || NOTE_CATEGORIES.account;

/** Organization notifications: filter tabs, read state, archive, and a detail view inside the drawer. */
export default function NotificationDrawer({ onClose }) {
  const { scoped, markNotifications, archiveNotifications } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState('all');
  const [view, setView] = useState('inbox');
  const [openId, setOpenId] = useState(null);
  const all = scoped.notifications;
  const inbox = all.filter(n => (view === 'archived' ? n.archived : !n.archived));
  const unread = all.filter(n => !n.read && !n.archived).length;
  const cats = Object.keys(NOTE_CATEGORIES).filter(k => inbox.some(n => n.category === k));
  const list = inbox.filter(n => (tab === 'all' ? true : tab === 'unread' ? !n.read : n.category === tab));
  const open = all.find(n => n.id === openId);

  const show = n => { setOpenId(n.id); if (!n.read) markNotifications([n.id], true); };

  if (open) {
    const Icon = catOf(open).icon;
    return (
      <BaseDrawer size="md" title="Notification" description={`${catOf(open).label} · ${fmtDateTime(open.at)}`} onClose={onClose}
        footer={<>
          <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={() => setOpenId(null)}><ArrowLeft size={15} />All notifications</button>
          <button className="btn btn-secondary" onClick={() => { markNotifications([open.id], !open.read); }}>{open.read ? 'Mark as unread' : 'Mark as read'}</button>
          {!open.archived ? <button className="btn btn-secondary" onClick={() => { archiveNotifications([open.id]); setOpenId(null); }}><Archive size={15} />Archive</button> : null}
          {open.to ? <button className="btn btn-primary" onClick={() => { onClose(); navigate(open.to); }}>Open<ArrowRight size={15} /></button> : null}
        </>}>
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <span className={`lic t-${open.tone}`}><Icon size={16} /></span>
          <div className="stack grow"><h3 style={{ fontSize: 16 }}>{open.title}</h3><p>{open.body}</p><span className="muted small">{relTime(open.at)}</span></div>
        </div>
        {open.details ? <div className="sec" style={{ marginTop: 16 }}><h3>Details</h3><dl className="kv">{Object.entries(open.details).map(([k, v]) => [<dt key={`${k}k`}>{k}</dt>, <dd key={`${k}v`}>{String(v)}</dd>])}</dl></div> : null}
      </BaseDrawer>
    );
  }

  return (
    <BaseDrawer size="md" title="Notifications" description={unread ? `${num(unread)} unread` : 'You are all caught up'} onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" style={{ marginRight: 'auto' }} onClick={() => { setView(v => (v === 'inbox' ? 'archived' : 'inbox')); setTab('all'); }}>{view === 'inbox' ? <><Archive size={15} />Archived ({all.filter(n => n.archived).length})</> : <><Bell size={15} />Inbox</>}</button>
        {view === 'inbox' ? <button className="btn btn-secondary" disabled={!list.some(n => n.read)} onClick={() => archiveNotifications(list.filter(n => n.read).map(n => n.id))}><BellOff size={15} />Clear read</button> : null}
        {view === 'inbox' ? <button className="btn btn-primary" disabled={!unread} onClick={() => markNotifications('all', true)}><CheckCheck size={15} />Mark all as read</button> : null}
      </>}>
      <div style={{ marginBottom: 12 }}>
        <Segment label="Filter notifications" value={tab} onChange={setTab} options={[['all', 'All'], ['unread', `Unread${unread ? ` ${unread}` : ''}`], ...cats.map(k => [k, NOTE_CATEGORIES[k].label])]} />
      </div>
      {!list.length ? <Empty icon={Bell} title={view === 'archived' ? 'No archived notifications' : tab === 'unread' ? 'No unread notifications' : 'No notifications'} text="New leads, transfers, automation runs, exports and billing events appear here." /> : list.map(n => {
        const Icon = catOf(n).icon;
        return (
          <div key={n.id} className={`note-item ${n.read ? '' : 'unread'}`}>
            <span className={`lic t-${n.tone}`}><Icon size={15} /></span>
            <button type="button" className="stack grow" style={{ gap: 2, border: 0, background: 'none', padding: 0, textAlign: 'left', color: 'inherit' }} onClick={() => show(n)}>
              <span style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</span>
              <span className="muted small">{n.body}</span>
              <span className="muted small row"><span className="tag">{catOf(n).label}</span>{relTime(n.at)}{n.read ? '' : ' · Unread'}</span>
            </button>
            <div className="stack" style={{ gap: 2, alignItems: 'flex-end' }}>
              {!n.read ? <span className="note-dot" aria-hidden="true" /> : null}
              <button type="button" className="link small" onClick={() => markNotifications([n.id], !n.read)}>{n.read ? 'Unread' : 'Mark read'}</button>
              {!n.archived ? <button type="button" className="ibtn" style={{ width: 28, height: 28 }} aria-label={`Archive ${n.title}`} title="Archive" onClick={() => archiveNotifications([n.id])}><Archive size={14} /></button> : null}
            </div>
          </div>
        );
      })}
    </BaseDrawer>
  );
}
