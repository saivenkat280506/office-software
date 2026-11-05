import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Home,
  Info, 
  FilePlus, 
  FolderOpen, 
  Save, 
  Download, 
  Printer, 
  Settings, 
  FileText, 
  Presentation,
  CheckCircle2,
  Clock,
  HardDrive,
  RotateCcw,
  Trash2,
  ExternalLink,
  ChevronRight,
  Layers,
  Sparkles,
  AlertCircle,
  Layout,
  Sun,
  Type,
  ShieldCheck,
  Check,
  Database,
  FileCode
} from 'lucide-react';
import { AppMode, DocumentMeta, AnyOfficeDoc, DraftRevision } from '../../types/document';
import { 
  getAllDrafts, 
  getDraftRevisions, 
  deleteDraftRevision,
  deleteDraftRevisions,
  clearDraftRevisions,
  deleteDocument,
  saveDocument
} from '../../services/storage';

interface BackstageModalProps {
  isOpen: boolean;
  mode: AppMode;
  meta: DocumentMeta;
  currentDoc?: AnyOfficeDoc;
  onClose: () => void;
  onBackToHome?: () => void;
  onNew: (templateType?: string) => void;
  onOpen: () => void;
  onSave: () => void;
  onExportDocxOrPptx: () => void;
  onExportPdf: () => void;
  onExportText?: () => void;
  onExportHtml?: () => void;
  onPrint: () => void;
  onConvertPdfToDeck?: () => void;
  onLoadDoc?: (doc: AnyOfficeDoc) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export const BackstageModal: React.FC<BackstageModalProps> = ({
  isOpen,
  mode,
  meta,
  currentDoc,
  onClose,
  onBackToHome,
  onNew,
  onOpen,
  onSave,
  onExportDocxOrPptx,
  onExportPdf,
  onExportText,
  onExportHtml,
  onPrint,
  onConvertPdfToDeck,
  onLoadDoc,
  theme = 'light',
  onToggleTheme
}) => {
  const [activeSection, setActiveSection] = useState<'drafts' | 'info' | 'new' | 'open' | 'export' | 'settings'>('drafts');
  const [draftsList, setDraftsList] = useState<AnyOfficeDoc[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(meta.id);
  const [revisions, setRevisions] = useState<DraftRevision[]>([]);
  const [isLoadingDrafts, setIsLoadingDrafts] = useState<boolean>(false);
  const [restoreNotification, setRestoreNotification] = useState<string | null>(null);
  const [filterDrafts, setFilterDrafts] = useState<'all' | 'unexported'>('all');
  const [selectedDraftIds, setSelectedDraftIds] = useState<Set<string>>(new Set());
  const [selectedRevIds, setSelectedRevIds] = useState<Set<string>>(new Set());
  const [defaultRatio, setDefaultRatio] = useState<string>(() => localStorage.getItem('deck_default_aspect_ratio') || '16:9');
  const [defaultHeadingFont, setDefaultHeadingFont] = useState<string>(() => localStorage.getItem('deck_default_heading_font') || 'Segoe UI, sans-serif');
  const [defaultBodyFont, setDefaultBodyFont] = useState<string>(() => localStorage.getItem('deck_default_body_font') || 'Segoe UI, sans-serif');
  const [autosaveEnabled, setAutosaveEnabled] = useState<boolean>(() => localStorage.getItem('deck_autosave_enabled') !== 'false');
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  const isWord = mode === 'word';
  const brandColor = isWord ? 'var(--word-brand)' : 'var(--ppt-brand)';

  const formatTimeAgo = (ts: number) => {
    if (!ts) return 'Unknown';
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const refreshDrafts = async () => {
    setIsLoadingDrafts(true);
    try {
      const all = await getAllDrafts();
      const filtered = all.filter((d) => d.meta.type === mode);
      setDraftsList(filtered);
      const targetId = selectedDocId || meta.id;
      if (targetId) {
        const revs = await getDraftRevisions(targetId);
        setRevisions(revs);
      }
    } catch (err) {
      console.error('Failed to load drafts', err);
    } finally {
      setIsLoadingDrafts(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedDocId(meta.id);
      refreshDrafts();
    }
  }, [isOpen, meta.id, mode]);

  useEffect(() => {
    if (selectedDocId) {
      getDraftRevisions(selectedDocId).then((revs) => setRevisions(revs));
    }
  }, [selectedDocId]);

  if (!isOpen) return null;

  const selectedDoc = draftsList.find((d) => d.meta.id === selectedDocId) || currentDoc || draftsList[0];
  const unexportedCount = draftsList.filter((d) => !d.meta.exportedAt || d.meta.draftStatus === 'draft').length;
  const displayedDrafts = filterDrafts === 'unexported'
    ? draftsList.filter((d) => !d.meta.exportedAt || d.meta.draftStatus === 'draft')
    : draftsList;

  const handleOpenDraft = (docToOpen: AnyOfficeDoc) => {
    if (onLoadDoc) {
      onLoadDoc(docToOpen);
      onClose();
    }
  };

  const handleRestoreRevision = (rev: DraftRevision) => {
    if (onLoadDoc) {
      onLoadDoc(rev.docSnapshot);
      setRestoreNotification(`Restored revision from ${new Date(rev.timestamp).toLocaleTimeString()}`);
      setTimeout(() => setRestoreNotification(null), 3500);
      onClose();
    }
  };

  const handleDeleteDraft = async (e: React.MouseEvent, docId: string) => {
    e.stopPropagation();
    if (window.confirm('Delete this draft? This will remove all local autosaved changes.')) {
      await deleteDocument(docId);
      setSelectedDraftIds(prev => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
      await refreshDrafts();
    }
  };

  const handleToggleDraftSelection = (e: React.MouseEvent | React.ChangeEvent, docId: string) => {
    e.stopPropagation();
    setSelectedDraftIds(prev => {
      const next = new Set(prev);
      if (next.has(docId)) {
        next.delete(docId);
      } else {
        next.add(docId);
      }
      return next;
    });
  };

  const handleSelectAllDrafts = (select: boolean) => {
    if (select) {
      setSelectedDraftIds(new Set(displayedDrafts.map(d => d.meta.id)));
    } else {
      setSelectedDraftIds(new Set());
    }
  };

  const handleDeleteSelectedDrafts = async () => {
    if (selectedDraftIds.size === 0) return;
    const count = selectedDraftIds.size;
    if (window.confirm(`Delete ${count} selected draft${count > 1 ? 's' : ''}? This will remove local autosaved changes for these presentations.`)) {
      for (const id of Array.from(selectedDraftIds)) {
        await deleteDocument(id);
      }
      setSelectedDraftIds(new Set());
      await refreshDrafts();
    }
  };

  const handleToggleRevSelection = (e: React.MouseEvent | React.ChangeEvent, revId: string) => {
    e.stopPropagation();
    setSelectedRevIds(prev => {
      const next = new Set(prev);
      if (next.has(revId)) {
        next.delete(revId);
      } else {
        next.add(revId);
      }
      return next;
    });
  };

  const handleSelectAllRevisions = (select: boolean) => {
    if (select) {
      setSelectedRevIds(new Set(revisions.map(r => r.id)));
    } else {
      setSelectedRevIds(new Set());
    }
  };

  const handleDeleteSelectedRevisions = async () => {
    if (selectedRevIds.size === 0) return;
    const count = selectedRevIds.size;
    const targetId = selectedDoc?.meta.id || meta.id;
    if (window.confirm(`Delete ${count} selected revision${count > 1 ? 's' : ''}?`)) {
      await deleteDraftRevisions(targetId, Array.from(selectedRevIds));
      setSelectedRevIds(new Set());
      await refreshDrafts();
    }
  };

  const handleClearAllRevisions = async () => {
    const targetId = selectedDoc?.meta.id || meta.id;
    if (window.confirm('Clear all revision history for this draft? The presentation itself will not be deleted.')) {
      await clearDraftRevisions(targetId);
      setSelectedRevIds(new Set());
      await refreshDrafts();
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'var(--bg-app)',
      zIndex: 1000,
      display: 'flex',
      overflow: 'hidden'
    }}>
      {/* Backstage Left Navigation Bar */}
      <div style={{
        width: 260,
        backgroundColor: brandColor,
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        padding: '16px 12px',
        gap: 6,
        flexShrink: 0
      }}>
        {/* Back Button */}
        <button
          onClick={onClose}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: 600,
            fontSize: 14,
            marginBottom: onBackToHome ? 6 : 16,
            background: 'rgba(255,255,255,0.1)',
            cursor: 'pointer'
          }}
        >
          <ArrowLeft size={18} />
          <span>Back to Presentation</span>
        </button>

        {/* Home Button */}
        {onBackToHome && (
          <button
            onClick={() => {
              onClose();
              onBackToHome();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              color: '#ffffff',
              borderRadius: 4,
              fontWeight: 500,
              fontSize: 14,
              marginBottom: 16,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.15)',
              cursor: 'pointer'
            }}
            title="Return to Home Screen"
          >
            <Home size={18} />
            <span>Home</span>
          </button>
        )}

        {/* Drafts Tab */}
        <button
          onClick={() => setActiveSection('drafts')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: activeSection === 'drafts' ? 600 : 400,
            background: activeSection === 'drafts' ? 'rgba(255,255,255,0.2)' : 'transparent',
            cursor: 'pointer'
          }}
          title="Autosaved Drafts & Previous Changes"
        >
          <Clock size={16} />
          <span>Drafts</span>
          <span style={{
            marginLeft: 'auto',
            backgroundColor: 'rgba(255, 255, 255, 0.25)',
            padding: '1px 8px',
            borderRadius: 10,
            fontSize: 11,
            fontWeight: 700
          }}>
            {draftsList.length || 1}
          </span>
        </button>

        {/* Info Tab */}
        <button
          onClick={() => setActiveSection('info')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: activeSection === 'info' ? 600 : 400,
            background: activeSection === 'info' ? 'rgba(255,255,255,0.2)' : 'transparent',
            cursor: 'pointer'
          }}
        >
          <Info size={16} />
          <span>Info</span>
        </button>

        {/* New Tab */}
        <button
          onClick={() => setActiveSection('new')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: activeSection === 'new' ? 600 : 400,
            background: activeSection === 'new' ? 'rgba(255,255,255,0.2)' : 'transparent',
            cursor: 'pointer'
          }}
          title="Create a new presentation from template"
        >
          <FilePlus size={16} />
          <span>New</span>
        </button>

        {/* Open Tab */}
        <button
          onClick={() => setActiveSection('open')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: activeSection === 'open' ? 600 : 400,
            background: activeSection === 'open' ? 'rgba(255,255,255,0.2)' : 'transparent',
            cursor: 'pointer'
          }}
        >
          <FolderOpen size={16} />
          <span>Open</span>
        </button>

        {onConvertPdfToDeck && (
          <button
            onClick={onConvertPdfToDeck}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              color: '#ffffff',
              borderRadius: 4,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              fontWeight: 600,
              cursor: 'pointer'
            }}
            title="Convert and edit PDF files as presentation slides"
          >
            <Presentation size={16} />
            <span>Convert PDF to Deck</span>
          </button>
        )}

        <button
          onClick={onSave}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4
          }}
        >
          <Save size={16} />
          <span>Save</span>
        </button>

        <button
          onClick={() => setActiveSection('export')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: activeSection === 'export' ? 600 : 400,
            background: activeSection === 'export' ? 'rgba(255,255,255,0.2)' : 'transparent'
          }}
        >
          <Download size={16} />
          <span>Export</span>
        </button>

        <button
          onClick={onPrint}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4
          }}
        >
          <Printer size={16} />
          <span>Print</span>
        </button>

        <div style={{ flex: 1 }} />

        <button
          onClick={() => setActiveSection('settings')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: activeSection === 'settings' ? 600 : 400,
            background: activeSection === 'settings' ? 'rgba(255,255,255,0.2)' : 'transparent'
          }}
        >
          <Settings size={16} />
          <span>Settings</span>
        </button>
      </div>

      {/* Backstage Content Area */}
      <div style={{
        flex: 1,
        padding: '36px 48px',
        overflowY: 'auto'
      }}>
        {restoreNotification && (
          <div style={{
            backgroundColor: '#dcfce7',
            color: '#15803d',
            border: '1px solid #86efac',
            borderRadius: 6,
            padding: '10px 16px',
            marginBottom: 20,
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}>
            <CheckCircle2 size={16} />
            <span>{restoreNotification}</span>
          </div>
        )}

        {/* SECTION: DRAFTS & REVISION HISTORY */}
        {activeSection === 'drafts' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  Drafts & Autosaved Changes
                </h1>
                <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: 13 }}>
                  Review active working drafts that are drafted and not yet exported. Autosave continuously syncs revisions so you can inspect previous changes.
                </p>
              </div>

              {/* Filter Pills */}
              <div style={{ display: 'flex', gap: 8, backgroundColor: 'var(--bg-surface-alt)', padding: 4, borderRadius: 6, border: '1px solid var(--border-subtle)' }}>
                <button
                  onClick={() => setFilterDrafts('all')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    backgroundColor: filterDrafts === 'all' ? 'var(--bg-surface)' : 'transparent',
                    border: filterDrafts === 'all' ? '1px solid var(--border-subtle)' : 'none',
                    color: filterDrafts === 'all' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  All ({draftsList.length})
                </button>
                <button
                  onClick={() => setFilterDrafts('unexported')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    backgroundColor: filterDrafts === 'unexported' ? '#fef3c7' : 'transparent',
                    border: filterDrafts === 'unexported' ? '1px solid #fde68a' : 'none',
                    color: filterDrafts === 'unexported' ? '#b45309' : 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  Drafted Only ({unexportedCount})
                </button>
              </div>
            </div>

            {/* Split Screen Layout: Drafts on Left, Revisions Timeline on Right */}
            <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24, alignItems: 'start' }}>
              {/* Left Column: Drafted Presentations */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                    Working Drafts
                  </h3>
                  {displayedDrafts.length > 0 && (
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none' }}>
                      <input
                        type="checkbox"
                        checked={displayedDrafts.length > 0 && selectedDraftIds.size === displayedDrafts.length}
                        onChange={(e) => handleSelectAllDrafts(e.target.checked)}
                        style={{ cursor: 'pointer', accentColor: brandColor }}
                      />
                      <span>Select All ({displayedDrafts.length})</span>
                    </label>
                  )}
                </div>

                {selectedDraftIds.size > 0 && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    backgroundColor: '#fee2e2',
                    border: '1px solid #fca5a5',
                    borderRadius: 6,
                    color: '#991b1b',
                    fontSize: 12,
                    fontWeight: 600
                  }}>
                    <span>{selectedDraftIds.size} draft{selectedDraftIds.size > 1 ? 's' : ''} selected</span>
                    <button
                      onClick={handleDeleteSelectedDrafts}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 10px',
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      title="Delete all selected drafts at once"
                    >
                      <Trash2 size={12} />
                      Delete Selected ({selectedDraftIds.size})
                    </button>
                  </div>
                )}

                {displayedDrafts.length === 0 ? (
                  <div style={{
                    padding: 24,
                    textAlign: 'center',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    color: 'var(--text-secondary)',
                    fontSize: 13
                  }}>
                    No drafted presentations found. Create a new presentation to start drafting!
                  </div>
                ) : (
                  displayedDrafts.map((docItem) => {
                    const isSelected = selectedDoc?.meta.id === docItem.meta.id;
                    const isChecked = selectedDraftIds.has(docItem.meta.id);
                    const isUnexported = !docItem.meta.exportedAt || docItem.meta.draftStatus === 'draft';
                    const slideCount = (docItem as any).content?.slides?.length || docItem.meta.slideCount || 1;

                    return (
                      <div
                        key={docItem.meta.id}
                        onClick={() => setSelectedDocId(docItem.meta.id)}
                        style={{
                          backgroundColor: isChecked ? 'rgba(216, 59, 1, 0.04)' : 'var(--bg-surface)',
                          border: isSelected ? `2px solid ${brandColor}` : isChecked ? '1px solid #fdba74' : '1px solid var(--border-subtle)',
                          borderRadius: 8,
                          padding: '12px 14px',
                          cursor: 'pointer',
                          boxShadow: isSelected ? '0 4px 12px rgba(0,0,0,0.08)' : 'var(--shadow-sm)',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8, gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handleToggleDraftSelection(e, docItem.meta.id)}
                              style={{
                                cursor: 'pointer',
                                accentColor: brandColor,
                                width: 16,
                                height: 16,
                                flexShrink: 0
                              }}
                              title="Select draft for batch action"
                            />
                            <h4 style={{ fontSize: 14, fontWeight: 600, margin: 0, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                              {docItem.meta.title}
                            </h4>
                          </div>
                          <span style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: 4,
                            backgroundColor: isUnexported ? '#fef3c7' : '#dcfce7',
                            color: isUnexported ? '#b45309' : '#15803d',
                            border: `1px solid ${isUnexported ? '#fde68a' : '#86efac'}`,
                            whiteSpace: 'nowrap',
                            flexShrink: 0
                          }}>
                            {isUnexported ? 'Drafted' : 'Exported'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10, paddingLeft: 24 }}>
                          <span>{slideCount} {slideCount === 1 ? 'slide' : 'slides'}</span>
                          <span>•</span>
                          <span>Autosaved {formatTimeAgo(docItem.meta.updatedAt)}</span>
                        </div>

                        <div style={{ display: 'flex', gap: 8, marginTop: 4, paddingLeft: 24 }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDraft(docItem);
                            }}
                            style={{
                              flex: 1,
                              padding: '5px 10px',
                              backgroundColor: brandColor,
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: 4,
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Open Draft
                          </button>
                          <button
                            onClick={(e) => handleDeleteDraft(e, docItem.meta.id)}
                            style={{
                              padding: '5px 8px',
                              backgroundColor: 'transparent',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 4,
                              color: '#dc2626',
                              cursor: 'pointer'
                            }}
                            title="Delete this draft"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Right Column: Previous Changes & Autosaved Revisions Timeline */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 24,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                      Previous Changes: {selectedDoc?.meta.title || meta.title}
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                      {revisions.length} autosaved revisions recorded. Autosave keeps your changes synced.
                    </p>
                  </div>

                  <button
                    onClick={() => handleOpenDraft(selectedDoc)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 4,
                      backgroundColor: brandColor,
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Resume Working on Draft
                  </button>
                </div>

                {/* Revision Batch Action Toolbar */}
                {revisions.length > 0 && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    backgroundColor: 'var(--bg-surface-alt, #f8f9fa)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 6,
                    marginBottom: 16,
                    fontSize: 12
                  }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', userSelect: 'none', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      <input
                        type="checkbox"
                        checked={revisions.length > 0 && selectedRevIds.size === revisions.length}
                        onChange={(e) => handleSelectAllRevisions(e.target.checked)}
                        style={{ cursor: 'pointer', accentColor: brandColor }}
                      />
                      <span>Select All Revisions ({revisions.length})</span>
                    </label>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {selectedRevIds.size > 0 && (
                        <button
                          onClick={handleDeleteSelectedRevisions}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            backgroundColor: '#fee2e2',
                            color: '#dc2626',
                            border: '1px solid #fca5a5',
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={12} />
                          Delete Selected ({selectedRevIds.size})
                        </button>
                      )}
                      <button
                        onClick={handleClearAllRevisions}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 8px',
                          backgroundColor: 'transparent',
                          color: 'var(--text-tertiary)',
                          border: 'none',
                          fontSize: 11,
                          cursor: 'pointer'
                        }}
                        title="Clear all saved revision snapshots for this draft"
                      >
                        Clear History
                      </button>
                    </div>
                  </div>
                )}

                {/* Timeline */}
                {revisions.length === 0 ? (
                  <div style={{
                    padding: 32,
                    textAlign: 'center',
                    border: '1px dashed var(--border-subtle)',
                    borderRadius: 6,
                    color: 'var(--text-secondary)',
                    fontSize: 13
                  }}>
                    <Clock size={28} style={{ opacity: 0.5, marginBottom: 8 }} />
                    <p style={{ margin: '0 0 6px', fontWeight: 600 }}>Active Draft Synced</p>
                    <p style={{ margin: 0, fontSize: 12 }}>
                      As you edit slides, continuous autosave automatically snapshots your changes here so you can view past revisions anytime.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', paddingLeft: 12 }}>
                    <div style={{
                      position: 'absolute',
                      left: 17,
                      top: 10,
                      bottom: 10,
                      width: 2,
                      backgroundColor: 'var(--border-subtle)',
                      zIndex: 0
                    }} />

                    {revisions.map((rev, idx) => {
                      const isLatest = idx === 0;
                      const isRevChecked = selectedRevIds.has(rev.id);
                      return (
                        <div
                          key={rev.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            position: 'relative',
                            zIndex: 1
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isRevChecked}
                            onChange={(e) => handleToggleRevSelection(e, rev.id)}
                            style={{
                              cursor: 'pointer',
                              accentColor: brandColor,
                              width: 15,
                              height: 15,
                              flexShrink: 0
                            }}
                            title="Select revision"
                          />
                          <div style={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            backgroundColor: isLatest ? brandColor : 'var(--border-subtle)',
                            border: '2px solid var(--bg-surface)',
                            flexShrink: 0
                          }} />

                          <div style={{
                            flex: 1,
                            backgroundColor: isRevChecked ? 'rgba(216, 59, 1, 0.05)' : isLatest ? 'var(--bg-surface-alt)' : 'var(--bg-app)',
                            border: isRevChecked ? '1px solid #fdba74' : isLatest ? `1px solid ${brandColor}` : '1px solid var(--border-subtle)',
                            borderRadius: 6,
                            padding: '10px 14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                                  {rev.summary}
                                </span>
                                {isLatest && (
                                  <span style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: '#059669',
                                    backgroundColor: '#d1fae5',
                                    padding: '1px 6px',
                                    borderRadius: 3
                                  }}>
                                    Current
                                  </span>
                                )}
                              </div>
                              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                                {new Date(rev.timestamp).toLocaleTimeString()} ({formatTimeAgo(rev.timestamp)}) • {rev.slideCount || 1} {(rev.slideCount || 1) === 1 ? 'slide' : 'slides'}
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <button
                                onClick={() => handleRestoreRevision(rev)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  padding: '5px 10px',
                                  backgroundColor: 'var(--bg-surface)',
                                  border: '1px solid var(--border-subtle)',
                                  borderRadius: 4,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: 'var(--text-primary)',
                                  cursor: 'pointer'
                                }}
                                title="Restore this past revision into editor"
                              >
                                <RotateCcw size={12} />
                                <span>Restore Version</span>
                              </button>
                              <button
                                onClick={async () => {
                                  await deleteDraftRevision(selectedDoc?.meta.id || meta.id, rev.id);
                                  setSelectedRevIds(prev => {
                                    const next = new Set(prev);
                                    next.delete(rev.id);
                                    return next;
                                  });
                                  await refreshDrafts();
                                }}
                                style={{
                                  padding: '5px 6px',
                                  backgroundColor: 'transparent',
                                  border: 'none',
                                  color: '#9ca3af',
                                  cursor: 'pointer'
                                }}
                                title="Delete this revision"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SECTION: INFO */}
        {activeSection === 'info' && (
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 24 }}>Document Information</h1>

            {onConvertPdfToDeck && (
              <div 
                onClick={onConvertPdfToDeck}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: '16px 20px',
                  marginBottom: 20,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    background: 'linear-gradient(135deg, #d83b01, #ea580c)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    <Presentation size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600 }}>Convert PDF to Presentation Slides</h3>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                      Extract pages, text, and structure from a PDF file to edit and present as PowerPoint slides.
                    </p>
                  </div>
                </div>
                <button style={{
                  padding: '6px 14px',
                  borderRadius: 4,
                  backgroundColor: 'var(--ppt-brand)',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600
                }}>
                  Import PDF to Deck
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 32 }}>
              {/* Properties Card */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 24,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'rgba(0,0,0,0.05)',
                    padding: 2
                  }}>
                    <img src="/logo.png" alt="Deck" style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'contain' }} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 600 }}>{meta.title}</h2>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      Presentation Document (.pptx)
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <HardDrive size={14} /> Storage Engine
                    </span>
                    <span style={{ fontWeight: 500 }}>Local IndexedDB (Persistent)</span>
                  </div>

                  {isWord && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Word Count</span>
                      <span style={{ fontWeight: 500 }}>{meta.wordCount || 0} words</span>
                    </div>
                  )}

                  {!isWord && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Slide Count</span>
                      <span style={{ fontWeight: 500 }}>{meta.slideCount || 0} {(meta.slideCount || 0) === 1 ? 'slide' : 'slides'}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} /> Last Modified
                    </span>
                    <span style={{ fontWeight: 500 }}>{new Date(meta.updatedAt).toLocaleString()}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Draft Status</span>
                    <span style={{
                      fontWeight: 600,
                      color: !meta.exportedAt || meta.draftStatus === 'draft' ? '#b45309' : '#15803d'
                    }}>
                      {!meta.exportedAt || meta.draftStatus === 'draft' ? 'Drafted (Not Exported)' : 'Exported'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Created At</span>
                    <span style={{ fontWeight: 500 }}>{new Date(meta.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>Quick Actions</h3>
                <button
                  onClick={onSave}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 6,
                    backgroundColor: 'var(--bg-surface-alt)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  <Save size={16} /> Save Draft
                </button>
                <button
                  onClick={onExportDocxOrPptx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 6,
                    backgroundColor: brandColor,
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  <Download size={16} /> Download {isWord ? '.docx' : '.pptx'}
                </button>
                <button
                  onClick={() => setActiveSection('drafts')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 6,
                    backgroundColor: 'transparent',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  <Clock size={16} /> View Previous Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SECTION: NEW PRESENTATION TEMPLATES */}
        {activeSection === 'new' && (
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>New Presentation</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: 14 }}>
              Start with a clean blank canvas or choose a professionally designed presentation template.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              {/* Blank Presentation */}
              <div
                onClick={() => { onNew('blank'); onClose(); }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 16,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
              >
                <div style={{
                  height: 140,
                  backgroundColor: '#ffffff',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.03)'
                }}>
                  <FilePlus size={32} color={brandColor} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: brandColor, marginTop: 8 }}>Blank 16:9</span>
                </div>
                <h4 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Blank Presentation</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Clean 16:9 widescreen layout with standard title and subtitle placeholders.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '8px 14px',
                    borderRadius: 4,
                    backgroundColor: brandColor,
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Create Presentation
                </button>
              </div>

              {/* Executive Pitch Deck */}
              <div
                onClick={() => { onNew('executive'); onClose(); }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 16,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
              >
                <div style={{
                  height: 140,
                  background: 'linear-gradient(135deg, #0f6cbd 0%, #115ea3 100%)',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                  color: '#ffffff',
                  padding: 12,
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: 0.5, marginBottom: 4 }}>EXECUTIVE PITCH</div>
                  <div style={{ fontSize: 10, opacity: 0.85 }}>Modern Executive Theme</div>
                </div>
                <h4 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Executive Pitch Deck</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Tailored for leadership reviews, investor pitches, and strategic market proposals.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '8px 14px',
                    borderRadius: 4,
                    backgroundColor: '#0f6cbd',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Create Deck
                </button>
              </div>

              {/* Tech Showcase */}
              <div
                onClick={() => { onNew('tech'); onClose(); }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 16,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
              >
                <div style={{
                  height: 140,
                  backgroundColor: '#0b1120',
                  border: '1px solid #1e293b',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                  color: '#f8fafc',
                  padding: 12,
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#60a5fa', marginBottom: 4 }}>CIRCUIT COBALT</div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>Dark Mode Technical Deck</div>
                </div>
                <h4 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Tech & AI Showcase</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Dark mode architecture overview, product engineering launches, and API specs.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '8px 14px',
                    borderRadius: 4,
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Create Deck
                </button>
              </div>

              {/* Academic Lecture */}
              <div
                onClick={() => { onNew('academic'); onClose(); }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 16,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
              >
                <div style={{
                  height: 140,
                  backgroundColor: '#f8fafc',
                  border: '2px solid #0d9488',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                  color: '#0f172a',
                  padding: 12,
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0d9488', marginBottom: 4 }}>RESEARCH & LECTURE</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>Structured Agenda Layout</div>
                </div>
                <h4 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Academic Lecture</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Structured layout for university courses, research defenses, and paper presentations.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '8px 14px',
                    borderRadius: 4,
                    backgroundColor: '#0d9488',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Create Deck
                </button>
              </div>

              {/* Portfolio Showcase */}
              <div
                onClick={() => { onNew('portfolio'); onClose(); }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 16,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
              >
                <div style={{
                  height: 140,
                  backgroundColor: '#fffdf5',
                  border: '2px solid #d97706',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                  color: '#451a03',
                  padding: 12,
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#d97706', marginBottom: 4 }}>CREATIVE PORTFOLIO</div>
                  <div style={{ fontSize: 10, color: '#92400e' }}>Retrospect Amber Theme</div>
                </div>
                <h4 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Portfolio Showcase</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Visual gallery presentation for creative portfolios, photography, and case studies.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '8px 14px',
                    borderRadius: 4,
                    backgroundColor: '#d97706',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Create Deck
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SECTION: OPEN PRESENTATION */}
        {activeSection === 'open' && (
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Open Presentation</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: 14 }}>
              Open presentations from your local computer, convert PDF files to slides, or import markdown notes.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              {/* Browse Local Storage */}
              <div
                onClick={() => { onOpen(); onClose(); }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 24,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14
                }}
              >
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  backgroundColor: brandColor,
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <FolderOpen size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 4px' }}>Browse This Device</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
                    Select PowerPoint (.pptx, .ppt), Google Slides (.gslides), Markdown (.md), or JSON presentations.
                  </p>
                </div>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '8px 16px',
                    borderRadius: 4,
                    backgroundColor: brandColor,
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Browse Files...
                </button>
              </div>

              {/* Convert PDF Presentation */}
              {onConvertPdfToDeck && (
                <div
                  onClick={() => { onConvertPdfToDeck(); onClose(); }}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    padding: 24,
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14
                  }}
                >
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 8,
                    backgroundColor: '#d83b01',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Presentation size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 4px' }}>Convert PDF to Slides</h3>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
                      Extract pages from a PDF document and convert them into fully editable PowerPoint presentation slides.
                    </p>
                  </div>
                  <button
                    style={{
                      marginTop: 'auto',
                      padding: '8px 16px',
                      borderRadius: 4,
                      backgroundColor: '#d83b01',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Select PDF File...
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION: EXPORT */}
        {activeSection === 'export' && (
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>Export Formats</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: 14 }}>
              Export your working drafts into industry-standard office files or high-resolution PDFs.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              {/* Native Office OpenXML Format */}
              <div 
                onClick={onExportDocxOrPptx}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 24,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  transition: 'all 0.15s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 6,
                    backgroundColor: brandColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    {isWord ? <FileText size={20} /> : <Presentation size={20} />}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600 }}>
                      {isWord ? 'Microsoft Word (.docx)' : 'Microsoft PowerPoint (.pptx)'}
                    </h3>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>OpenXML Standard</span>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  {isWord 
                    ? 'Export editable document with headings, tables, formatting, and images compatible with Microsoft Word and Google Docs.' 
                    : 'Export editable presentation with slides, shapes, text boxes, and themes compatible with PowerPoint and Keynote.'}
                </p>
                <button style={{
                  padding: '6px 14px',
                  borderRadius: 4,
                  backgroundColor: brandColor,
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600
                }}>
                  Export Now
                </button>
              </div>

              {/* PDF Document */}
              <div 
                onClick={onExportPdf}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 24,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  transition: 'all 0.15s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 6,
                    backgroundColor: '#d83b01',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    <Download size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600 }}>PDF Document (.pdf)</h3>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Print Ready</span>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  Export high-resolution, pixel-perfect pages preserving print margins, fonts, and object alignments.
                </p>
                <button style={{
                  padding: '6px 14px',
                  borderRadius: 4,
                  backgroundColor: '#d83b01',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600
                }}>
                  Export PDF
                </button>
              </div>

              {/* Plain Text (.txt) */}
              {onExportText && (
                <div 
                  onClick={onExportText}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    padding: 24,
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                    transition: 'all 0.15s'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{
                      width: 40,
                      height: 40,
                      borderRadius: 6,
                      backgroundColor: '#605e5c',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff'
                    }}>
                      <FileText size={20} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: 15, fontWeight: 600 }}>Plain Text (.txt)</h3>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Slide Text & Notes</span>
                    </div>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                    Export readable text outline containing slide titles, bullet points, and speaker notes.
                  </p>
                  <button style={{
                    padding: '6px 14px',
                    borderRadius: 4,
                    backgroundColor: 'var(--bg-surface-alt)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12,
                    fontWeight: 600
                  }}>
                    Export Text
                  </button>
                </div>
              )}

              {/* Standalone HTML Presentation (.html) */}
              {onExportHtml && (
                <div 
                  onClick={onExportHtml}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    padding: 24,
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                    transition: 'all 0.15s'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <div style={{
                      width: 40,
                      height: 40,
                      borderRadius: 6,
                      backgroundColor: '#0f6cbd',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff'
                    }}>
                      <FileCode size={20} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: 15, fontWeight: 600 }}>Web Presentation (.html)</h3>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Standalone Web Deck</span>
                    </div>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                    Export a self-contained offline HTML slide deck playable directly in any browser.
                  </p>
                  <button style={{
                    padding: '6px 14px',
                    borderRadius: 4,
                    backgroundColor: '#0f6cbd',
                    color: '#fff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600
                  }}>
                    Export HTML
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION: SETTINGS */}
        {activeSection === 'settings' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div>
                <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Application Settings</h1>
                <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: 14 }}>
                  Customize presentation defaults, themes, autosave parameters, and local database archives.
                </p>
              </div>
              {backupStatus && (
                <div style={{
                  padding: '6px 14px',
                  borderRadius: 6,
                  backgroundColor: '#dcfce7',
                  color: '#15803d',
                  fontSize: 13,
                  fontWeight: 600,
                  border: '1px solid #86efac'
                }}>
                  {backupStatus}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, marginTop: 24 }}>
              {/* Card 1: Appearance & Theme */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 22,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <Sun size={20} color={brandColor} />
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Appearance & Theme</h3>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  Office Studio Deck standard light mode theme is permanently active.
                </p>
                <div style={{ display: 'inline-flex' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 18px',
                    borderRadius: 6,
                    border: `2px solid ${brandColor}`,
                    backgroundColor: 'rgba(216, 59, 1, 0.08)',
                    color: 'var(--text-primary)',
                    fontWeight: 700
                  }}>
                    <Sun size={16} color={brandColor} />
                    <span>Office Light (Standard)</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Presentation Defaults */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 22,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <Type size={20} color={brandColor} />
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Presentation Defaults</h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>Default Aspect Ratio</span>
                    <select
                      value={defaultRatio}
                      onChange={(e) => {
                        setDefaultRatio(e.target.value);
                        localStorage.setItem('deck_default_aspect_ratio', e.target.value);
                      }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 4,
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: 12
                      }}
                    >
                      <option value="16:9">16:9 (Widescreen)</option>
                      <option value="4:3">4:3 (Standard)</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>Default Heading Font</span>
                    <select
                      value={defaultHeadingFont}
                      onChange={(e) => {
                        setDefaultHeadingFont(e.target.value);
                        localStorage.setItem('deck_default_heading_font', e.target.value);
                      }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 4,
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: 12
                      }}
                    >
                      <option value="Segoe UI, sans-serif">Segoe UI</option>
                      <option value="Aptos, sans-serif">Aptos</option>
                      <option value="Calibri, sans-serif">Calibri</option>
                      <option value="Arial, sans-serif">Arial</option>
                      <option value="Trebuchet MS, sans-serif">Trebuchet MS</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>Default Body Font</span>
                    <select
                      value={defaultBodyFont}
                      onChange={(e) => {
                        setDefaultBodyFont(e.target.value);
                        localStorage.setItem('deck_default_body_font', e.target.value);
                      }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 4,
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: 12
                      }}
                    >
                      <option value="Segoe UI, sans-serif">Segoe UI</option>
                      <option value="Aptos, sans-serif">Aptos</option>
                      <option value="Calibri, sans-serif">Calibri</option>
                      <option value="Arial, sans-serif">Arial</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Card 3: Autosave & History */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 22,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <Clock size={20} color={brandColor} />
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Autosave & History</h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ fontSize: 13, fontWeight: 600, margin: '0 0 2px', color: 'var(--text-primary)' }}>Continuous Autosave</h4>
                      <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0 }}>Debounced persistence every 800ms</p>
                    </div>
                    <button
                      onClick={() => {
                        const next = !autosaveEnabled;
                        setAutosaveEnabled(next);
                        localStorage.setItem('deck_autosave_enabled', String(next));
                      }}
                      style={{
                        padding: '4px 12px',
                        borderRadius: 20,
                        backgroundColor: autosaveEnabled ? '#dcfce7' : '#fee2e2',
                        color: autosaveEnabled ? '#15803d' : '#b91c1c',
                        border: `1px solid ${autosaveEnabled ? '#86efac' : '#fca5a5'}`,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {autosaveEnabled ? 'Enabled' : 'Paused'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                    <div>
                      <h4 style={{ fontSize: 13, fontWeight: 600, margin: '0 0 2px', color: 'var(--text-primary)' }}>Revision Retention</h4>
                      <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0 }}>Rolling checkpoints stored per presentation</p>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>40 Revisions</span>
                  </div>
                </div>
              </div>

              {/* Card 4: Local Storage & Backup Archive */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 22,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <ShieldCheck size={20} color="#15803d" />
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Local Storage & Backup</h3>
                </div>

                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  All presentations and revision checkpoints remain strictly on your device in IndexedDB.
                </p>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={async () => {
                      try {
                        const all = await getAllDrafts();
                        const deckDrafts = all.filter((d) => d.meta.type === 'powerpoint');
                        const blob = new Blob([JSON.stringify({ version: '1.0.0', exportedAt: new Date().toISOString(), drafts: deckDrafts }, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `Deck_Studio_Backup_${new Date().toISOString().slice(0, 10)}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                        setBackupStatus('Backup archive downloaded!');
                        setTimeout(() => setBackupStatus(null), 3500);
                      } catch (err) {
                        console.error('Failed to export Deck backup', err);
                      }
                    }}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: 4,
                      backgroundColor: 'var(--bg-surface-alt, #f3f4f6)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6
                    }}
                  >
                    <Download size={14} /> Export Backup
                  </button>
                  <label style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: 4,
                    backgroundColor: 'var(--bg-surface-alt, #f3f4f6)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}>
                    <Database size={14} /> Restore
                    <input
                      type="file"
                      accept=".json"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const text = await file.text();
                          const parsed = JSON.parse(text);
                          if (parsed.drafts && Array.isArray(parsed.drafts)) {
                            for (const d of parsed.drafts) {
                              await saveDocument(d);
                            }
                            await refreshDrafts();
                            setBackupStatus(`Restored ${parsed.drafts.length} presentations!`);
                            setTimeout(() => setBackupStatus(null), 3500);
                          }
                        } catch (err) {
                          console.error('Failed to restore backup', err);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
