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
  CheckCircle2,
  Clock,
  HardDrive,
  Trash2,
  RotateCcw,
  Sparkles,
  BookOpen,
  Globe,
  Sun,
  BookmarkPlus,
  Database,
  Keyboard,
  ShieldCheck,
  Check,
  Type,
  Sliders,
  Layers,
  FileCode,
  Laptop
} from 'lucide-react';
import { AppMode, DocumentMeta, WordDocument, AnyOfficeDoc, DraftRevision } from '../../types/document';
import { 
  getAllDrafts, 
  getDraftRevisions, 
  saveDraftRevision, 
  deleteDraftRevision,
  deleteDraftRevisions,
  clearDraftRevisions,
  deleteDocument 
} from '../../services/storage';
import { WordLogoIcon } from '../WordIcons';

interface BackstageModalProps {
  isOpen: boolean;
  mode: AppMode;
  meta: DocumentMeta;
  currentDoc?: WordDocument;
  onClose: () => void;
  onBackToHome?: () => void;
  onNew: (templateType?: 'blank' | 'report' | 'resume' | 'notes') => void;
  onOpen: () => void;
  onSave: () => void;
  onExportDocxOrPptx: () => void;
  onExportPdf: () => void;
  onExportText?: () => void;
  onExportHtml?: () => void;
  onPrint: () => void;
  onConvertPdfToWord?: () => void;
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
  onConvertPdfToWord,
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

  // Application Settings State
  const [defaultPageSize, setDefaultPageSize] = useState<string>(() => localStorage.getItem('word_default_page_size') || 'Letter');
  const [defaultFont, setDefaultFont] = useState<string>(() => localStorage.getItem('word_default_font') || 'Aptos (Body)');
  const [defaultFontSize, setDefaultFontSize] = useState<string>(() => localStorage.getItem('word_default_font_size') || '11');
  const [defaultLineSpacing, setDefaultLineSpacing] = useState<string>(() => localStorage.getItem('word_default_line_spacing') || '1.15');
  const [autosaveEnabled, setAutosaveEnabled] = useState<boolean>(() => localStorage.getItem('word_autosave_enabled') !== 'false');
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  const brandColor = 'var(--word-brand, #0f6cbd)';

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
      const filtered = all.filter((d) => d.meta.type === 'word');
      filtered.sort((a, b) => {
        if (a.meta.id === meta.id) return -1;
        if (b.meta.id === meta.id) return 1;
        const aWords = (a as any).meta?.wordCount || (a as any).content?.rawText?.trim().split(/\s+/).filter(Boolean).length || 0;
        const bWords = (b as any).meta?.wordCount || (b as any).content?.rawText?.trim().split(/\s+/).filter(Boolean).length || 0;
        if (aWords > 0 && bWords === 0) return -1;
        if (bWords > 0 && aWords === 0) return 1;
        return (b.meta.updatedAt || 0) - (a.meta.updatedAt || 0);
      });
      setDraftsList(filtered);
      const targetId = selectedDocId || meta.id || filtered[0]?.meta.id;
      if (targetId) {
        const revs = await getDraftRevisions(targetId);
        setRevisions(revs);
      }
    } catch (err) {
      console.error('Failed to load Word drafts', err);
    } finally {
      setIsLoadingDrafts(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedDocId(meta.id);
      refreshDrafts();
    }
  }, [isOpen, meta.id]);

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

  const handleOpenDraft = (docToOpen?: AnyOfficeDoc) => {
    if (docToOpen && onLoadDoc) {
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
    if (window.confirm('Delete this draft? This will remove all local autosaved changes for this document.')) {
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
    if (window.confirm(`Delete ${count} selected draft${count > 1 ? 's' : ''}? This will remove local autosaved changes for these documents.`)) {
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
    if (window.confirm('Clear all revision history for this draft? The document itself will not be deleted.')) {
      await clearDraftRevisions(targetId);
      setSelectedRevIds(new Set());
      await refreshDrafts();
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'var(--bg-app, #f8f9fa)',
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
          <span>Back to Document</span>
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

        {/* Convert PDF to Word Button */}
        {onConvertPdfToWord && (
          <button
            onClick={onConvertPdfToWord}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              color: '#ffffff',
              borderRadius: 4,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            title="Convert and edit PDF files in Word"
          >
            <FileText size={16} />
            <span>Convert PDF to Word</span>
            <span style={{
              marginLeft: 'auto',
              backgroundColor: 'rgba(255, 255, 255, 0.22)',
              padding: '1px 6px',
              borderRadius: 4,
              fontSize: 10,
              fontWeight: 700
            }}>
              PDF
            </span>
          </button>
        )}

        {/* Save */}
        <button
          onClick={onSave}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            cursor: 'pointer'
          }}
        >
          <Save size={16} />
          <span>Save</span>
        </button>

        {/* Export */}
        <button
          data-testid="backstage-export-btn"
          onClick={() => setActiveSection('export')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            fontWeight: activeSection === 'export' ? 600 : 400,
            background: activeSection === 'export' ? 'rgba(255,255,255,0.2)' : 'transparent',
            cursor: 'pointer'
          }}
        >
          <Download size={16} />
          <span>Export</span>
        </button>

        {/* Print */}
        <button
          onClick={onPrint}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 14px',
            color: '#ffffff',
            borderRadius: 4,
            cursor: 'pointer'
          }}
        >
          <Printer size={16} />
          <span>Print</span>
        </button>

        <div style={{ flex: 1 }} />

        {/* Settings */}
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
            background: activeSection === 'settings' ? 'rgba(255,255,255,0.2)' : 'transparent',
            cursor: 'pointer'
          }}
        >
          <Settings size={16} />
          <span>Settings</span>
        </button>
      </div>

      {/* Backstage Content Area */}
      <div className="backstage-content" style={{
        flex: 1,
        padding: '36px 48px',
        overflowY: 'auto',
        minWidth: 0
      }}>
        {restoreNotification && (
          <div style={{
            backgroundColor: '#dcfce7',
            border: '1px solid #86efac',
            color: '#15803d',
            padding: '10px 16px',
            borderRadius: 6,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 500
          }}>
            <CheckCircle2 size={16} />
            {restoreNotification}
          </div>
        )}

        {/* SECTION: DRAFTS */}
        {activeSection === 'drafts' && (
          <div>
            <div className="drafts-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <h1 style={{ fontSize: 26, fontWeight: 700, margin: '0 0 6px', color: 'var(--text-primary)' }}>
                  Word Drafts & Previous Changes
                </h1>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13 }}>
                  All your work is stored automatically on this device. Review past autosaved revisions, restore changes, or resume unexported drafts.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setFilterDrafts('all')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: filterDrafts === 'all' ? brandColor : 'var(--bg-surface)',
                    color: filterDrafts === 'all' ? '#ffffff' : 'var(--text-primary)'
                  }}
                >
                  All Documents ({draftsList.length})
                </button>
                <button
                  onClick={() => setFilterDrafts('unexported')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: filterDrafts === 'unexported' ? '#b45309' : 'var(--bg-surface)',
                    color: filterDrafts === 'unexported' ? '#ffffff' : 'var(--text-primary)'
                  }}
                >
                  Drafted ({unexportedCount})
                </button>
              </div>
            </div>

            <div className="drafts-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 0.42fr) minmax(0, 1fr)', gap: 24, alignItems: 'start', minWidth: 0 }}>
              {/* Left Column: Draft Documents List */}
              <div className="drafts-list-column" style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-tertiary)', letterSpacing: 0.5 }}>
                    Active Word Drafts
                  </span>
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
                    border: '1px dashed var(--border-subtle)',
                    borderRadius: 8,
                    color: 'var(--text-secondary)',
                    fontSize: 13
                  }}>
                    No drafts found in this view.
                  </div>
                ) : (
                  displayedDrafts.map((docItem) => {
                    const isSelected = selectedDoc?.meta.id === docItem.meta.id;
                    const isChecked = selectedDraftIds.has(docItem.meta.id);
                    const isUnexported = !docItem.meta.exportedAt || docItem.meta.draftStatus === 'draft';
                    const words = (docItem as any).meta?.wordCount || (docItem as any).content?.rawText?.trim().split(/\s+/).filter(Boolean).length || 0;

                    return (
                      <div
                        key={docItem.meta.id}
                        onClick={() => setSelectedDocId(docItem.meta.id)}
                        style={{
                          backgroundColor: isChecked ? 'rgba(15, 108, 189, 0.04)' : 'var(--bg-surface)',
                          border: isSelected ? `2px solid ${brandColor}` : isChecked ? '1px solid #93c5fd' : '1px solid var(--border-subtle)',
                          borderRadius: 8,
                          padding: '12px 14px',
                          cursor: 'pointer',
                          boxShadow: isSelected ? '0 4px 12px rgba(0,0,0,0.08)' : 'var(--shadow-sm)',
                          transition: 'all 0.15s ease',
                          position: 'relative'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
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
                            <h4 
                              title={docItem.meta.title}
                              style={{ 
                                fontSize: 14, 
                                fontWeight: 600, 
                                margin: 0, 
                                color: 'var(--text-primary)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                minWidth: 0,
                                flex: 1
                              }}
                            >
                              {docItem.meta.title}
                            </h4>
                          </div>
                          <span style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: 4,
                            backgroundColor: isUnexported ? '#fef3c7' : '#dcfce7',
                            color: isUnexported ? '#b45309' : '#15803d',
                            border: `1px solid ${isUnexported ? '#fde68a' : '#86efac'}`,
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            lineHeight: 1.2
                          }}>
                            {isUnexported ? 'Draft' : 'Exported'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10, paddingLeft: 24 }}>
                          <span>{words} words</span>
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

              {/* Right Column: Previous Changes Timeline */}
              <div className="drafts-revisions-panel" style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 24,
                boxShadow: 'var(--shadow-sm)',
                minWidth: 0
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                      Previous Changes: {selectedDoc?.meta.title || meta.title}
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                      {revisions.length} autosaved revisions recorded. Autosave keeps your changes synced locally.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={async () => {
                        if (currentDoc) {
                          await saveDraftRevision(currentDoc, 'Manual checkpoint snapshot', false);
                          await refreshDrafts();
                        }
                      }}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 4,
                        backgroundColor: 'var(--bg-surface-alt, #f3f4f6)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        transition: 'all 0.15s ease'
                      }}
                      title="Save an instant manual snapshot"
                    >
                      <BookmarkPlus size={14} color={brandColor} />
                      Save Milestone Snapshot
                    </button>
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
                      Resume Working
                    </button>
                  </div>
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
                      As you write and format in Word, continuous autosave automatically snapshots your changes here so you can view or restore past revisions anytime.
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
                          className="draft-revision-card"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 16,
                            backgroundColor: isRevChecked ? 'rgba(15, 108, 189, 0.05)' : isLatest ? 'var(--bg-surface-alt, #f0f7ff)' : 'transparent',
                            border: isRevChecked ? '1px solid #93c5fd' : isLatest ? `1px solid ${brandColor}` : '1px solid var(--border-subtle)',
                            borderRadius: 6,
                            padding: '12px 16px',
                            position: 'relative',
                            zIndex: 1
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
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
                              backgroundColor: isLatest ? brandColor : '#9ca3af',
                              border: '2px solid #ffffff',
                              flexShrink: 0
                            }} />

                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--text-primary)' }}>
                                  {new Date(rev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </span>
                                <span style={{ fontSize: 11, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                                  {new Date(rev.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                </span>
                                {isLatest && (
                                  <span style={{ fontSize: 10, backgroundColor: brandColor, color: '#ffffff', padding: '1px 8px', borderRadius: 10, fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    CURRENT ACTIVE
                                  </span>
                                )}
                                {!rev.isAutosave && (
                                  <span style={{ fontSize: 10, backgroundColor: '#059669', color: '#ffffff', padding: '1px 8px', borderRadius: 10, fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    MANUAL CHECKPOINT
                                  </span>
                                )}
                              </div>
                              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                                {rev.summary} • {rev.wordCount || 0} words
                              </p>
                            </div>
                          </div>

                          <div className="draft-revision-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <button
                              onClick={() => handleRestoreRevision(rev)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '5px 12px',
                                borderRadius: 4,
                                backgroundColor: isLatest ? brandColor : 'var(--bg-surface-alt, #f3f4f6)',
                                color: isLatest ? '#ffffff' : 'var(--text-primary)',
                                border: '1px solid var(--border-subtle)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                              title="Revert document state to this autosaved revision"
                            >
                              <RotateCcw size={12} />
                              {isLatest ? 'Reload Revision' : 'Restore This Draft'}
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
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 24, color: 'var(--text-primary)' }}>Document Information</h1>

            {onConvertPdfToWord && (
              <div 
                onClick={onConvertPdfToWord}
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
                    background: 'linear-gradient(135deg, #0f6cbd, #0078d4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Convert PDF to Editable Word</h3>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                      Extract text, headings, layout, and tables from an existing PDF file to edit and save as a Word document (.docx).
                    </p>
                  </div>
                </div>
                <button style={{
                  padding: '6px 14px',
                  borderRadius: 4,
                  backgroundColor: brandColor,
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: 'none'
                }}>
                  Import PDF to Word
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
                    <WordLogoIcon size={44} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 4px' }}>{meta.title}</h2>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                      Microsoft Word Document (.docx)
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

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Word Count</span>
                    <span style={{ fontWeight: 500 }}>{meta.wordCount || 0} words</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Page Layout</span>
                    <span style={{ fontWeight: 500 }}>US Letter (Portrait, 1" Margins)</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={14} /> Last Modified
                    </span>
                    <span style={{ fontWeight: 500 }}>{new Date(meta.updatedAt).toLocaleString()}</span>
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
                <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px' }}>Quick Actions</h3>
                <button
                  onClick={onSave}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 6,
                    backgroundColor: 'var(--bg-surface-alt, #f3f4f6)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  <Save size={16} /> Save Document Now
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
                    cursor: 'pointer',
                    border: 'none'
                  }}
                >
                  <Download size={16} /> Download .docx
                </button>
                {onConvertPdfToWord && (
                  <button
                    onClick={onConvertPdfToWord}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 14px',
                      borderRadius: 6,
                      backgroundColor: 'var(--bg-surface-alt, #f3f4f6)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: 'pointer'
                    }}
                  >
                    <FileText size={16} /> Convert PDF to Word
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SECTION: NEW TEMPLATES */}
        {activeSection === 'new' && (
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>New Document</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: 14 }}>
              Start with a clean blank document or choose a professionally formatted Office template.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 20 }}>
              {/* Blank Document */}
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = brandColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                <div style={{
                  height: 170,
                  backgroundColor: 'var(--bg-surface-alt, #f8fafc)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14
                }}>
                  {/* Miniature Sheet */}
                  <div style={{
                    width: 110,
                    height: 146,
                    backgroundColor: '#ffffff',
                    borderRadius: 3,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                    border: '1px solid rgba(0,0,0,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 8,
                    position: 'relative'
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: 6,
                      left: 6,
                      right: 6,
                      bottom: 6,
                      border: '1px dashed rgba(0, 120, 212, 0.25)',
                      borderRadius: 2
                    }} />
                    <FilePlus size={28} color={brandColor} />
                    <span style={{ fontSize: 9, fontWeight: 700, color: brandColor, marginTop: 6 }}>Blank</span>
                  </div>
                </div>
                <h4 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Blank Document</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Start typing with standard 1-inch margins and Aptos body typography.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '7px 14px',
                    borderRadius: 4,
                    backgroundColor: brandColor,
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <FilePlus size={14} /> Create Blank
                </button>
              </div>

              {/* Quarterly Report Template */}
              <div
                onClick={() => { onNew('report'); onClose(); }}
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = brandColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                <div style={{
                  height: 170,
                  backgroundColor: 'var(--bg-surface-alt, #f8fafc)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14
                }}>
                  {/* Miniature Sheet */}
                  <div style={{
                    width: 110,
                    height: 146,
                    backgroundColor: '#ffffff',
                    borderRadius: 3,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                    border: '1px solid rgba(0,0,0,0.08)',
                    padding: '8px 7px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}>
                    <div style={{ width: '70%', height: 6, backgroundColor: '#0f6cbd', borderRadius: 1 }} />
                    <div style={{ width: '95%', height: 3, backgroundColor: '#cbd5e1', borderRadius: 1, marginTop: 2 }} />
                    <div style={{ width: '85%', height: 3, backgroundColor: '#cbd5e1', borderRadius: 1 }} />
                    <div style={{ width: '60%', height: 3, backgroundColor: '#cbd5e1', borderRadius: 1 }} />
                    {/* Mini Table */}
                    <div style={{
                      marginTop: 4,
                      border: '1px solid #94a3b8',
                      borderRadius: 1,
                      overflow: 'hidden'
                    }}>
                      <div style={{ height: 6, backgroundColor: '#e2e8f0', borderBottom: '1px solid #94a3b8' }} />
                      <div style={{ height: 5, borderBottom: '1px solid #e2e8f0' }} />
                      <div style={{ height: 5 }} />
                    </div>
                  </div>
                </div>
                <h4 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Business Strategy Report</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Executive summary, strategic roadmap deliverables, and resource allocation matrix.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '7px 14px',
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
                  <Sparkles size={14} color={brandColor} /> Use Template
                </button>
              </div>

              {/* Resume Template */}
              <div
                onClick={() => { onNew('resume'); onClose(); }}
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = brandColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                <div style={{
                  height: 170,
                  backgroundColor: 'var(--bg-surface-alt, #f8fafc)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14
                }}>
                  {/* Miniature Sheet */}
                  <div style={{
                    width: 110,
                    height: 146,
                    backgroundColor: '#fffdfa',
                    borderRadius: 3,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                    border: '1px solid rgba(0,0,0,0.08)',
                    padding: '8px 7px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3
                  }}>
                    <div style={{ width: '50%', height: 6, backgroundColor: '#1e3a8a', borderRadius: 1 }} />
                    <div style={{ width: '80%', height: 2, backgroundColor: '#94a3b8', borderRadius: 1, margin: '2px 0' }} />
                    <div style={{ display: 'flex', gap: 4, marginTop: 2 }}>
                      <div style={{ width: '35%', display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div style={{ height: 4, backgroundColor: '#3b82f6', borderRadius: 1 }} />
                        <div style={{ height: 2, backgroundColor: '#cbd5e1' }} />
                        <div style={{ height: 2, backgroundColor: '#cbd5e1' }} />
                      </div>
                      <div style={{ width: '65%', display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div style={{ height: 4, backgroundColor: '#0284c7', borderRadius: 1 }} />
                        <div style={{ height: 2, backgroundColor: '#cbd5e1' }} />
                        <div style={{ height: 2, backgroundColor: '#cbd5e1' }} />
                        <div style={{ height: 2, backgroundColor: '#cbd5e1' }} />
                      </div>
                    </div>
                  </div>
                </div>
                <h4 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Modern Resume</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Professional curriculum vitae layout with structured experience and education sections.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '7px 14px',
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
                  <Sparkles size={14} color={brandColor} /> Use Template
                </button>
              </div>

              {/* Notes Template */}
              <div
                onClick={() => { onNew('notes'); onClose(); }}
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = brandColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                <div style={{
                  height: 170,
                  backgroundColor: 'var(--bg-surface-alt, #f8fafc)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14
                }}>
                  {/* Miniature Sheet */}
                  <div style={{
                    width: 110,
                    height: 146,
                    backgroundColor: '#ffffff',
                    borderRadius: 3,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                    border: '1px solid rgba(0,0,0,0.08)',
                    padding: '8px 7px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}>
                    <div style={{ width: '60%', height: 6, backgroundColor: '#059669', borderRadius: 1 }} />
                    <div style={{ width: '90%', height: 2, backgroundColor: '#94a3b8', borderRadius: 1 }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 4 }}>
                      <div style={{ width: 4, height: 4, border: '1px solid #059669', borderRadius: 1 }} />
                      <div style={{ width: '75%', height: 3, backgroundColor: '#cbd5e1' }} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <div style={{ width: 4, height: 4, border: '1px solid #059669', borderRadius: 1 }} />
                      <div style={{ width: '65%', height: 3, backgroundColor: '#cbd5e1' }} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <div style={{ width: 4, height: 4, border: '1px solid #059669', borderRadius: 1 }} />
                      <div style={{ width: '80%', height: 3, backgroundColor: '#cbd5e1' }} />
                    </div>
                  </div>
                </div>
                <h4 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px', color: 'var(--text-primary)' }}>Meeting Notes & Minutes</h4>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px', flex: 1 }}>
                  Structured agenda items, discussion minutes, decisions, and action trackers.
                </p>
                <button
                  style={{
                    marginTop: 'auto',
                    padding: '7px 14px',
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
                  <Sparkles size={14} color={brandColor} /> Use Template
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SECTION: OPEN */}
        {activeSection === 'open' && (
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Open Document</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: 14 }}>
              Open documents from your local file system, convert a PDF, or resume working on recent files.
            </p>

            <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
              <button
                onClick={() => { onOpen(); onClose(); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 20px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <FolderOpen size={24} color={brandColor} />
                <div style={{ textAlign: 'left' }}>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Browse Local Files</h4>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Open .docx, .pdf, .txt, or .json files</span>
                </div>
              </button>

              {onConvertPdfToWord && (
                <button
                  onClick={() => { onConvertPdfToWord(); onClose(); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 20px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  <FileText size={24} color="#d83b01" />
                  <div style={{ textAlign: 'left' }}>
                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Convert PDF to Word</h4>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Transform PDF into editable text & tables</span>
                  </div>
                </button>
              )}
            </div>

            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Recent Documents on Device</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {draftsList.map((docItem) => (
                <div
                  key={docItem.meta.id}
                  onClick={() => handleOpenDraft(docItem)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 6,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <FileText size={18} color={brandColor} />
                    <div>
                      <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{docItem.meta.title}</h4>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                        Last updated {formatTimeAgo(docItem.meta.updatedAt)} • {(docItem as any).meta?.wordCount || 0} words
                      </span>
                    </div>
                  </div>
                  <button style={{
                    padding: '4px 12px',
                    borderRadius: 4,
                    backgroundColor: brandColor,
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}>
                    Open
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION: EXPORT */}
        {activeSection === 'export' && (
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>Export Document</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: 14 }}>
              Export your Word document into standard office packages, vector PDFs, plain text, or standalone HTML web pages.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 20 }}>
              {/* Microsoft Word (.docx) */}
              <div 
                data-testid="export-docx-card"
                onClick={onExportDocxOrPptx}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 24,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = brandColor;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 8,
                    backgroundColor: brandColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    <FileText size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 2px', color: 'var(--text-primary)' }}>Microsoft Word (.docx)</h3>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>OpenXML Standard (ECMA-376)</span>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 20px', flex: 1, lineHeight: 1.5 }}>
                  Export editable document with headings, tables, formatting, margins, and inline images fully compatible with Microsoft Word and Google Docs.
                </p>
                <button 
                  style={{
                    marginTop: 'auto',
                    padding: '8px 16px',
                    borderRadius: 4,
                    backgroundColor: brandColor,
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <Download size={14} /> Export .docx
                </button>
              </div>

              {/* PDF Document (.pdf) */}
              <div 
                onClick={onExportPdf}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 24,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = '#d83b01';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 8,
                    backgroundColor: '#d83b01',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    <Download size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 2px', color: 'var(--text-primary)' }}>PDF Document (.pdf)</h3>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Print-Ready Vector Layout</span>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 20px', flex: 1, lineHeight: 1.5 }}>
                  Export high-resolution, pixel-perfect pages preserving print margins, running headers, footers, page numbering, and object alignments.
                </p>
                <button 
                  style={{
                    marginTop: 'auto',
                    padding: '8px 16px',
                    borderRadius: 4,
                    backgroundColor: '#d83b01',
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <Download size={14} /> Export PDF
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
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'all 0.18s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                    e.currentTarget.style.borderColor = '#323130';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: 8,
                      backgroundColor: '#323130',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff'
                    }}>
                      <BookOpen size={22} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 2px', color: 'var(--text-primary)' }}>Plain Text (.txt)</h3>
                      <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Raw Unformatted Content</span>
                    </div>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 20px', flex: 1, lineHeight: 1.5 }}>
                    Export raw unformatted plain text without tags or styling, ideal for documentation, terminal tools, scripts, and notes.
                  </p>
                  <button 
                    style={{
                      marginTop: 'auto',
                      padding: '8px 16px',
                      borderRadius: 4,
                      backgroundColor: '#323130',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6
                    }}
                  >
                    <Download size={14} /> Export .txt
                  </button>
                </div>
              )}

              {/* Standalone HTML Web Page (.html) */}
              <div 
                onClick={onExportHtml || onExportText}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 8,
                  padding: 24,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.18s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = '#5c2d91';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                  <div style={{
                    width: 44,
                    height: 44,
                    borderRadius: 8,
                    backgroundColor: '#5c2d91',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff'
                  }}>
                    <Globe size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 2px', color: 'var(--text-primary)' }}>Web Page (.html)</h3>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>Standalone Web Layout</span>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 20px', flex: 1, lineHeight: 1.5 }}>
                  Export clean, responsive semantic HTML with embedded styles, typography, and tables ready to host, send, or publish.
                </p>
                <button 
                  style={{
                    marginTop: 'auto',
                    padding: '8px 16px',
                    borderRadius: 4,
                    backgroundColor: '#5c2d91',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <Globe size={14} /> Export HTML
                </button>
              </div>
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
                  Customize appearance, document defaults, autosave behavior, and local storage.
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
              {/* Card 1: Appearance & Display Theme */}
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
                  Office Studio standard light mode theme is active.
                </p>

                <div style={{ display: 'inline-flex' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: '10px 18px',
                      borderRadius: 6,
                      border: `2px solid ${brandColor}`,
                      backgroundColor: 'rgba(15, 108, 189, 0.08)',
                      color: 'var(--text-primary)',
                      fontWeight: 700
                    }}
                  >
                    <Sun size={16} color={brandColor} />
                    <span>Office Light (Standard)</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Document & Typography Defaults */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 22,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <Type size={20} color={brandColor} />
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Document Defaults</h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>Default Page Size</span>
                    <select
                      value={defaultPageSize}
                      onChange={(e) => {
                        setDefaultPageSize(e.target.value);
                        localStorage.setItem('word_default_page_size', e.target.value);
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
                      <option value="Letter">US Letter (8.5" × 11")</option>
                      <option value="A4">A4 (210 × 297 mm)</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>Default Body Font</span>
                    <select
                      value={defaultFont}
                      onChange={(e) => {
                        setDefaultFont(e.target.value);
                        localStorage.setItem('word_default_font', e.target.value);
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
                      <option value="Aptos (Body)">Aptos (Body)</option>
                      <option value="Calibri">Calibri</option>
                      <option value="Arial">Arial</option>
                      <option value="Times New Roman">Times New Roman</option>
                      <option value="Segoe UI">Segoe UI</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>Default Line Spacing</span>
                    <select
                      value={defaultLineSpacing}
                      onChange={(e) => {
                        setDefaultLineSpacing(e.target.value);
                        localStorage.setItem('word_default_line_spacing', e.target.value);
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
                      <option value="1.0">1.0 (Single)</option>
                      <option value="1.15">1.15 (Standard)</option>
                      <option value="1.5">1.5 (Relaxed)</option>
                      <option value="2.0">2.0 (Double)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Card 3: Autosave & Snapshot Behavior */}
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
                        localStorage.setItem('word_autosave_enabled', String(next));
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
                      <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0 }}>Maximum rolling checkpoints stored per draft</p>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>40 Revisions</span>
                  </div>
                </div>
              </div>

              {/* Card 4: Local Storage & Offline Privacy */}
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
                  All documents and revisions remain strictly on your device in IndexedDB (<code style={{ fontSize: 11, backgroundColor: 'var(--bg-surface-alt)', padding: '1px 4px', borderRadius: 3 }}>WordStudioDB</code>).
                </p>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={async () => {
                      try {
                        const all = await getAllDrafts();
                        const blob = new Blob([JSON.stringify({ version: '1.0.0', exportedAt: new Date().toISOString(), drafts: all }, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `Word_Studio_Backup_${new Date().toISOString().slice(0, 10)}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                        setBackupStatus('Backup archive downloaded!');
                        setTimeout(() => setBackupStatus(null), 3500);
                      } catch (err) {
                        console.error('Failed to export backup', err);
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
                    <Download size={13} /> Export Backup
                  </button>

                  <button
                    onClick={async () => {
                      if (window.confirm('Clear all local revision history snapshots? Your active document contents will be preserved.')) {
                        try {
                          for (let i = 0; i < localStorage.length; i++) {
                            const k = localStorage.key(i);
                            if (k && k.startsWith('office_draft_rev_word_')) {
                              localStorage.removeItem(k);
                            }
                          }
                          await refreshDrafts();
                          setBackupStatus('Revision history cache cleared!');
                          setTimeout(() => setBackupStatus(null), 3500);
                        } catch (e) {
                          console.error(e);
                        }
                      }
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 4,
                      backgroundColor: 'transparent',
                      color: '#dc2626',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <Trash2 size={13} /> Clear Cache
                  </button>
                </div>
              </div>

              {/* Card 5: Keyboard Shortcuts Reference */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 22,
                boxShadow: 'var(--shadow-sm)',
                gridColumn: '1 / -1'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <Keyboard size={20} color={brandColor} />
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Keyboard Shortcuts Reference</h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Save Document</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>⌘ S</kbd>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Undo</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>⌘ Z</kbd>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Redo</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>⌘ ⇧ Z</kbd>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Bold / Italic / Underline</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>⌘ B / I / U</kbd>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Find and Replace</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>⌘ F</kbd>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Print / PDF</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>⌘ P</kbd>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Insert Page Break</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>⌘ ↵</kbd>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-surface-alt, #f8fafc)', borderRadius: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Backstage / File Menu</span>
                    <kbd style={{ backgroundColor: 'var(--bg-surface)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>Alt + F</kbd>
                  </div>
                </div>
              </div>

              {/* Card 6: Application & Engine Info */}
              <div style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 16,
                gridColumn: '1 / -1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: 'var(--text-secondary)',
                fontSize: 12
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <WordLogoIcon size={22} />
                  <span><strong>Microsoft Word Studio Desktop</strong> • Version 1.0.0 (Build 2026.10)</span>
                </div>
                <span>React 19 • TypeScript • OpenXML ECMA-376 Engine</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
