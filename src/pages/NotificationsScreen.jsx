import { useState } from 'react';
import { Icon, NotificationListItem, ScreenHeader, SampleDataTag } from '../components/common';
import { colors } from '../theme';
import { notifications as initialNotifications } from '../data/notifications';

export default function NotificationsScreen() {
  const [items, setItems] = useState(initialNotifications);
  const unreadCount = items.filter(item => !item.isRead).length;

  return (
    <div>
      <ScreenHeader
        title="Notifications"
        showBack
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        actionLabel={unreadCount > 0 ? 'Mark all as read' : undefined}
        onAction={() => setItems(prev => prev.map(item => ({ ...item, isRead: true })))}
      />

      <SampleDataTag label="Demo notifications · for preview only" />

      <div className="page-scroll narrow-page" style={{ marginTop: 16 }}>
        {items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Icon name="bell" size={24} color={colors.textTertiary} /></div>
            <h3 className="h3">No notifications</h3>
          </div>
        ) : (
          items.map(item => (
            <NotificationListItem key={item.id} item={item} />
          ))
        )}
      </div>
    </div>
  );
}
