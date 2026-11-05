import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, 
  FilePlus, 
  FolderOpen, 
  Clock, 
  CheckCircle2, 
  Trash2, 
  Copy, 
  Search, 
  ArrowRight, 
  RotateCcw, 
  X,
  RefreshCw,
  Edit2,
  Check,
  Tv,
  Layout,
  Presentation
} from 'lucide-react';
import { PresentationDocument, DraftRevision } from '../../types/document';
import { 
  getAllDrafts, 
  getDraftRevisions, 
  deleteDocument, 
  duplicateDocument,
  deleteDraftRevision,
  clearDraftRevisions,
  updateDocumentTitle
} from '../../services/storage';

interface HomePageProps {
  currentDoc: PresentationDocument | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onResumeCurrentDoc: () => void;
  onNewPresentation: (templateType?: 'blank' | 'executive' | 'tech' | 'academic' | 'portfolio') => void;
  onOpenPresentation: () => void;
  onConvertPdf?: () => void;
  onSelectDraft: (doc: PresentationDocument) => void;
  onRestoreRevision: (doc: PresentationDocument) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  currentDoc,
  theme,
  onToggleTheme,
  onResumeCurrentDoc,
  onNewPresentation,
  onOpenPresentation,
  onConvertPdf,
  onSelectDraft,
  onRestoreRevision
}) => {
  const [draftsList, setDraftsList] = useState<PresentationDocument[]>([]);
  const [isLoadingDrafts, setIsLoadingDrafts] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'all' | 'drafts' | 'exported'>('all');
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  
  // Inline rename state
  const [renamingDocId, setRenamingDocId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');

  // Revisions modal state
  const [revisionsModalDoc, setRevisionsModalDoc] = useState<PresentationDocument | null>(null);
  const [revisions, setRevisions] = useState<DraftRevision[]>([]);
  const [isLoadingRevisions, setIsLoadingRevisions] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);

  const brandColor = '#c43e1c';

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const refreshDrafts = async () => {
    setIsLoadingDrafts(true);
    try {
      const all = await getAllDrafts();
      const pptDocs = all.filter(d => d.meta.type === 'powerpoint') as PresentationDocument[];
      setDraftsList(pptDocs);
    } catch (err) {
      console.error('Failed to load presentation drafts', err);
    } finally {
      setIsLoadingDrafts(false);
    }
  };

  useEffect(() => {
    refreshDrafts();
  }, []);

  const formatRelativeTime = (ts?: number) => {
    if (!ts) return 'Unknown';
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  // Filtered presentations
  const filteredDocs = useMemo(() => {
    return draftsList.filter(d => {
      // Filter tab
      if (filterMode === 'drafts') {
        const isDraft = !d.meta.exportedAt || (d.meta.updatedAt > (d.meta.exportedAt || 0));
        if (!isDraft) return false;
      } else if (filterMode === 'exported') {
        const isExported = !!d.meta.exportedAt && (d.meta.updatedAt <= (d.meta.exportedAt || 0));
        if (!isExported) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = (d.meta.title || '').toLowerCase().includes(q);
        const slideTextMatch = d.content?.slides?.some(s => 
          s.objects?.some(obj => (obj.text || '').toLowerCase().includes(q))
        );
        return titleMatch || !!slideTextMatch;
      }
      return true;
    });
  }, [draftsList, filterMode, searchQuery]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedDocIds(new Set(filteredDocs.map(d => d.meta.id)));
    } else {
      setSelectedDocIds(new Set());
    }
  };

  const handleToggleSelectDoc = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedDocIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedDocIds.size === 0) return;
    const count = selectedDocIds.size;
    if (window.confirm(`Delete ${count} selected presentation${count > 1 ? 's' : ''}? This will permanently remove them and all local autosaved drafts.`)) {
      for (const id of Array.from(selectedDocIds)) {
        await deleteDocument(id);
      }
      setSelectedDocIds(new Set());
      await refreshDrafts();
      showNotification(`Deleted ${count} presentation${count > 1 ? 's' : ''}`);
    }
  };

  const handleDeleteSingle = async (doc: PresentationDocument, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Delete "${doc.meta.title}"? This will remove all local autosaved slides and changes.`)) {
      await deleteDocument(doc.meta.id);
      setSelectedDocIds(prev => {
        const next = new Set(prev);
        next.delete(doc.meta.id);
        return next;
      });
      await refreshDrafts();
      showNotification(`Deleted "${doc.meta.title}"`);
    }
  };

  const handleDuplicate = async (doc: PresentationDocument, e: React.MouseEvent) => {
    e.stopPropagation();
    const cloned = await duplicateDocument(doc.meta.id);
    if (cloned) {
      await refreshDrafts();
      showNotification(`Created copy of "${doc.meta.title}"`);
    }
  };

  const handleStartRename = (doc: PresentationDocument, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingDocId(doc.meta.id);
    setRenameValue(doc.meta.title);
  };

  const handleSaveRename = async (docId: string, e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) e.stopPropagation();
    if (renameValue.trim()) {
      await updateDocumentTitle(docId, renameValue.trim());
      await refreshDrafts();
      showNotification('Renamed presentation');
    }
    setRenamingDocId(null);
  };

  const handleOpenRevisionsModal = async (doc: PresentationDocument, e: React.MouseEvent) => {
    e.stopPropagation();
    setRevisionsModalDoc(doc);
    setIsLoadingRevisions(true);
    try {
      const revs = await getDraftRevisions(doc.meta.id);
      setRevisions(revs);
    } catch (err) {
      console.error('Failed to load revisions', err);
    } finally {
      setIsLoadingRevisions(false);
    }
  };

  const handleRestoreFromModal = (rev: DraftRevision) => {
    setRevisionsModalDoc(null);
    onRestoreRevision(rev.docSnapshot as PresentationDocument);
  };

  const handleDeleteRevision = async (revId: string) => {
    if (!revisionsModalDoc) return;
    await deleteDraftRevision(revisionsModalDoc.meta.id, revId);
    const updated = await getDraftRevisions(revisionsModalDoc.meta.id);
    setRevisions(updated);
    showNotification('Revision deleted');
  };

  const handleClearAllRevisions = async () => {
    if (!revisionsModalDoc) return;
    if (window.confirm(`Clear all ${revisions.length} saved revisions for "${revisionsModalDoc.meta.title}"?`)) {
      await clearDraftRevisions(revisionsModalDoc.meta.id);
      setRevisions([]);
      showNotification('All revisions cleared');
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      width: '100vw',
      height: '100vh',
      backgroundColor: 'var(--bg-app)',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-family-base)',
      overflow: 'hidden'
    }}>
      {/* Top Application Bar */}
      <header style={{
        height: 48,
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        flexShrink: 0,
        position: 'relative',
        zIndex: 10
      }}>
        {/* Left Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: 6,
            backgroundColor: brandColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 2px 6px rgba(196, 62, 28, 0.3)'
          }}>
            <Presentation size={19} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: -0.2 }}>Deck</span>
            <span style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: -2 }}>Office Studio</span>
          </div>
        </div>

        {/* Center Search Input */}
        <div style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(540px, 38vw)'
        }}>
          <div style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 6,
            padding: '0 10px',
            height: 32,
            transition: 'all 0.15s ease'
          }}>
            <Search size={14} color="var(--text-secondary)" style={{ flexShrink: 0, marginRight: 8 }} />
            <input
              type="text"
              placeholder="Search presentations, slides, or drafts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 12.5,
                color: 'var(--text-primary)'
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2, display: 'flex' }}
              >
                <X size={13} color="var(--text-secondary)" />
              </button>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Resume active presentation button if present */}
          {currentDoc && (
            <button
              onClick={onResumeCurrentDoc}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                backgroundColor: 'rgba(196, 62, 28, 0.1)',
                color: brandColor,
                border: `1px solid rgba(196, 62, 28, 0.25)`,
                borderRadius: 6,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Return to currently open presentation"
            >
              <span>Resume: {currentDoc.meta.title.length > 20 ? currentDoc.meta.title.slice(0, 18) + '…' : currentDoc.meta.title}</span>
              <ArrowRight size={14} />
            </button>
          )}

        </div>
      </header>

      {/* Main Scrollable View */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '32px 48px 64px',
        maxWidth: 1280,
        width: '100%',
        margin: '0 auto'
      }}>
        {/* Floating Notification */}
        {notification && (
          <div style={{
            position: 'fixed',
            top: 60,
            right: 24,
            backgroundColor: '#107c41',
            color: '#ffffff',
            padding: '10px 18px',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <CheckCircle2 size={16} />
            {notification}
          </div>
        )}

        {/* SECTION 1: NEW (Prominent Top Section) */}
        <section style={{ marginBottom: 40 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>New</h2>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                Start authoring with a clean blank canvas or choose an executive slide deck template.
              </p>
            </div>

            {/* Quick Actions Bar */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={onOpenPresentation}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 14px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 6,
                  color: 'var(--text-primary)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  transition: 'all 0.15s ease'
                }}
                title="Open presentation from device (.pptx, .pdf, .md, .txt, .html)"
              >
                <FolderOpen size={15} color={brandColor} />
                <span>Open File...</span>
              </button>

              {onConvertPdf && (
                <button
                  onClick={onConvertPdf}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 14px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 6,
                    color: 'var(--text-primary)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                    transition: 'all 0.15s ease'
                  }}
                  title="Extract & convert PDF into editable presentation slides"
                >
                  <FileText size={15} color="#d83b01" />
                  <span>Convert PDF to Deck</span>
                </button>
              )}
            </div>
          </div>

          {/* Template Cards Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 16
          }}>
            {/* Card 1: Blank Presentation */}
            <div
              onClick={() => onNewPresentation('blank')}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 14,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: 'var(--shadow-sm)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.08)';
                e.currentTarget.style.borderColor = brandColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              <div style={{
                height: 120,
                backgroundColor: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: 140,
                  height: 80,
                  backgroundColor: '#ffffff',
                  borderRadius: 4,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(0,0,0,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 6, left: 6, right: 6, bottom: 6,
                    border: `1px dashed rgba(196, 62, 28, 0.3)`,
                    borderRadius: 2
                  }} />
                  <FilePlus size={24} color={brandColor} />
                </div>
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                Blank Presentation
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                Clean 16:9 widescreen title & content layout
              </span>
            </div>

            {/* Card 2: Executive Pitch Deck */}
            <div
              onClick={() => onNewPresentation('executive')}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 14,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: 'var(--shadow-sm)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.08)';
                e.currentTarget.style.borderColor = brandColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              <div style={{
                height: 120,
                backgroundColor: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12
              }}>
                <div style={{
                  width: 140,
                  height: 80,
                  backgroundColor: '#ffffff',
                  borderRadius: 4,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(0,0,0,0.08)',
                  padding: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 4
                }}>
                  <div style={{ height: 6, width: '70%', backgroundColor: '#0f6cbd', borderRadius: 1 }} />
                  <div style={{ height: 3, width: '45%', backgroundColor: '#94a3b8', borderRadius: 1 }} />
                  <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                    <div style={{ width: 30, height: 20, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 2 }} />
                    <div style={{ width: 30, height: 20, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 2 }} />
                    <div style={{ width: 30, height: 20, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 2 }} />
                  </div>
                </div>
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                Executive Pitch Deck
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                Problem, solution, market opportunity & traction
              </span>
            </div>

            {/* Card 3: Next-Gen Tech Showcase */}
            <div
              onClick={() => onNewPresentation('tech')}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 14,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: 'var(--shadow-sm)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.08)';
                e.currentTarget.style.borderColor = brandColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              <div style={{
                height: 120,
                backgroundColor: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12
              }}>
                <div style={{
                  width: 140,
                  height: 80,
                  backgroundColor: '#0f172a',
                  borderRadius: 4,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  padding: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 4
                }}>
                  <div style={{ height: 6, width: '65%', backgroundColor: '#38bdf8', borderRadius: 1 }} />
                  <div style={{ height: 3, width: '40%', backgroundColor: '#64748b', borderRadius: 1 }} />
                  <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                    <div style={{ width: 28, height: 18, backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 2 }} />
                    <div style={{ width: 28, height: 18, backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 2 }} />
                    <div style={{ width: 28, height: 18, backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 2 }} />
                  </div>
                </div>
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                Tech & Product Showcase
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                Dark graphite theme with product feature matrix
              </span>
            </div>

            {/* Card 4: Academic & Research */}
            <div
              onClick={() => onNewPresentation('academic')}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 14,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: 'var(--shadow-sm)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.08)';
                e.currentTarget.style.borderColor = brandColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              <div style={{
                height: 120,
                backgroundColor: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12
              }}>
                <div style={{
                  width: 140,
                  height: 80,
                  backgroundColor: '#ffffff',
                  borderRadius: 4,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(0,0,0,0.08)',
                  padding: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3
                }}>
                  <div style={{ height: 6, width: '50%', backgroundColor: '#b45309', borderRadius: 1 }} />
                  <div style={{ height: 2, backgroundColor: '#e2e8f0', margin: '2px 0' }} />
                  <div style={{ height: 3, width: '100%', backgroundColor: '#94a3b8' }} />
                  <div style={{ height: 3, width: '90%', backgroundColor: '#cbd5e1' }} />
                  <div style={{ height: 3, width: '80%', backgroundColor: '#cbd5e1' }} />
                </div>
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                Academic & Research
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                Structured methodology, findings, and citation tables
              </span>
            </div>

            {/* Card 5: Creative Portfolio */}
            <div
              onClick={() => onNewPresentation('portfolio')}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                padding: 14,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: 'var(--shadow-sm)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.08)';
                e.currentTarget.style.borderColor = brandColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              <div style={{
                height: 120,
                backgroundColor: 'var(--bg-surface-alt)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12
              }}>
                <div style={{
                  width: 140,
                  height: 80,
                  backgroundColor: '#ffffff',
                  borderRadius: 4,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(0,0,0,0.08)',
                  padding: 6,
                  display: 'flex',
                  gap: 6
                }}>
                  <div style={{ width: 50, height: '100%', backgroundColor: '#fbeee9', border: '1px solid #fdba74', borderRadius: 2 }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3, justifyContent: 'center' }}>
                    <div style={{ height: 5, width: '80%', backgroundColor: '#c43e1c' }} />
                    <div style={{ height: 2, width: '50%', backgroundColor: '#94a3b8' }} />
                    <div style={{ height: 2, width: '90%', backgroundColor: '#cbd5e1' }} />
                  </div>
                </div>
              </div>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                Portfolio & Media
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                Visual showcase with media cards and bold headers
              </span>
            </div>
          </div>
        </section>

        {/* SECTION 2: DRAFTS & RECENT PRESENTATIONS */}
        <section>
          {/* Header & Filter Controls */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  Drafts & Recent Presentations
                </h2>
                <span style={{
                  backgroundColor: 'rgba(196, 62, 28, 0.1)',
                  color: brandColor,
                  padding: '1px 8px',
                  borderRadius: 12,
                  fontSize: 11,
                  fontWeight: 700
                }}>
                  {draftsList.length}
                </span>
              </div>

              {/* Filter Tabs */}
              <div style={{ display: 'flex', gap: 4, backgroundColor: 'var(--bg-surface-alt)', padding: 3, borderRadius: 6, border: '1px solid var(--border-subtle)' }}>
                <button
                  onClick={() => setFilterMode('all')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: filterMode === 'all' ? 600 : 400,
                    backgroundColor: filterMode === 'all' ? 'var(--bg-surface)' : 'transparent',
                    color: filterMode === 'all' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    boxShadow: filterMode === 'all' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  All ({draftsList.length})
                </button>
                <button
                  onClick={() => setFilterMode('drafts')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: filterMode === 'drafts' ? 600 : 400,
                    backgroundColor: filterMode === 'drafts' ? 'var(--bg-surface)' : 'transparent',
                    color: filterMode === 'drafts' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    boxShadow: filterMode === 'drafts' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#d97706' }} />
                  Drafts Only
                </button>
                <button
                  onClick={() => setFilterMode('exported')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: filterMode === 'exported' ? 600 : 400,
                    backgroundColor: filterMode === 'exported' ? 'var(--bg-surface)' : 'transparent',
                    color: filterMode === 'exported' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    boxShadow: filterMode === 'exported' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#107c41' }} />
                  Exported
                </button>
              </div>
            </div>

            {/* Selection & Refresh Tools */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {selectedDocIds.size > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 12px',
                    backgroundColor: '#fee2e2',
                    color: '#b91c1c',
                    border: '1px solid #fca5a5',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={13} />
                  <span>Delete Selected ({selectedDocIds.size})</span>
                </button>
              )}

              <button
                onClick={refreshDrafts}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 10px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 4,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer'
                }}
                title="Refresh drafts from local storage"
              >
                <RefreshCw size={13} className={isLoadingDrafts ? 'spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Table Header */}
          {filteredDocs.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: '40px 1fr 140px 140px 140px 160px',
              padding: '8px 16px',
              fontSize: 11.5,
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              borderBottom: '1px solid var(--border-subtle)'
            }}>
              <div>
                <input
                  type="checkbox"
                  checked={selectedDocIds.size > 0 && selectedDocIds.size === filteredDocs.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  style={{ cursor: 'pointer' }}
                />
              </div>
              <div>Presentation Name</div>
              <div>Status</div>
              <div>Slide Count</div>
              <div>Last Modified</div>
              <div style={{ textAlign: 'right' }}>Actions</div>
            </div>
          )}

          {/* Rows */}
          {filteredDocs.length === 0 ? (
            <div style={{
              padding: '48px 24px',
              textAlign: 'center',
              backgroundColor: 'var(--bg-surface)',
              borderRadius: 8,
              border: '1px dashed var(--border-subtle)'
            }}>
              <Tv size={36} color="var(--text-secondary)" style={{ marginBottom: 12, opacity: 0.6 }} />
              <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 6px', color: 'var(--text-primary)' }}>
                {searchQuery ? 'No presentations match your search' : 'No drafts found in this category'}
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                {searchQuery ? 'Try adjusting your search terms or clearing the filter.' : 'Create a new blank presentation or choose an executive deck above.'}
              </p>
              <button
                onClick={() => onNewPresentation('blank')}
                style={{
                  padding: '8px 18px',
                  backgroundColor: brandColor,
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Create Blank Presentation
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
              {filteredDocs.map((doc) => {
                const isSelected = selectedDocIds.has(doc.meta.id);
                const isCurrentActive = currentDoc?.meta.id === doc.meta.id;
                const isDraft = !doc.meta.exportedAt || (doc.meta.updatedAt > (doc.meta.exportedAt || 0));
                const slideCount = doc.content?.slides?.length || doc.meta.slideCount || 0;

                return (
                  <div
                    key={doc.meta.id}
                    onClick={() => onSelectDraft(doc)}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '40px 1fr 140px 140px 140px 160px',
                      alignItems: 'center',
                      padding: '12px 16px',
                      backgroundColor: isSelected ? 'rgba(196, 62, 28, 0.06)' : isCurrentActive ? 'var(--bg-surface)' : 'var(--bg-surface)',
                      borderRadius: 6,
                      border: isCurrentActive ? `1px solid ${brandColor}` : '1px solid var(--border-subtle)',
                      boxShadow: 'var(--shadow-sm)',
                      cursor: 'pointer',
                      transition: 'all 0.12s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected && !isCurrentActive) e.currentTarget.style.backgroundColor = 'var(--bg-surface-alt)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected && !isCurrentActive) e.currentTarget.style.backgroundColor = 'var(--bg-surface)';
                    }}
                  >
                    {/* Checkbox */}
                    <div onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleToggleSelectDoc(doc.meta.id, e as any)}
                        style={{ cursor: 'pointer' }}
                      />
                    </div>

                    {/* Title */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, paddingRight: 16 }}>
                      <div style={{
                        width: 32,
                        height: 32,
                        borderRadius: 4,
                        backgroundColor: 'rgba(196, 62, 28, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <Tv size={18} color={brandColor} />
                      </div>

                      {renamingDocId === doc.meta.id ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }} onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveRename(doc.meta.id, e);
                              if (e.key === 'Escape') setRenamingDocId(null);
                            }}
                            autoFocus
                            style={{
                              padding: '3px 8px',
                              borderRadius: 4,
                              border: `1px solid ${brandColor}`,
                              fontSize: 13,
                              color: 'var(--text-primary)',
                              backgroundColor: 'var(--bg-surface)',
                              width: '100%',
                              outline: 'none'
                            }}
                          />
                          <button
                            onClick={(e) => handleSaveRename(doc.meta.id, e)}
                            style={{ padding: 4, background: brandColor, color: '#ffffff', borderRadius: 4, border: 'none', cursor: 'pointer' }}
                          >
                            <Check size={13} />
                          </button>
                        </div>
                      ) : (
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {doc.meta.title}
                            </span>
                            {isCurrentActive && (
                              <span style={{
                                backgroundColor: 'rgba(196, 62, 28, 0.12)',
                                color: brandColor,
                                padding: '1px 6px',
                                borderRadius: 4,
                                fontSize: 10,
                                fontWeight: 700
                              }}>
                                Active
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {doc.content?.slides?.[0]?.objects?.[0]?.text || 'Presentation slide deck'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Status Pill */}
                    <div>
                      {isDraft ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          backgroundColor: '#fef3c7',
                          color: '#92400e',
                          padding: '3px 8px',
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 600
                        }}>
                          <Clock size={11} /> Draft
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          backgroundColor: '#dcfce7',
                          color: '#166534',
                          padding: '3px 8px',
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 600
                        }}>
                          <CheckCircle2 size={11} /> Exported
                        </span>
                      )}
                    </div>

                    {/* Slide Count */}
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {slideCount} {slideCount === 1 ? 'slide' : 'slides'}
                    </div>

                    {/* Last Modified */}
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatRelativeTime(doc.meta.updatedAt)}
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleOpenRevisionsModal(doc, e)}
                        style={{
                          padding: '4px 8px',
                          backgroundColor: 'var(--bg-surface-alt)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 4,
                          fontSize: 11.5,
                          fontWeight: 500,
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                        title="View and restore autosaved revisions"
                      >
                        <RotateCcw size={12} />
                        <span>Revisions</span>
                      </button>

                      <button
                        onClick={(e) => handleStartRename(doc, e)}
                        style={{
                          padding: '4px 6px',
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: 'var(--text-secondary)',
                          borderRadius: 4,
                          cursor: 'pointer'
                        }}
                        title="Rename presentation"
                      >
                        <Edit2 size={13} />
                      </button>

                      <button
                        onClick={(e) => handleDuplicate(doc, e)}
                        style={{
                          padding: '4px 6px',
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: 'var(--text-secondary)',
                          borderRadius: 4,
                          cursor: 'pointer'
                        }}
                        title="Duplicate presentation"
                      >
                        <Copy size={13} />
                      </button>

                      <button
                        onClick={(e) => handleDeleteSingle(doc, e)}
                        style={{
                          padding: '4px 6px',
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: '#ef4444',
                          borderRadius: 4,
                          cursor: 'pointer'
                        }}
                        title="Delete presentation"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* REVISIONS HISTORY MODAL */}
      {revisionsModalDoc && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.45)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20
        }}>
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 10,
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 20px 48px rgba(0, 0, 0, 0.25)',
            width: '100%',
            maxWidth: 680,
            maxHeight: '82vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--bg-surface-alt)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  backgroundColor: 'rgba(196, 62, 28, 0.1)',
                  color: brandColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <RotateCcw size={16} />
                </div>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                    Revision History
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                    {revisionsModalDoc.meta.title} • {revisions.length} recorded versions
                  </p>
                </div>
              </div>

              <button
                onClick={() => setRevisionsModalDoc(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Revisions List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
              {isLoadingRevisions ? (
                <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
                  Loading saved draft revisions...
                </div>
              ) : revisions.length === 0 ? (
                <div style={{ padding: '32px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <Clock size={32} style={{ opacity: 0.5, marginBottom: 8 }} />
                  <p style={{ fontSize: 13, margin: 0 }}>No past revisions recorded yet for this presentation.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {revisions.map((rev, index) => (
                    <div
                      key={rev.id}
                      style={{
                        padding: '12px 14px',
                        backgroundColor: index === 0 ? 'rgba(196, 62, 28, 0.04)' : 'var(--bg-surface-alt)',
                        borderRadius: 6,
                        border: index === 0 ? `1px solid rgba(196, 62, 28, 0.25)` : '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                            {rev.summary}
                          </span>
                          {index === 0 && (
                            <span style={{
                              backgroundColor: brandColor,
                              color: '#ffffff',
                              padding: '1px 6px',
                              borderRadius: 4,
                              fontSize: 10,
                              fontWeight: 700
                            }}>
                              Latest
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {new Date(rev.timestamp).toLocaleString()} ({formatRelativeTime(rev.timestamp)})
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          onClick={() => handleRestoreFromModal(rev)}
                          style={{
                            padding: '5px 12px',
                            backgroundColor: brandColor,
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          <RotateCcw size={12} />
                          <span>Restore</span>
                        </button>

                        <button
                          onClick={() => handleDeleteRevision(rev.id)}
                          style={{
                            padding: 6,
                            backgroundColor: 'transparent',
                            color: '#ef4444',
                            border: 'none',
                            borderRadius: 4,
                            cursor: 'pointer'
                          }}
                          title="Delete this revision"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--bg-surface-alt)'
            }}>
              {revisions.length > 0 && (
                <button
                  onClick={handleClearAllRevisions}
                  style={{
                    padding: '5px 10px',
                    backgroundColor: 'transparent',
                    color: '#ef4444',
                    border: '1px solid #fca5a5',
                    borderRadius: 4,
                    fontSize: 11.5,
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  Clear All Revision History
                </button>
              )}

              <button
                onClick={() => setRevisionsModalDoc(null)}
                style={{
                  marginLeft: 'auto',
                  padding: '6px 14px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 4,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
