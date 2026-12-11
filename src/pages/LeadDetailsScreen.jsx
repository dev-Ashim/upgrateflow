import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Avatar, Badge, Card, Icon, ScreenHeader, SectionHeader } from '../components/common';
import { BrandLogo } from '../components/integrations';
import { colors } from '../theme';
import { getLeadById, formatCurrency } from '../data/leads';
import { getLeadActivity } from '../data/activity';
import { platformLabels, statusLabels } from '../data/leadLabels';

const STATUS_ORDER = ['new', 'contacted', 'qualified', 'converted', 'lost'];

function InfoItem({ icon, label, value }) {
  return (
    <div className="info-grid-item">
      <div className="info-icon-wrap">
        <Icon name={icon} size={15} color={colors.primary} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="caption">{label}</p>
        <p className="body-medium truncate-1" style={{ marginTop: 2 }}>{value}</p>
      </div>
    </div>
  );
}

export default function LeadDetailsScreen() {
  const { leadId } = useParams();
  const lead = getLeadById(leadId);

  const [status, setStatus] = useState(lead?.status ?? 'new');
  const [notes, setNotes] = useState(lead?.notes ?? '');
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [statusPickerVisible, setStatusPickerVisible] = useState(false);

  const activity = useMemo(() => (lead ? getLeadActivity(lead) : []), [lead]);

  if (!lead) {
    return (
      <div>
        <ScreenHeader title="Lead details" showBack />
        <div className="empty-state">
          <h3 className="h3">Lead not found</h3>
          <p className="body-text text-secondary" style={{ marginTop: 4 }}>
            This sample lead may have been removed from the demo data set.
          </p>
        </div>
      </div>
    );
  }

  const statusColor = colors.status[status];

  return (
    <div>
      <ScreenHeader title="Lead details" showBack />

      <div className="page-scroll narrow-page">
        <div className="lead-profile-grid">
          <div>
            <div className="lead-profile-header">
              <div className="lead-profile-identity">
                <Avatar name={lead.name} size={64} />
                <div>
                  <h2 className="h2">{lead.name}</h2>
                  <p className="body-text text-secondary">{lead.company}</p>
                  <button style={{ marginTop: 8, background: 'none', border: 'none', padding: 0 }} onClick={() => setStatusPickerVisible(true)}>
                    <Badge label={`${statusLabels[status]} · change`} fg={statusColor.fg} bg={statusColor.bg} />
                  </button>
                </div>
              </div>

              <div className="lead-profile-actions">
                <button
                  className="hero-action-btn"
                  style={{ backgroundColor: colors.primary }}
                  aria-label={`Call ${lead.name}`}
                  onClick={() => alert('Call lead\n\nDemo action — calling is not implemented in this prototype.')}>
                  <Icon name="phone" size={17} color={colors.textInverse} />
                </button>
                <button
                  className="hero-action-btn"
                  style={{ backgroundColor: colors.success }}
                  aria-label={`Email ${lead.name}`}
                  onClick={() => alert('Email lead\n\nDemo action — sending email is not implemented in this prototype.')}>
                  <Icon name="mail" size={17} color={colors.textInverse} />
                </button>
              </div>
            </div>

            <SectionHeader title="Contact information" />
            <Card className="section-card">
              <div className="info-grid">
                <InfoItem icon="mail" label="Email" value={lead.email} />
                <InfoItem icon="phone" label="Phone" value={lead.phone} />
                <InfoItem icon="connect" label="Source" value={platformLabels[lead.platform]} />
                <InfoItem icon="calendar" label="Last contact" value={lead.lastActivityLabel} />
                <InfoItem icon="leads" label="Assigned to" value={lead.assignedTo} />
                <InfoItem icon="trendUp" label="Deal value" value={formatCurrency(lead.value)} />
              </div>
            </Card>

            <div className="notes-header">
              <h3 className="h3">Notes</h3>
              <button
                className="edit-btn"
                aria-label={isEditingNotes ? 'Save notes' : 'Edit notes'}
                onClick={() => setIsEditingNotes(prev => !prev)}>
                <Icon name={isEditingNotes ? 'check' : 'edit'} size={15} color={colors.primary} />
              </button>
            </div>
            <Card className="section-card notes-card">
              {isEditingNotes ? (
                <textarea
                  className="notes-textarea"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Add a note about this lead"
                  autoFocus
                />
              ) : (
                <p className="body-text" style={{ lineHeight: 1.6 }}>{notes || 'No notes yet.'}</p>
              )}
            </Card>
          </div>

          <div>
            <div className="card" style={{ marginBottom: 16, textAlign: 'center' }}>
              <p className="caption">Deal value</p>
              <p className="h1" style={{ color: colors.primaryDark, marginTop: 4 }}>{formatCurrency(lead.value)}</p>
              <div className="score-bar-track" style={{ marginTop: 14 }}>
                <div className="score-bar-fill" style={{ width: `${lead.score}%` }} />
              </div>
              <p className="caption" style={{ marginTop: 6 }}>Lead score · {lead.score}%</p>
            </div>

            <SectionHeader title="Recent activity" />
            <Card className="section-card" style={{ marginBottom: 24 }}>
              <div className="timeline">
                {activity.map(event => {
                  const tone = {
                    success: colors.success,
                    warning: colors.warning,
                    error: colors.error,
                    neutral: colors.primary,
                  }[event.status];
                  return (
                    <div key={event.id} className="timeline-item">
                      <span className="timeline-dot" style={{ borderColor: tone }}>
                        <Icon name={event.status === 'success' ? 'check' : event.status === 'warning' ? 'warning' : event.status === 'error' ? 'close' : 'activity'} size={11} color={tone} />
                      </span>
                      <p className="body-medium truncate-1">{event.title}</p>
                      <p className="caption truncate-2" style={{ marginTop: 2 }}>{event.description}</p>
                      <div className="item-footer">
                        <span className="label-text" style={{ textTransform: 'none', letterSpacing: 0 }}>{event.timestampLabel}</span>
                        {event.platform ? (
                          <span className="platform-tag">
                            <BrandLogo brand={event.platform} size={11} />
                            <span className="caption truncate-1">{platformLabels[event.platform]}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {statusPickerVisible ? (
        <div className="modal-backdrop" onClick={() => setStatusPickerVisible(false)}>
          <div className="modal-sheet" onClick={e => e.stopPropagation()}>
            <h3 className="h3" style={{ marginBottom: 12 }}>Change status (demo)</h3>
            {STATUS_ORDER.map(key => {
              const tone = colors.status[key];
              return (
                <button
                  key={key}
                  className="status-option"
                  onClick={() => {
                    setStatus(key);
                    setStatusPickerVisible(false);
                  }}>
                  <span className="status-dot" style={{ backgroundColor: tone.fg }} />
                  <span className="body-text" style={{ flex: 1 }}>{statusLabels[key]}</span>
                  {status === key ? <Icon name="check" size={16} color={colors.primary} /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
