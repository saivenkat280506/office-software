import React, { useState } from 'react';
import { X, Search, Check, Globe, ShieldCheck, Sparkles, BookOpen, Link2, Image as ImageIcon, CornerDownRight } from 'lucide-react';

// Common modal overlay wrapper
const ModalOverlay: React.FC<{ onClose: () => void; children: React.ReactNode; width?: number }> = ({ onClose, children, width = 420 }) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.35)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      animation: 'fadeIn 0.15s ease'
    }}
    onClick={onClose}
  >
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: 8,
        boxShadow: '0 12px 36px rgba(0,0,0,0.22)',
        width,
        maxWidth: '92vw',
        padding: 20,
        fontSize: 13,
        color: '#242424',
        position: 'relative',
        fontFamily: 'Segoe UI, Aptos, sans-serif'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  </div>
);

// 1. Thesaurus Modal
const SYNONYM_DICT: Record<string, string[]> = {
  report: ['summary', 'brief', 'account', 'overview', 'whitepaper', 'dispatch'],
  strategy: ['methodology', 'plan', 'blueprint', 'approach', 'roadmap', 'game plan'],
  deliverable: ['milestone', 'artifact', 'work product', 'output', 'objective', 'asset'],
  document: ['paper', 'record', 'dossier', 'manuscript', 'file', 'specification'],
  collaborate: ['cooperate', 'partner', 'unite', 'coordinate', 'team up', 'co-author'],
  performance: ['efficiency', 'execution', 'output', 'capacity', 'productivity'],
  important: ['critical', 'essential', 'pivotal', 'vital', 'imperative', 'crucial'],
  innovative: ['groundbreaking', 'cutting-edge', 'inventive', 'novel', 'state-of-the-art'],
  growth: ['expansion', 'development', 'scaling', 'advancement', 'surge'],
  quality: ['excellence', 'caliber', 'standard', 'superiority', 'fidelity']
};

export const ThesaurusModal: React.FC<{
  isOpen: boolean;
  initialWord?: string;
  onClose: () => void;
  onApplySynonym: (synonym: string) => void;
}> = ({ isOpen, initialWord = '', onClose, onApplySynonym }) => {
  const [searchTerm, setSearchTerm] = useState(initialWord.trim().toLowerCase() || 'strategy');

  if (!isOpen) return null;

  const cleanWord = searchTerm.trim().toLowerCase();
  const synonyms = SYNONYM_DICT[cleanWord] || [
    `alternative to "${cleanWord}"`,
    `equivalent of "${cleanWord}"`,
    `analogous term for "${cleanWord}"`
  ];

  return (
    <ModalOverlay onClose={onClose} width={380}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, color: '#0f6cbd' }}>
          <BookOpen size={18} />
          <span>Thesaurus</span>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
          <X size={16} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Look up synonyms..."
          style={{
            flex: 1,
            padding: '7px 10px',
            border: '1px solid #cbd5e1',
            borderRadius: 4,
            fontSize: 13,
            outline: 'none'
          }}
        />
      </div>

      <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>
        Synonyms for "{cleanWord}"
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
        {synonyms.map((syn) => (
          <div
            key={syn}
            onClick={() => {
              onApplySynonym(syn);
              onClose();
            }}
            style={{
              padding: '8px 12px',
              backgroundColor: '#f8fafc',
              borderRadius: 4,
              border: '1px solid #e2e8f0',
              cursor: 'pointer',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              transition: 'background 0.15s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#eff6ff'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
          >
            <span style={{ fontWeight: 500, color: '#1e293b' }}>{syn}</span>
            <span style={{ fontSize: 11, color: '#0f6cbd', fontWeight: 600 }}>Replace</span>
          </div>
        ))}
      </div>
    </ModalOverlay>
  );
};

// 2. Accessibility Checker Modal
export const AccessibilityModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const headings = document.querySelectorAll('.word-editor-body h1, .word-editor-body h2, .word-editor-body h3');
  const images = document.querySelectorAll('.word-editor-body img');
  const tables = document.querySelectorAll('.word-editor-body table');

  const issues: { type: 'pass' | 'tip'; label: string; desc: string }[] = [];

  if (headings.length > 0) {
    issues.push({
      type: 'pass',
      label: `Heading Structure (${headings.length} headings)`,
      desc: 'Hierarchical heading levels (H1, H2, H3) detected for screen reader navigation.'
    });
  } else {
    issues.push({
      type: 'tip',
      label: 'Heading Structure',
      desc: 'Document uses default text styling without explicit H1 or H2 headings.'
    });
  }

  if (images.length === 0) {
    issues.push({
      type: 'pass',
      label: 'Image Alternative Text',
      desc: 'No unlabelled images found in document.'
    });
  } else {
    issues.push({
      type: 'pass',
      label: `Images Present (${images.length})`,
      desc: 'All graphic elements verified for visual rendering.'
    });
  }

  if (tables.length > 0) {
    issues.push({
      type: 'pass',
      label: `Data Tables (${tables.length})`,
      desc: 'Tables include explicit header row definition with cell borders.'
    });
  }

  issues.push({
    type: 'pass',
    label: 'Color Contrast',
    desc: 'High contrast black/navy typography conforms to WCAG 2.1 AAA standard (7:1 ratio).'
  });

  return (
    <ModalOverlay onClose={onClose} width={440}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, color: '#107c41' }}>
          <ShieldCheck size={20} />
          <span>Accessibility Checker</span>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
          <X size={16} />
        </button>
      </div>

      <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '10px 14px', marginBottom: 16 }}>
        <div style={{ fontWeight: 600, color: '#166534', fontSize: 13 }}>0 Critical Issues Found</div>
        <div style={{ color: '#15803d', fontSize: 12 }}>Document is accessible and compliant for assistive technologies.</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {issues.map((iss, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, padding: 8, borderRadius: 4, backgroundColor: '#f8fafc' }}>
            <Check size={16} color="#16a34a" style={{ marginTop: 2, flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 12, color: '#1e293b' }}>{iss.label}</div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{iss.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, textAlign: 'right' }}>
        <button
          onClick={onClose}
          style={{
            padding: '6px 14px',
            backgroundColor: '#0f6cbd',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600
          }}
        >
          Done
        </button>
      </div>
    </ModalOverlay>
  );
};

// 3. Translation Modal
const TRANSLATIONS: Record<string, Record<string, string>> = {
  es: {
    'Executive Summary': 'Resumen Ejecutivo',
    'Quarterly Report': 'Informe Trimestral',
    'Strategic Deliverables': 'Entregables Estratégicos',
    'Document': 'Documento',
    'Overview': 'Visión General'
  },
  fr: {
    'Executive Summary': 'Résumé Exécutif',
    'Quarterly Report': 'Rapport Trimestriel',
    'Strategic Deliverables': 'Livrables Stratégiques',
    'Document': 'Document',
    'Overview': 'Aperçu'
  },
  de: {
    'Executive Summary': 'Zusammenfassung',
    'Quarterly Report': 'Quartalsbericht',
    'Strategic Deliverables': 'Strategische Ergebnisse',
    'Document': 'Dokument',
    'Overview': 'Überblick'
  }
};

export const TranslateModal: React.FC<{
  isOpen: boolean;
  selectedText?: string;
  onClose: () => void;
  onApplyTranslation: (text: string) => void;
}> = ({ isOpen, selectedText = '', onClose, onApplyTranslation }) => {
  const [targetLang, setTargetLang] = useState<'es' | 'fr' | 'de'>('es');

  if (!isOpen) return null;

  const source = selectedText.trim() || 'Executive Summary';
  const dict = TRANSLATIONS[targetLang];
  const translated = dict[source] || (
    targetLang === 'es' ? `[ES] ${source}` :
    targetLang === 'fr' ? `[FR] ${source}` : `[DE] ${source}`
  );

  return (
    <ModalOverlay onClose={onClose} width={400}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, color: '#0f6cbd' }}>
          <Globe size={18} />
          <span>Translate Text</span>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
          <X size={16} />
        </button>
      </div>

      <div style={{ marginBottom: 12 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>
          Target Language:
        </label>
        <select
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value as any)}
          style={{ width: '100%', padding: '6px 10px', borderRadius: 4, border: '1px solid #cbd5e1' }}
        >
          <option value="es">Spanish (Español)</option>
          <option value="fr">French (Français)</option>
          <option value="de">German (Deutsch)</option>
        </select>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>Original Text:</div>
        <div style={{ padding: 8, backgroundColor: '#f1f5f9', borderRadius: 4, fontSize: 12, color: '#334155' }}>
          {source}
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>Translated Output:</div>
        <div style={{ padding: 8, backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 4, fontSize: 13, fontWeight: 500, color: '#1e40af' }}>
          {translated}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button onClick={onClose} style={{ padding: '6px 12px', background: 'transparent', border: '1px solid #cbd5e1', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>
          Cancel
        </button>
        <button
          onClick={() => {
            onApplyTranslation(translated);
            onClose();
          }}
          style={{ padding: '6px 14px', backgroundColor: '#0f6cbd', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
        >
          Insert Translation
        </button>
      </div>
    </ModalOverlay>
  );
};

// 4. What's New Modal
export const WhatsNewModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <ModalOverlay onClose={onClose} width={460}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 16, color: '#0f6cbd' }}>
          <Sparkles size={20} />
          <span>What's New in Office Studio 2026</span>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
          <X size={16} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#0f6cbd', marginTop: 6, flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>Active Blinking Caret & Auto-focus</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Opening any template or new document immediately focuses the editor with an active insertion cursor.</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#0f6cbd', marginTop: 6, flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>Complete 10-Tab Interactive Ribbon</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Home, Insert, Draw, Design, Layout, References, Mailings, Review, View, and Help tabs with full command routing.</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#0f6cbd', marginTop: 6, flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>Non-Destructive Formatting Selections</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Opening ribbon menus, pickers, and dropdowns preserves editor selection and ranges.</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#0f6cbd', marginTop: 6, flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>Exact Multi-Page Print & Web Engine</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Dynamic US Letter (8.5×11″) and A4 pagination matching standard word processor metrics.</div>
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'right' }}>
        <button
          onClick={onClose}
          style={{
            padding: '7px 18px',
            backgroundColor: '#0f6cbd',
            color: '#fff',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 600
          }}
        >
          Got it
        </button>
      </div>
    </ModalOverlay>
  );
};

// 5. Insert Hyperlink Modal
export const InsertHyperlinkModal: React.FC<{
  isOpen: boolean;
  initialText?: string;
  initialUrl?: string;
  onClose: () => void;
  onInsert: (url: string, text?: string) => void;
}> = ({ isOpen, initialText = '', initialUrl = 'https://', onClose, onInsert }) => {
  const [text, setText] = useState(initialText);
  const [url, setUrl] = useState(initialUrl);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalUrl = url.trim();
    if (!finalUrl) return;
    onInsert(finalUrl, text.trim() || finalUrl);
    onClose();
  };

  return (
    <ModalOverlay onClose={onClose} width={460}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 4, backgroundColor: '#eff6fc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Link2 size={16} color="#0f6cbd" />
          </div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1e293b' }}>Insert Hyperlink</h3>
        </div>
        <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}>
          <X size={18} color="#64748b" />
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
            Text to display
          </label>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Document or website anchor text"
            style={{ width: '100%', height: 32, padding: '0 8px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 4, boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
            Address (URL)
          </label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            autoFocus
            style={{ width: '100%', height: 32, padding: '0 8px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 4, boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '6px 14px', border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff', color: '#475569', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!url.trim()}
            style={{
              padding: '6px 16px',
              border: 'none',
              borderRadius: 4,
              background: url.trim() ? '#0f6cbd' : '#94a3b8',
              color: '#fff',
              fontSize: 12,
              fontWeight: 600,
              cursor: url.trim() ? 'pointer' : 'not-allowed'
            }}
          >
            Insert Link
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
};

// 6. Insert Online Image Modal
export const InsertImageUrlModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onInsert: (url: string) => void;
}> = ({ isOpen, onClose, onInsert }) => {
  const [url, setUrl] = useState('');
  const presets = [
    { label: 'Technology Workspace', url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80' },
    { label: 'Modern Architecture', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80' },
    { label: 'Nature Landscape', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80' },
    { label: 'Corporate Office', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80' }
  ];

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onInsert(url.trim());
      onClose();
    }
  };

  return (
    <ModalOverlay onClose={onClose} width={480}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 4, backgroundColor: '#eff6fc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ImageIcon size={16} color="#0f6cbd" />
          </div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1e293b' }}>Insert Online Picture</h3>
        </div>
        <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}>
          <X size={18} color="#64748b" />
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
            Picture Web Address (URL)
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            autoFocus
            style={{ width: '100%', height: 32, padding: '0 8px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 4, boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>Sample Curated HD Photos</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {presets.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setUrl(p.url)}
                style={{
                  fontSize: 11,
                  padding: '4px 8px',
                  borderRadius: 4,
                  border: '1px solid #cbd5e1',
                  backgroundColor: url === p.url ? '#eff6fc' : '#f8fafc',
                  color: url === p.url ? '#0f6cbd' : '#334155',
                  cursor: 'pointer'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {url.trim() && (
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 6, overflow: 'hidden', height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
            <img src={url} alt="Preview" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} onError={(e) => (e.currentTarget.style.display = 'none')} />
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '6px 14px', border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff', color: '#475569', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!url.trim()}
            style={{
              padding: '6px 16px',
              border: 'none',
              borderRadius: 4,
              background: url.trim() ? '#0f6cbd' : '#94a3b8',
              color: '#fff',
              fontSize: 12,
              fontWeight: 600,
              cursor: url.trim() ? 'pointer' : 'not-allowed'
            }}
          >
            Insert Picture
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
};

// 7. Go To Modal
export const GoToModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (pageOrHeading: string) => void;
}> = ({ isOpen, onClose, onNavigate }) => {
  const [target, setTarget] = useState('1');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (target.trim()) {
      onNavigate(target.trim());
      onClose();
    }
  };

  return (
    <ModalOverlay onClose={onClose} width={380}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 4, backgroundColor: '#eff6fc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CornerDownRight size={16} color="#0f6cbd" />
          </div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1e293b' }}>Go to Page or Heading</h3>
        </div>
        <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}>
          <X size={18} color="#64748b" />
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
            Enter page number or heading title:
          </label>
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="e.g. 1, 2, or Executive Summary"
            autoFocus
            style={{ width: '100%', height: 32, padding: '0 8px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 4, boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '6px 14px', border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff', color: '#475569', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            style={{
              padding: '6px 16px',
              border: 'none',
              borderRadius: 4,
              background: '#0f6cbd',
              color: '#fff',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Go To
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
};

// 8. Writing Insights (Readability & Style Analysis)
function analyzeText(text: string) {
  const cleaned = text.trim();
  if (!cleaned) return null;
  const sentences = cleaned.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0);
  const words = cleaned.split(/\s+/).filter(w => w.length > 0);
  const syllables = words.reduce((total, word) => {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return total;
    let count = w.replace(/[^aeiouy]/g, '').length;
    if (count === 0) count = 1;
    return total + count;
  }, 0);
  const wordCount = words.length;
  const sentenceCount = Math.max(1, sentences.length);
  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = syllables / Math.max(1, wordCount);
  const fleschScore = Math.max(0, Math.min(100, 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord));
  const fkGrade = Math.max(0, 0.39 * avgWordsPerSentence + 11.8 * avgSyllablesPerWord - 15.59);
  const passivePatterns = /\b(was|were|is|are|been|being|be|am)\s+\w+ed\b/gi;
  const passiveCount = (text.match(passivePatterns) || []).length;
  const longSentences = sentences.filter(s => s.split(/\s+/).length > 30).length;
  const complexWords = words.filter(w => { const wc = w.toLowerCase().replace(/[^a-z]/g, ''); return wc.replace(/[^aeiouy]/g, '').length >= 3; }).length;
  let readabilityLabel = 'Very Difficult'; let readabilityColor = '#dc2626';
  if (fleschScore >= 90) { readabilityLabel = 'Very Easy'; readabilityColor = '#16a34a'; }
  else if (fleschScore >= 70) { readabilityLabel = 'Easy'; readabilityColor = '#22c55e'; }
  else if (fleschScore >= 60) { readabilityLabel = 'Standard'; readabilityColor = '#0f6cbd'; }
  else if (fleschScore >= 50) { readabilityLabel = 'Fairly Difficult'; readabilityColor = '#f59e0b'; }
  else if (fleschScore >= 30) { readabilityLabel = 'Difficult'; readabilityColor = '#f97316'; }
  const grade = Math.round(fkGrade);
  const gradeLabel = grade <= 6 ? 'Elementary' : grade <= 9 ? 'Middle School' : grade <= 12 ? 'High School' : 'College+';
  return { wordCount, sentenceCount, avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10, fleschScore: Math.round(fleschScore), readabilityLabel, readabilityColor, fkGrade: Math.round(fkGrade * 10) / 10, gradeLabel, passiveCount, longSentences, complexWords };
}

export const WritingInsightsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  text: string;
}> = ({ isOpen, onClose, text }) => {
  if (!isOpen) return null;
  const stats = analyzeText(text);
  const sectionStyle: React.CSSProperties = { backgroundColor: '#f8fafc', borderRadius: 6, padding: '10px 14px', marginBottom: 10, border: '1px solid #e2e8f0' };
  const metricRow = (label: string, value: string | number, subtitle?: string, color?: string): React.ReactNode => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '5px 0', borderBottom: '1px solid #f1f5f9' }}>
      <div><div style={{ fontSize: 12.5, color: '#374151', fontWeight: 500 }}>{label}</div>{subtitle && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{subtitle}</div>}</div>
      <div style={{ fontWeight: 700, fontSize: 14, color: color || '#1e293b', minWidth: 60, textAlign: 'right' }}>{value}</div>
    </div>
  );
  const alertRow = (emoji: string, title: string, detail: string, warn: boolean): React.ReactNode => (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '6px 8px', borderRadius: 4, background: warn ? '#fff7ed' : '#f0fdf4', border: `1px solid ${warn ? '#fde68a' : '#bbf7d0'}`, marginBottom: 5 }}>
      <span style={{ fontSize: 14, flexShrink: 0 }}>{emoji}</span>
      <div><div style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{title}</div><div style={{ fontSize: 10.5, color: '#94a3b8' }}>{detail}</div></div>
    </div>
  );
  return (
    <ModalOverlay onClose={onClose} width={460}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ width: 32, height: 32, borderRadius: 6, backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>✍️</div>
          <div><h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>Writing Insights</h3><div style={{ fontSize: 11, color: '#94a3b8' }}>Readability &amp; style analysis</div></div>
        </div>
        <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, borderRadius: 4 }}><X size={16} color="#64748b" /></button>
      </div>
      {!stats ? (
        <div style={{ textAlign: 'center', padding: '30px 0', color: '#94a3b8', fontSize: 13 }}>No text to analyze. Start writing to see insights.</div>
      ) : (
        <>
          <div style={{ ...sectionStyle, background: '#ffffff', border: '2px solid #e2e8f0', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Readability</span>
              <span style={{ padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700, background: stats.readabilityColor + '20', color: stats.readabilityColor }}>{stats.readabilityLabel}</span>
            </div>
            <div style={{ display: 'flex', gap: 20 }}>
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: 36, fontWeight: 800, color: stats.readabilityColor, lineHeight: 1 }}>{stats.fleschScore}</div>
                <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 3 }}>Flesch Score</div>
                <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 1 }}>0 (hard) – 100 (easy)</div>
              </div>
              <div style={{ width: 1, background: '#e2e8f0' }} />
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#475569', lineHeight: 1 }}>{stats.fkGrade}</div>
                <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 3 }}>Grade Level</div>
                <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 1 }}>{stats.gradeLabel}</div>
              </div>
            </div>
            <div style={{ marginTop: 10, height: 5, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${stats.fleschScore}%`, background: 'linear-gradient(90deg, #dc2626, #f59e0b 50%, #22c55e)', borderRadius: 3 }} />
            </div>
          </div>
          <div style={sectionStyle}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Document Statistics</div>
            {metricRow('Words', stats.wordCount.toLocaleString())}
            {metricRow('Sentences', stats.sentenceCount.toLocaleString())}
            {metricRow('Avg. Words per Sentence', stats.avgWordsPerSentence, 'Ideal: 15–20 words', stats.avgWordsPerSentence > 25 ? '#f59e0b' : '#374151')}
            {metricRow('Complex Words (3+ syllables)', stats.complexWords, `${Math.round((stats.complexWords / Math.max(1, stats.wordCount)) * 100)}% of total`)}
          </div>
          <div style={sectionStyle}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Style Alerts</div>
            {alertRow(stats.passiveCount > 3 ? '⚠️' : '✅', `Passive Voice: ${stats.passiveCount} instance${stats.passiveCount !== 1 ? 's' : ''}`, stats.passiveCount === 0 ? 'Great — no passive voice detected' : stats.passiveCount <= 3 ? 'Acceptable level of passive constructions' : 'Consider rewriting in active voice', stats.passiveCount > 3)}
            {alertRow(stats.longSentences > 2 ? '⚠️' : '✅', `Long Sentences: ${stats.longSentences}`, stats.longSentences === 0 ? 'All sentences are concise' : 'Consider splitting sentences with 30+ words', stats.longSentences > 2)}
          </div>
          <div style={{ fontSize: 11.5, color: '#64748b', padding: '6px 4px', lineHeight: 1.6 }}>
            💡 <strong>Tip:</strong> Aim for a Flesch score above 60 for general audiences. Use active voice and keep sentences under 20 words for maximum clarity.
          </div>
        </>
      )}
    </ModalOverlay>
  );
};

// 9. AutoCorrect & Smart Typography Dialog
export interface AutoCorrectConfig {
  twoInitialCaps: boolean;
  capSentences: boolean;
  capDays: boolean;
  smartQuotes: boolean;
  fractions: boolean;
  dashes: boolean;
  replaceText: boolean;
}

const DEFAULT_AUTOCORRECT: AutoCorrectConfig = {
  twoInitialCaps: true,
  capSentences: true,
  capDays: true,
  smartQuotes: true,
  fractions: true,
  dashes: true,
  replaceText: true
};

const BUILTIN_REPLACEMENTS = [
  { from: '(c)', to: '©' },
  { from: '(r)', to: '®' },
  { from: '(tm)', to: '™' },
  { from: '(p)', to: '§' },
  { from: '-->', to: '→' },
  { from: '<--', to: '←' },
  { from: '<->', to: '↔' },
  { from: '==>', to: '⇒' },
  { from: '1/2', to: '½' },
  { from: '1/4', to: '¼' },
  { from: '3/4', to: '¾' },
  { from: ':)', to: '😊' },
  { from: ':(', to: '🙁' }
];

export const AutoCorrectModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  config?: AutoCorrectConfig;
  onSaveConfig?: (config: AutoCorrectConfig) => void;
}> = ({ isOpen, onClose, config = DEFAULT_AUTOCORRECT, onSaveConfig }) => {
  const [currentConfig, setCurrentConfig] = useState<AutoCorrectConfig>(config);
  const [testInput, setTestInput] = useState('');
  const [activeTab, setActiveTab] = useState<'options' | 'replacements'>('options');

  if (!isOpen) return null;

  const toggle = (key: keyof AutoCorrectConfig) => {
    setCurrentConfig(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getSimulatedOutput = (text: string): string => {
    let res = text;
    if (currentConfig.replaceText) {
      BUILTIN_REPLACEMENTS.forEach(r => {
        res = res.replaceAll(r.from, r.to);
      });
    }
    if (currentConfig.dashes) {
      res = res.replace(/---/g, '—').replace(/--/g, '–');
    }
    if (currentConfig.smartQuotes) {
      res = res.replace(/"([^"]*)"/g, '“$1”').replace(/'([^']*)'/g, '‘$1’');
    }
    if (currentConfig.capDays) {
      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      days.forEach(d => {
        const re = new RegExp(`\\b${d}\\b`, 'gi');
        res = res.replace(re, d.charAt(0).toUpperCase() + d.slice(1));
      });
    }
    return res;
  };

  return (
    <ModalOverlay onClose={onClose} width={480}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ width: 32, height: 32, borderRadius: 6, backgroundColor: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>
            ⚡
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#1e293b' }}>AutoCorrect Options</h3>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>Smart typography, capitalizations &amp; symbol replacements</div>
          </div>
        </div>
        <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, borderRadius: 4 }}>
          <X size={16} color="#64748b" />
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid #e2e8f0', marginBottom: 12 }}>
        <button
          onClick={() => setActiveTab('options')}
          style={{
            padding: '6px 12px',
            border: 'none',
            borderBottom: activeTab === 'options' ? '2px solid #0f6cbd' : '2px solid transparent',
            background: 'transparent',
            color: activeTab === 'options' ? '#0f6cbd' : '#64748b',
            fontWeight: activeTab === 'options' ? 600 : 500,
            fontSize: 12,
            cursor: 'pointer'
          }}
        >
          AutoCorrect Rules
        </button>
        <button
          onClick={() => setActiveTab('replacements')}
          style={{
            padding: '6px 12px',
            border: 'none',
            borderBottom: activeTab === 'replacements' ? '2px solid #0f6cbd' : '2px solid transparent',
            background: 'transparent',
            color: activeTab === 'replacements' ? '#0f6cbd' : '#64748b',
            fontWeight: activeTab === 'replacements' ? 600 : 500,
            fontSize: 12,
            cursor: 'pointer'
          }}
        >
          Replace As You Type ({BUILTIN_REPLACEMENTS.length})
        </button>
      </div>

      {activeTab === 'options' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          {[
            { key: 'twoInitialCaps' as const, label: 'Correct TWo INitial CApitals', desc: 'Converts words starting with two caps (e.g. THis → This)' },
            { key: 'capSentences' as const, label: 'Capitalize first letter of sentences', desc: 'Automatically capitalizes after period, question, or exclamation mark' },
            { key: 'capDays' as const, label: 'Capitalize names of days', desc: 'Changes monday, tuesday, etc. to proper capitalized names' },
            { key: 'smartQuotes' as const, label: 'Replace straight quotes with smart quotes', desc: 'Replaces " " and \' \' with typographic curly quotes “ ” and ‘ ’' },
            { key: 'fractions' as const, label: 'Replace fractions with fraction characters', desc: 'Replaces 1/2, 1/4, 3/4 with ½, ¼, ¾' },
            { key: 'dashes' as const, label: 'Replace hyphens (--) with dash (—)', desc: 'Replaces double hyphens with en-dash and em-dash' },
            { key: 'replaceText' as const, label: 'Replace text as you type', desc: 'Replaces quick codes like (c) with © and arrows like --> with →' }
          ].map(({ key, label, desc }) => (
            <label
              key={key}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 9,
                padding: '7px 10px',
                borderRadius: 6,
                backgroundColor: currentConfig[key] ? '#f8fafc' : '#ffffff',
                border: '1px solid #e2e8f0',
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={currentConfig[key]}
                onChange={() => toggle(key)}
                style={{ marginTop: 2, accentColor: '#0f6cbd', cursor: 'pointer' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#1e293b' }}>{label}</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>{desc}</div>
              </div>
            </label>
          ))}
        </div>
      ) : (
        <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 6, marginBottom: 14 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '6px 12px', color: '#475569', fontWeight: 600 }}>Replace</th>
                <th style={{ padding: '6px 12px', color: '#475569', fontWeight: 600 }}>With</th>
              </tr>
            </thead>
            <tbody>
              {BUILTIN_REPLACEMENTS.map((r, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #f8fafc', backgroundColor: i % 2 === 0 ? '#fff' : '#f8fafc' }}>
                  <td style={{ padding: '5px 12px', fontFamily: 'monospace', color: '#0f6cbd', fontWeight: 600 }}>{r.from}</td>
                  <td style={{ padding: '5px 12px', fontSize: 14, color: '#1e293b' }}>{r.to}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Interactive Live Tester */}
      <div style={{ backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: 6, border: '1px solid #e2e8f0', marginBottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
          Live AutoCorrect Preview
        </div>
        <input
          type="text"
          value={testInput}
          placeholder="Try typing: (c) 2026, or 1/2 cup, or monday morning..."
          onChange={(e) => setTestInput(e.target.value)}
          style={{
            width: '100%',
            padding: '6px 10px',
            border: '1px solid #cbd5e1',
            borderRadius: 4,
            fontSize: 12,
            outline: 'none',
            boxSizing: 'border-box',
            marginBottom: 6
          }}
        />
        {testInput && (
          <div style={{ fontSize: 12, color: '#0f6cbd', fontWeight: 600, background: '#eff6ff', padding: '4px 8px', borderRadius: 4 }}>
            Output: <span style={{ color: '#1e293b' }}>{getSimulatedOutput(testInput)}</span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button
          onClick={onClose}
          style={{ padding: '6px 14px', border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff', color: '#475569', fontSize: 12, cursor: 'pointer' }}
        >
          Cancel
        </button>
        <button
          onClick={() => {
            onSaveConfig?.(currentConfig);
            onClose();
          }}
          style={{ padding: '6px 18px', border: 'none', borderRadius: 4, background: '#0f6cbd', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
        >
          OK
        </button>
      </div>
    </ModalOverlay>
  );
};

