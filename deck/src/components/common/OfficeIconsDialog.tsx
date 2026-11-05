import React, { useState, useMemo } from 'react';

export interface OfficeIconItem {
  id: string;
  name: string;
  category: string;
  keywords: string[];
  renderSvg: (color: string, size?: number) => React.ReactNode;
}

export const OFFICE_STOCK_ICONS: OfficeIconItem[] = [
  // --- Analytics & Charts ---
  {
    id: 'analytics-bar-chart',
    name: 'Bar Chart',
    category: 'Analytics',
    keywords: ['chart', 'bar', 'graph', 'report', 'statistics', 'sales'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
        <line x1="3" y1="20" x2="21" y2="20" />
      </svg>
    )
  },
  {
    id: 'analytics-pie-chart',
    name: 'Pie Chart',
    category: 'Analytics',
    keywords: ['chart', 'pie', 'share', 'distribution', 'percentage'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
        <path d="M22 12A10 10 0 0 0 12 2v10z" />
      </svg>
    )
  },
  {
    id: 'analytics-trending-up',
    name: 'Growth Trend',
    category: 'Analytics',
    keywords: ['trend', 'growth', 'up', 'profit', 'rise', 'metric'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
        <polyline points="17 6 23 6 23 12" />
      </svg>
    )
  },
  {
    id: 'analytics-target',
    name: 'Target / KPI',
    category: 'Analytics',
    keywords: ['target', 'goal', 'bullseye', 'kpi', 'objective'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" fill={c} />
      </svg>
    )
  },
  {
    id: 'analytics-funnel',
    name: 'Sales Funnel',
    category: 'Analytics',
    keywords: ['funnel', 'conversion', 'pipeline', 'filter'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
      </svg>
    )
  },

  // --- Business & Finance ---
  {
    id: 'biz-briefcase',
    name: 'Briefcase',
    category: 'Business',
    keywords: ['work', 'job', 'portfolio', 'corporate', 'case'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    )
  },
  {
    id: 'biz-dollar',
    name: 'Finance / Dollar',
    category: 'Business',
    keywords: ['money', 'finance', 'cash', 'payment', 'revenue', 'dollar'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    )
  },
  {
    id: 'biz-building',
    name: 'Headquarters',
    category: 'Business',
    keywords: ['building', 'office', 'company', 'organization', 'bank'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="1" />
        <line x1="9" y1="22" x2="9" y2="18" />
        <line x1="15" y1="22" x2="15" y2="18" />
        <line x1="9" y1="18" x2="15" y2="18" />
        <line x1="8" y1="6" x2="10" y2="6" /><line x1="14" y1="6" x2="16" y2="6" />
        <line x1="8" y1="10" x2="10" y2="10" /><line x1="14" y1="10" x2="16" y2="10" />
        <line x1="8" y1="14" x2="10" y2="14" /><line x1="14" y1="14" x2="16" y2="14" />
      </svg>
    )
  },
  {
    id: 'biz-handshake',
    name: 'Handshake / Deal',
    category: 'Business',
    keywords: ['deal', 'partnership', 'agreement', 'trust', 'meeting'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 7.65l.77.77L12 20.65l7.65-7.65.77-.77a5.4 5.4 0 0 0 0-7.65z" />
      </svg>
    )
  },
  {
    id: 'biz-creditcard',
    name: 'Payment Card',
    category: 'Business',
    keywords: ['card', 'credit', 'debit', 'checkout', 'pay'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
        <line x1="1" y1="10" x2="23" y2="10" />
      </svg>
    )
  },

  // --- Communication ---
  {
    id: 'comm-mail',
    name: 'Mail / Email',
    category: 'Communication',
    keywords: ['mail', 'message', 'inbox', 'letter', 'send'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </svg>
    )
  },
  {
    id: 'comm-chat',
    name: 'Chat Bubble',
    category: 'Communication',
    keywords: ['chat', 'message', 'discussion', 'comment', 'dialog'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    )
  },
  {
    id: 'comm-megaphone',
    name: 'Megaphone / Announcement',
    category: 'Communication',
    keywords: ['megaphone', 'announcement', 'broadcast', 'marketing', 'news'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11l18-5v12L3 13v-2z" />
        <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
      </svg>
    )
  },
  {
    id: 'comm-globe',
    name: 'World Globe',
    category: 'Communication',
    keywords: ['globe', 'world', 'internet', 'web', 'network', 'global'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    )
  },
  {
    id: 'comm-bell',
    name: 'Notification Bell',
    category: 'Communication',
    keywords: ['bell', 'alert', 'notification', 'reminder', 'alarm'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    )
  },

  // --- People & Users ---
  {
    id: 'people-user',
    name: 'User / Profile',
    category: 'People',
    keywords: ['user', 'person', 'account', 'profile', 'member'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    )
  },
  {
    id: 'people-team',
    name: 'Team / Group',
    category: 'People',
    keywords: ['team', 'group', 'people', 'users', 'colleagues', 'staff'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    )
  },
  {
    id: 'people-award',
    name: 'Award / Honor',
    category: 'People',
    keywords: ['award', 'ribbon', 'medal', 'achievement', 'winner', 'star'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="7" />
        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
      </svg>
    )
  },

  // --- Security & Tech ---
  {
    id: 'sec-shield',
    name: 'Shield / Security',
    category: 'Security',
    keywords: ['shield', 'security', 'protect', 'safety', 'defense'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    )
  },
  {
    id: 'sec-lock',
    name: 'Padlock / Locked',
    category: 'Security',
    keywords: ['lock', 'padlock', 'password', 'secure', 'private', 'encrypted'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    )
  },
  {
    id: 'sec-key',
    name: 'Key / Access',
    category: 'Security',
    keywords: ['key', 'access', 'auth', 'login', 'permission'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 2l-2 2m-1.5 1.5L16 7l-2-2-1.5 1.5 1.5 1.5L12 10l-1.5-1.5L9 10l.5 2.5-3.5 3.5a5 5 0 1 0 7-7l3.5-3.5L14 4l1.5-1.5z" />
      </svg>
    )
  },
  {
    id: 'tech-cpu',
    name: 'Processor / CPU',
    category: 'Technology',
    keywords: ['cpu', 'processor', 'hardware', 'chip', 'computer'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <rect x="9" y="9" width="6" height="6" />
        <line x1="9" y1="1" x2="9" y2="4" /><line x1="15" y1="1" x2="15" y2="4" />
        <line x1="9" y1="20" x2="9" y2="23" /><line x1="15" y1="20" x2="15" y2="23" />
        <line x1="20" y1="9" x2="23" y2="9" /><line x1="20" y1="14" x2="23" y2="14" />
        <line x1="1" y1="9" x2="4" y2="9" /><line x1="1" y1="14" x2="4" y2="14" />
      </svg>
    )
  },
  {
    id: 'tech-cloud',
    name: 'Cloud Storage',
    category: 'Technology',
    keywords: ['cloud', 'server', 'online', 'onedrive', 'azure', 'sync'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
      </svg>
    )
  },
  {
    id: 'tech-database',
    name: 'Database / Server',
    category: 'Technology',
    keywords: ['database', 'data', 'server', 'sql', 'storage'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      </svg>
    )
  },

  // --- Tools & Productivity ---
  {
    id: 'tool-calendar',
    name: 'Calendar / Schedule',
    category: 'Tools',
    keywords: ['calendar', 'date', 'schedule', 'event', 'month', 'plan'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    )
  },
  {
    id: 'tool-clock',
    name: 'Clock / Time',
    category: 'Tools',
    keywords: ['clock', 'time', 'watch', 'duration', 'hour'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    )
  },
  {
    id: 'tool-clipboard',
    name: 'Checklist / Tasks',
    category: 'Tools',
    keywords: ['clipboard', 'tasks', 'checklist', 'todo', 'notes'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    )
  },
  {
    id: 'tool-gear',
    name: 'Settings / Gear',
    category: 'Tools',
    keywords: ['settings', 'gear', 'config', 'preferences', 'options'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    )
  },

  // --- Ideas & Symbols ---
  {
    id: 'symbol-lightbulb',
    name: 'Idea / Lightbulb',
    category: 'Symbols',
    keywords: ['idea', 'lightbulb', 'inspiration', 'creativity', 'solution'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6" />
        <path d="M10 22h4" />
        <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5.76.76 1.23 1.52 1.41 2.5h6.18z" />
      </svg>
    )
  },
  {
    id: 'symbol-rocket',
    name: 'Rocket / Launch',
    category: 'Symbols',
    keywords: ['rocket', 'launch', 'startup', 'fast', 'speed', 'release'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
        <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
        <path d="M9 12H4s.55-3.03 2-4.5c1.62-1.63 5-2.5 5-2.5" />
        <path d="M15 15v5s3.03-.55 4.5-2c1.63-1.62 2.5-5 2.5-5" />
      </svg>
    )
  },
  {
    id: 'symbol-check-circle',
    name: 'Verified / Success',
    category: 'Symbols',
    keywords: ['check', 'done', 'success', 'verified', 'complete', 'approve'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    )
  },
  {
    id: 'symbol-bookmark',
    name: 'Bookmark / Save',
    category: 'Symbols',
    keywords: ['bookmark', 'save', 'favorite', 'tag', 'flag'],
    renderSvg: (c, s = 24) => (
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
    )
  }
];

interface OfficeIconsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertIcon: (icon: OfficeIconItem, color: string) => void;
}

export const OfficeIconsDialog: React.FC<OfficeIconsDialogProps> = ({
  isOpen,
  onClose,
  onInsertIcon
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedIcon, setSelectedIcon] = useState<OfficeIconItem | null>(OFFICE_STOCK_ICONS[0]);
  const [iconColor, setIconColor] = useState<string>('#0078d4');

  const categories = useMemo(() => {
    const cats = Array.from(new Set(OFFICE_STOCK_ICONS.map(i => i.category)));
    return ['All', ...cats];
  }, []);

  const filteredIcons = useMemo(() => {
    return OFFICE_STOCK_ICONS.filter(icon => {
      const matchCat = activeCategory === 'All' || icon.category === activeCategory;
      const matchQuery = !searchQuery.trim() || 
        icon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        icon.keywords.some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchQuery;
    });
  }, [activeCategory, searchQuery]);

  if (!isOpen) return null;

  const colorPalette = [
    { name: 'Office Blue', hex: '#0078d4' },
    { name: 'Executive Navy', hex: '#106ebe' },
    { name: 'Forest Green', hex: '#107c41' },
    { name: 'Crimson Red', hex: '#d13438' },
    { name: 'Purple Ribbon', hex: '#5c2d91' },
    { name: 'Amber Gold', hex: '#ca5010' },
    { name: 'Charcoal Dark', hex: '#201f1e' },
    { name: 'Slate Gray', hex: '#605e5c' }
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        backdropFilter: 'blur(2px)',
        zIndex: 1200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 720,
          maxHeight: '85vh',
          backgroundColor: '#ffffff',
          borderRadius: 8,
          boxShadow: '0 20px 48px rgba(0,0,0,0.22), 0 4px 12px rgba(0,0,0,0.14)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dialog Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 20px',
          borderBottom: '1px solid #edebe9',
          backgroundColor: '#faf9f8'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18, color: '#0078d4' }}>❖</span>
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#201f1e' }}>Insert Stock Icons</h2>
              <span style={{ fontSize: 12, color: '#605e5c' }}>Microsoft 365 Vector Graphics Library</span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: 16,
              color: '#605e5c',
              padding: '4px 8px',
              borderRadius: 4
            }}
          >
            ✕
          </button>
        </div>

        {/* Search & Categories Bar */}
        <div style={{ padding: '12px 20px', borderBottom: '1px solid #edebe9', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search icons (e.g. chart, user, mail, security)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '8px 12px 8px 34px',
                fontSize: 13,
                border: '1px solid #8a8886',
                borderRadius: 4,
                outline: 'none'
              }}
            />
            <span style={{ position: 'absolute', left: 10, top: 8, color: '#8a8886', fontSize: 14 }}>🔍</span>
          </div>

          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                style={{
                  padding: '4px 12px',
                  borderRadius: 14,
                  fontSize: 12,
                  fontWeight: activeCategory === cat ? 600 : 400,
                  backgroundColor: activeCategory === cat ? '#0078d4' : '#f3f2f1',
                  color: activeCategory === cat ? '#ffffff' : '#323130',
                  border: 'none',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area: Grid + Preview */}
        <div style={{ display: 'flex', flex: 1, minHeight: 340, overflow: 'hidden' }}>
          {/* Icons Grid */}
          <div style={{
            flex: 1,
            padding: 16,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(70px, 1fr))',
            gap: 10,
            alignContent: 'start',
            borderRight: '1px solid #edebe9'
          }}>
            {filteredIcons.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px 0', color: '#605e5c' }}>
                No icons found matching "{searchQuery}"
              </div>
            ) : (
              filteredIcons.map(icon => {
                const isSelected = selectedIcon?.id === icon.id;
                return (
                  <button
                    key={icon.id}
                    onClick={() => setSelectedIcon(icon)}
                    title={icon.name}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 72,
                      padding: 6,
                      borderRadius: 4,
                      border: isSelected ? '2px solid #0078d4' : '1px solid #edebe9',
                      backgroundColor: isSelected ? '#eff6fc' : '#ffffff',
                      cursor: 'pointer',
                      transition: 'all 0.1s ease',
                      gap: 4
                    }}
                  >
                    {icon.renderSvg(isSelected ? iconColor : '#323130', 26)}
                    <span style={{
                      fontSize: 10,
                      color: isSelected ? '#0078d4' : '#605e5c',
                      textAlign: 'center',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      width: '100%'
                    }}>
                      {icon.name}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Preview & Customize Pane */}
          <div style={{ width: 220, padding: 18, backgroundColor: '#faf9f8', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#323130' }}>Icon Preview</div>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 110,
              backgroundColor: '#ffffff',
              borderRadius: 6,
              border: '1px solid #edebe9'
            }}>
              {selectedIcon ? (
                selectedIcon.renderSvg(iconColor, 56)
              ) : (
                <span style={{ fontSize: 12, color: '#a19f9d' }}>Select an icon</span>
              )}
            </div>

            {selectedIcon && (
              <>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#201f1e' }}>{selectedIcon.name}</div>
                  <div style={{ fontSize: 11, color: '#605e5c' }}>Category: {selectedIcon.category}</div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#323130', marginBottom: 6 }}>Color Accent:</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                    {colorPalette.map(c => (
                      <button
                        key={c.hex}
                        onClick={() => setIconColor(c.hex)}
                        title={c.name}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          backgroundColor: c.hex,
                          border: iconColor === c.hex ? '2px solid #201f1e' : '1px solid rgba(0,0,0,0.15)',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Dialog Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 10,
          padding: '12px 20px',
          borderTop: '1px solid #edebe9',
          backgroundColor: '#faf9f8'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              fontSize: 13,
              borderRadius: 4,
              border: '1px solid #8a8886',
              backgroundColor: '#ffffff',
              color: '#323130',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            id="office-icons-insert-btn"
            className="office-icons-insert-btn"
            disabled={!selectedIcon}
            onClick={() => {
              if (selectedIcon) {
                onInsertIcon(selectedIcon, iconColor);
                onClose();
              }
            }}
            style={{
              padding: '6px 20px',
              fontSize: 13,
              fontWeight: 600,
              borderRadius: 4,
              border: 'none',
              backgroundColor: selectedIcon ? '#0078d4' : '#c8c6c4',
              color: '#ffffff',
              cursor: selectedIcon ? 'pointer' : 'not-allowed'
            }}
          >
            Insert
          </button>
        </div>
      </div>
    </div>
  );
};
