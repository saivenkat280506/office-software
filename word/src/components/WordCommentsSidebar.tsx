import React, { useState, useRef, useEffect } from 'react';
import { X, MessageSquare, Reply, Check, ChevronDown, ChevronUp, Plus, Filter } from 'lucide-react';
import { WordComment, WordCommentReply } from '../types/document';

interface WordCommentsSidebarProps {
  comments: WordComment[];
  onAddComment: (text: string, anchorText?: string, anchorId?: string) => void;
  onAddReply: (commentId: string, text: string) => void;
  onResolveComment: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  onCommentClick: (anchorId?: string) => void;
  isOpen: boolean;
  onClose: () => void;
  theme?: 'light' | 'dark';
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

const AUTHOR_COLORS = ['#0f6cbd', '#107c41', '#d83b01', '#7719aa', '#038387', '#b146c2'];

export const WordCommentsSidebar: React.FC<WordCommentsSidebarProps> = ({
  comments,
  onAddComment,
  onAddReply,
  onResolveComment,
  onDeleteComment,
  onCommentClick,
  isOpen,
  onClose,
  theme = 'light'
}) => {
  const [newCommentText, setNewCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'open' | 'resolved'>('open');
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [isAddingNew, setIsAddingNew] = useState(false);
  const newCommentRef = useRef<HTMLTextAreaElement>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  const isDark = theme === 'dark';
  const bg = isDark ? '#1e1e1e' : '#ffffff';
  const borderColor = isDark ? '#3f3f46' : '#e1dfdd';
  const textColor = isDark ? '#e5e5e5' : '#242424';
  const mutedColor = isDark ? '#a1a1aa' : '#605e5c';
  const hoverBg = isDark ? '#27272a' : '#f5f5f5';
  const inputBg = isDark ? '#27272a' : '#fafafa';
  const brandBlue = '#0f6cbd';

  useEffect(() => {
    if (isAddingNew && newCommentRef.current) {
      newCommentRef.current.focus();
    }
  }, [isAddingNew]);

  useEffect(() => {
    if (replyingTo && replyRef.current) {
      replyRef.current.focus();
    }
  }, [replyingTo]);

  const filtered = comments.filter(c => {
    if (filterMode === 'open') return !c.resolved;
    if (filterMode === 'resolved') return c.resolved;
    return true;
  });

  const openCount = comments.filter(c => !c.resolved).length;
  const resolvedCount = comments.filter(c => c.resolved).length;

  const handleAddComment = () => {
    if (!newCommentText.trim()) return;
    // Check if there's a selection in the document
    const sel = window.getSelection();
    const anchorText = sel?.toString() || undefined;
    const anchorId = anchorText ? `comment-${Date.now()}` : undefined;
    onAddComment(newCommentText.trim(), anchorText, anchorId);
    setNewCommentText('');
    setIsAddingNew(false);
  };

  const handleAddReply = (commentId: string) => {
    if (!replyText.trim()) return;
    onAddReply(commentId, replyText.trim());
    setReplyText('');
    setReplyingTo(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedComments(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        width: 280,
        minWidth: 240,
        maxWidth: 320,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: bg,
        borderLeft: `1px solid ${borderColor}`,
        height: '100%',
        overflow: 'hidden',
        fontFamily: 'Segoe UI, Aptos, -apple-system, sans-serif',
        fontSize: 13,
        color: textColor,
        flexShrink: 0,
        position: 'relative',
        zIndex: 10
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 12px',
        borderBottom: `1px solid ${borderColor}`,
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <MessageSquare size={15} color={brandBlue} />
          <span style={{ fontWeight: 600, fontSize: 13, color: textColor }}>Comments</span>
          {openCount > 0 && (
            <span style={{
              background: brandBlue,
              color: '#fff',
              borderRadius: 10,
              padding: '1px 6px',
              fontSize: 11,
              fontWeight: 600,
              lineHeight: 1.6
            }}>{openCount}</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={() => setIsAddingNew(true)}
            title="Add new comment"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: brandBlue,
              display: 'flex',
              alignItems: 'center',
              padding: 4,
              borderRadius: 4
            }}
          >
            <Plus size={14} />
          </button>
          <button
            onClick={onClose}
            title="Close Comments"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: mutedColor,
              display: 'flex',
              alignItems: 'center',
              padding: 4,
              borderRadius: 4
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div style={{
        display: 'flex',
        borderBottom: `1px solid ${borderColor}`,
        flexShrink: 0
      }}>
        {(['open', 'resolved', 'all'] as const).map(mode => (
          <button
            key={mode}
            onClick={() => setFilterMode(mode)}
            style={{
              flex: 1,
              padding: '7px 4px',
              background: 'none',
              border: 'none',
              borderBottom: filterMode === mode ? `2px solid ${brandBlue}` : '2px solid transparent',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: filterMode === mode ? 600 : 400,
              color: filterMode === mode ? brandBlue : mutedColor,
              transition: 'all 0.15s'
            }}
          >
            {mode === 'open' ? `Open (${openCount})` : mode === 'resolved' ? `Resolved (${resolvedCount})` : `All (${comments.length})`}
          </button>
        ))}
      </div>

      {/* New Comment form */}
      {isAddingNew && (
        <div style={{
          padding: '10px 12px',
          borderBottom: `1px solid ${borderColor}`,
          backgroundColor: isDark ? '#252526' : '#f0f6ff',
          flexShrink: 0
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: brandBlue, marginBottom: 6 }}>New Comment</div>
          <textarea
            ref={newCommentRef}
            value={newCommentText}
            onChange={e => setNewCommentText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAddComment();
              if (e.key === 'Escape') { setIsAddingNew(false); setNewCommentText(''); }
            }}
            placeholder="Add a comment... (Ctrl+Enter to post)"
            style={{
              width: '100%',
              minHeight: 64,
              resize: 'vertical',
              border: `1px solid ${borderColor}`,
              borderRadius: 4,
              padding: '7px 9px',
              fontSize: 12.5,
              backgroundColor: inputBg,
              color: textColor,
              outline: 'none',
              fontFamily: 'inherit',
              boxSizing: 'border-box'
            }}
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 7 }}>
            <button
              onClick={handleAddComment}
              disabled={!newCommentText.trim()}
              style={{
                padding: '5px 14px',
                background: brandBlue,
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: newCommentText.trim() ? 'pointer' : 'not-allowed',
                fontSize: 12,
                fontWeight: 600,
                opacity: newCommentText.trim() ? 1 : 0.5
              }}
            >
              Post
            </button>
            <button
              onClick={() => { setIsAddingNew(false); setNewCommentText(''); }}
              style={{
                padding: '5px 10px',
                background: 'none',
                color: mutedColor,
                border: `1px solid ${borderColor}`,
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Comments List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
        {filtered.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: 160,
            gap: 10,
            color: mutedColor
          }}>
            <MessageSquare size={28} color={isDark ? '#555' : '#d1d5db'} />
            <span style={{ fontSize: 12 }}>
              {filterMode === 'open' ? 'No open comments' : filterMode === 'resolved' ? 'No resolved comments' : 'No comments yet'}
            </span>
            {!isAddingNew && (
              <button
                onClick={() => setIsAddingNew(true)}
                style={{
                  background: 'none',
                  border: `1px solid ${brandBlue}`,
                  borderRadius: 4,
                  color: brandBlue,
                  padding: '5px 12px',
                  cursor: 'pointer',
                  fontSize: 12
                }}
              >
                + Add comment
              </button>
            )}
          </div>
        ) : (
          filtered.map(comment => {
            const isExpanded = expandedComments.has(comment.id) || comment.replies.length === 0;
            return (
              <div
                key={comment.id}
                style={{
                  borderBottom: `1px solid ${borderColor}`,
                  padding: '10px 12px',
                  opacity: comment.resolved ? 0.65 : 1,
                  cursor: 'pointer',
                  transition: 'background 0.1s'
                }}
                onMouseEnter={e => (e.currentTarget.style.background = hoverBg)}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                {/* Comment Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  {/* Avatar */}
                  <div style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: comment.authorColor,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 700,
                    flexShrink: 0,
                    marginTop: 1
                  }}>
                    {comment.authorInitials}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontWeight: 600, fontSize: 12.5, color: textColor, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {comment.author}
                      </span>
                      <span style={{ fontSize: 10.5, color: mutedColor, flexShrink: 0 }}>
                        {timeAgo(comment.createdAt)}
                      </span>
                    </div>

                    {/* Anchor text */}
                    {comment.anchorText && (
                      <div
                        onClick={() => onCommentClick(comment.anchorId)}
                        style={{
                          fontSize: 11,
                          color: brandBlue,
                          background: isDark ? '#1a2a3a' : '#e0f2fe',
                          borderLeft: `3px solid ${brandBlue}`,
                          padding: '3px 7px',
                          borderRadius: '0 3px 3px 0',
                          marginTop: 4,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: '100%',
                          cursor: 'pointer'
                        }}
                        title={`Jump to: "${comment.anchorText}"`}
                      >
                        "{comment.anchorText.length > 40 ? comment.anchorText.slice(0, 37) + '...' : comment.anchorText}"
                      </div>
                    )}

                    {/* Comment text */}
                    <div style={{
                      marginTop: 6,
                      fontSize: 12.5,
                      color: textColor,
                      lineHeight: 1.5,
                      wordBreak: 'break-word'
                    }}>
                      {comment.text}
                    </div>

                    {/* Resolved badge */}
                    {comment.resolved && (
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        marginTop: 6,
                        fontSize: 10.5,
                        color: '#107c41',
                        background: isDark ? '#1a3a2a' : '#d1fae5',
                        padding: '2px 7px',
                        borderRadius: 10
                      }}>
                        <Check size={9} />
                        Resolved
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      {!comment.resolved && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setReplyingTo(replyingTo === comment.id ? null : comment.id); }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3,
                            background: 'none',
                            border: `1px solid ${borderColor}`,
                            borderRadius: 4,
                            padding: '3px 8px',
                            fontSize: 11,
                            cursor: 'pointer',
                            color: mutedColor
                          }}
                        >
                          <Reply size={10} />
                          Reply
                        </button>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); onResolveComment(comment.id); }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          background: 'none',
                          border: `1px solid ${borderColor}`,
                          borderRadius: 4,
                          padding: '3px 8px',
                          fontSize: 11,
                          cursor: 'pointer',
                          color: comment.resolved ? '#107c41' : mutedColor
                        }}
                      >
                        <Check size={10} />
                        {comment.resolved ? 'Reopen' : 'Resolve'}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDeleteComment(comment.id); }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          background: 'none',
                          border: 'none',
                          padding: '3px 4px',
                          fontSize: 11,
                          cursor: 'pointer',
                          color: '#d32f2f'
                        }}
                        title="Delete comment"
                      >
                        <X size={11} />
                      </button>
                    </div>

                    {/* Replies section */}
                    {comment.replies.length > 0 && (
                      <div style={{ marginTop: 10 }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleExpand(comment.id); }}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: mutedColor,
                            fontSize: 11,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: 0
                          }}
                        >
                          {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                          {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                        </button>
                        {isExpanded && comment.replies.map((reply, rIdx) => (
                          <div key={reply.id} style={{
                            marginTop: 8,
                            paddingLeft: 8,
                            borderLeft: `2px solid ${borderColor}`,
                            marginLeft: 4
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <div style={{
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                background: AUTHOR_COLORS[rIdx % AUTHOR_COLORS.length],
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 9,
                                fontWeight: 700,
                                flexShrink: 0
                              }}>
                                {reply.authorInitials}
                              </div>
                              <span style={{ fontWeight: 600, fontSize: 11.5, color: textColor }}>{reply.author}</span>
                              <span style={{ fontSize: 10, color: mutedColor }}>{timeAgo(reply.createdAt)}</span>
                            </div>
                            <div style={{ fontSize: 12, color: textColor, marginTop: 4, lineHeight: 1.5, wordBreak: 'break-word' }}>
                              {reply.text}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Reply form */}
                    {replyingTo === comment.id && (
                      <div style={{ marginTop: 10 }}>
                        <textarea
                          ref={replyRef}
                          value={replyText}
                          onChange={e => setReplyText(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAddReply(comment.id);
                            if (e.key === 'Escape') { setReplyingTo(null); setReplyText(''); }
                          }}
                          placeholder="Reply... (Ctrl+Enter)"
                          style={{
                            width: '100%',
                            minHeight: 52,
                            resize: 'vertical',
                            border: `1px solid ${borderColor}`,
                            borderRadius: 4,
                            padding: '6px 8px',
                            fontSize: 12,
                            backgroundColor: inputBg,
                            color: textColor,
                            outline: 'none',
                            fontFamily: 'inherit',
                            boxSizing: 'border-box'
                          }}
                        />
                        <div style={{ display: 'flex', gap: 5, marginTop: 5 }}>
                          <button
                            onClick={() => handleAddReply(comment.id)}
                            disabled={!replyText.trim()}
                            style={{
                              padding: '4px 11px',
                              background: brandBlue,
                              color: '#fff',
                              border: 'none',
                              borderRadius: 4,
                              cursor: replyText.trim() ? 'pointer' : 'not-allowed',
                              fontSize: 11.5,
                              fontWeight: 600,
                              opacity: replyText.trim() ? 1 : 0.5
                            }}
                          >
                            Reply
                          </button>
                          <button
                            onClick={() => { setReplyingTo(null); setReplyText(''); }}
                            style={{
                              padding: '4px 9px',
                              background: 'none',
                              color: mutedColor,
                              border: `1px solid ${borderColor}`,
                              borderRadius: 4,
                              cursor: 'pointer',
                              fontSize: 11.5
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      {comments.length > 0 && (
        <div style={{
          padding: '8px 12px',
          borderTop: `1px solid ${borderColor}`,
          fontSize: 11,
          color: mutedColor,
          display: 'flex',
          justifyContent: 'space-between',
          flexShrink: 0,
          backgroundColor: isDark ? '#252526' : '#fafafa'
        }}>
          <span>{openCount} open · {resolvedCount} resolved</span>
          {openCount > 0 && (
            <button
              onClick={() => {
                comments.filter(c => !c.resolved).forEach(c => onResolveComment(c.id));
              }}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#107c41',
                fontSize: 11,
                fontWeight: 600,
                padding: 0
              }}
            >
              Resolve all
            </button>
          )}
        </div>
      )}
    </div>
  );
};
