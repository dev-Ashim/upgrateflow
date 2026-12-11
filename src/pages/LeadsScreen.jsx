import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Badge, FilterChip, Icon, LeadCard, SampleDataTag, ScreenHeader } from '../components/common';
import { BrandLogo } from '../components/integrations';
import { colors } from '../theme';
import { sampleLeads, employees, daysSince, formatCurrency } from '../data/leads';
import { statusLabels, platformLabels } from '../data/leadLabels';

const STATUS_FILTERS = ['all', 'new', 'contacted', 'qualified', 'converted', 'lost'];
const PLATFORM_FILTERS = ['all', 'facebook', 'instagram', 'whatsapp', 'linkedin', 'googleAds'];
const DATE_FILTERS = ['all', 'today', 'last7', 'last30'];
const DATE_FILTER_LABELS = { all: 'Any time', today: 'Today', last7: 'Last 7 Days', last30: 'Last 30 Days' };

export default function LeadsScreen() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [assignedFilter, setAssignedFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!filtersOpen) return;
    const onClick = e => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) setFiltersOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [filtersOpen]);

  const filteredLeads = useMemo(() => {
    return sampleLeads.filter(lead => {
      const q = query.trim().toLowerCase();
      const matchesQuery = q.length === 0 || lead.name.toLowerCase().includes(q) || lead.company.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
      const matchesPlatform = platformFilter === 'all' || lead.platform === platformFilter;
      const matchesAssigned = assignedFilter === 'all' || lead.assignedTo === assignedFilter;
      const age = daysSince(lead.receivedAt);
      const matchesDate =
        dateFilter === 'all' ||
        (dateFilter === 'today' && age <= 1) ||
        (dateFilter === 'last7' && age <= 7) ||
        (dateFilter === 'last30' && age <= 30);
      return matchesQuery && matchesStatus && matchesPlatform && matchesAssigned && matchesDate;
    });
  }, [query, statusFilter, platformFilter, assignedFilter, dateFilter]);

  const activeExtraFilters = [platformFilter !== 'all', assignedFilter !== 'all', dateFilter !== 'all'].filter(Boolean).length;

  const resetAdvancedFilters = () => {
    setPlatformFilter('all');
    setAssignedFilter('all');
    setDateFilter('all');
  };

  return (
    <div>
      <ScreenHeader title="Leads" subtitle={`${filteredLeads.length} of ${sampleLeads.length} leads`} />

      <SampleDataTag label="Demo leads · for preview only" />

      <div className="leads-toolbar">
        <div className="search-field">
          <Icon name="search" size={16} color={colors.textTertiary} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search leads by name or company" />
        </div>

        <div className="hscroll" style={{ flex: '1 1 auto' }}>
          {STATUS_FILTERS.map(status => (
            <FilterChip key={status} label={status === 'all' ? 'All statuses' : statusLabels[status]} active={statusFilter === status} onClick={() => setStatusFilter(status)} />
          ))}
        </div>

        <div className="leads-filter-btn" ref={popoverRef} style={{ position: 'relative' }}>
          <button className="icon-btn" onClick={() => setFiltersOpen(v => !v)} aria-label="More filters">
            <Icon name="filter" size={17} />
            {activeExtraFilters > 0 ? <span className="leads-filter-count">{activeExtraFilters}</span> : null}
          </button>

          {filtersOpen ? (
            <div className="popover">
              <div className="modal-header-row" style={{ marginBottom: 12 }}>
                <p className="body-medium">Advanced filters</p>
                {activeExtraFilters > 0 ? (
                  <button className="link-btn caption-medium" onClick={resetAdvancedFilters}>Clear</button>
                ) : null}
              </div>

              <span className="label-text filter-title">Platform</span>
              <div className="hscroll">
                {PLATFORM_FILTERS.map(platform => (
                  <FilterChip key={platform} label={platform === 'all' ? 'All' : platformLabels[platform]} active={platformFilter === platform} onClick={() => setPlatformFilter(platform)} />
                ))}
              </div>

              <span className="label-text filter-title">Assigned employee</span>
              <div className="hscroll">
                <FilterChip label="All" active={assignedFilter === 'all'} onClick={() => setAssignedFilter('all')} />
                {employees.map(name => (
                  <FilterChip key={name} label={name} active={assignedFilter === name} onClick={() => setAssignedFilter(name)} />
                ))}
              </div>

              <span className="label-text filter-title">Received</span>
              <div className="hscroll">
                {DATE_FILTERS.map(key => (
                  <FilterChip key={key} label={DATE_FILTER_LABELS[key]} active={dateFilter === key} onClick={() => setDateFilter(key)} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="page-scroll">
        {filteredLeads.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Icon name="search" size={24} color={colors.textTertiary} /></div>
            <h3 className="h3">No leads match</h3>
            <p className="body-text" style={{ marginTop: 4 }}>Try a different search term or clear some filters.</p>
          </div>
        ) : (
          <>
            <div className="leads-table-wrap">
              <table className="leads-table">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th>Platform</th>
                    <th>Status</th>
                    <th>Score</th>
                    <th>Assigned to</th>
                    <th>Last activity</th>
                    <th style={{ textAlign: 'right' }}>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map(lead => {
                    const status = colors.status[lead.status];
                    return (
                      <tr key={lead.id} onClick={() => navigate(`/leads/${lead.id}`)}>
                        <td>
                          <div className="lead-name-cell">
                            <Avatar name={lead.name} size={38} />
                            <div className="names">
                              <p className="body-medium truncate-1">{lead.name}</p>
                              <p className="caption truncate-1">{lead.company}</p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="platform-cell">
                            <BrandLogo brand={lead.platform} size={16} />
                            <span className="caption truncate-1">{platformLabels[lead.platform]}</span>
                          </div>
                        </td>
                        <td><Badge label={statusLabels[lead.status]} fg={status.fg} bg={status.bg} /></td>
                        <td><span className="caption-medium">{lead.score}%</span></td>
                        <td><span className="caption">{lead.assignedTo}</span></td>
                        <td><span className="caption">{lead.lastActivityLabel}</span></td>
                        <td className="num">{formatCurrency(lead.value)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="leads-cards">
              {filteredLeads.map(lead => (
                <LeadCard key={lead.id} lead={lead} onClick={() => navigate(`/leads/${lead.id}`)} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
