import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import * as cardDetailsApi from '../api/cardDetails.js';
import * as cardsApi from '../api/cards.js';
import DueDateBadge from './DueDateBadge.jsx';

const LABEL_COLORS = ['#61bd4f', '#f2d600', '#ff9f1a', '#eb5a46', '#c377e0', '#0079bf'];

const S = {
  input: { background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' },
  section: { color: 'var(--text-muted)' },
  panel: { background: 'var(--bg-elevated)', border: '1px solid var(--border-color)' },
  textSec: { color: 'var(--text-secondary)' },
  textMut: { color: 'var(--text-muted)' },
};

export default function CardModal({ card: initialCard, listId, onClose, onUpdate }) {
  const [card, setCard] = useState(initialCard);
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(initialCard.title);
  const [editingDesc, setEditingDesc] = useState(false);
  const [description, setDescription] = useState(initialCard.description || '');
  const [dueDate, setDueDate] = useState(initialCard.dueDate ? initialCard.dueDate.slice(0, 10) : '');
  const [showLabelForm, setShowLabelForm] = useState(false);
  const [labelText, setLabelText] = useState('');
  const [labelColor, setLabelColor] = useState(LABEL_COLORS[0]);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [showChecklistForm, setShowChecklistForm] = useState(false);
  const [newItemTexts, setNewItemTexts] = useState({});
  const [newCommentText, setNewCommentText] = useState('');
  const modalRef = useRef(null);
  const titleInputRef = useRef(null);

  async function refreshCard() {
    try { const fullCard = await cardDetailsApi.getCard(card.id); setCard(fullCard); onUpdate(fullCard); } catch { /* keep existing */ }
  }

  useEffect(() => { refreshCard(); }, []);
  useEffect(() => { if (editingTitle && titleInputRef.current) { titleInputRef.current.focus(); titleInputRef.current.select(); } }, [editingTitle]);
  useEffect(() => { function handleEsc(e) { if (e.key === 'Escape') onClose(); } document.addEventListener('keydown', handleEsc); return () => document.removeEventListener('keydown', handleEsc); }, [onClose]);

  function handleBackdropClick(e) { if (e.target === e.currentTarget) onClose(); }

  async function saveTitle() {
    if (!title.trim()) { setTitle(card.title); setEditingTitle(false); return; }
    try { const updated = await cardsApi.updateCard(listId, card.id, { title: title.trim() }); setCard((prev) => ({ ...prev, title: updated.title })); onUpdate({ ...card, title: updated.title }); } catch { toast.error('Failed to update title'); setTitle(card.title); }
    setEditingTitle(false);
  }

  async function saveDescription() {
    try { const updated = await cardsApi.updateCard(listId, card.id, { description }); setCard((prev) => ({ ...prev, description: updated.description })); onUpdate({ ...card, description: updated.description }); } catch { toast.error('Failed to update description'); }
    setEditingDesc(false);
  }

  async function saveDueDate(value) {
    setDueDate(value);
    try { const payload = value ? { dueDate: value } : { dueDate: null }; const updated = await cardsApi.updateCard(listId, card.id, payload); setCard((prev) => ({ ...prev, dueDate: updated.dueDate })); onUpdate({ ...card, dueDate: updated.dueDate }); } catch { toast.error('Failed to update due date'); }
  }

  async function handleAddLabel() { if (!labelText.trim()) return; try { await cardDetailsApi.addLabel(card.id, { text: labelText.trim(), color: labelColor }); await refreshCard(); setLabelText(''); setShowLabelForm(false); } catch { toast.error('Failed to add label'); } }
  async function handleDeleteLabel(labelId) { try { await cardDetailsApi.deleteLabel(card.id, labelId); await refreshCard(); } catch { toast.error('Failed to delete label'); } }
  async function handleAddChecklist() { if (!newChecklistTitle.trim()) return; try { await cardDetailsApi.addChecklist(card.id, { title: newChecklistTitle.trim() }); await refreshCard(); setNewChecklistTitle(''); setShowChecklistForm(false); } catch { toast.error('Failed to add checklist'); } }
  async function handleDeleteChecklist(checklistId) { try { await cardDetailsApi.deleteChecklist(card.id, checklistId); await refreshCard(); } catch { toast.error('Failed to delete checklist'); } }
  async function handleAddChecklistItem(checklistId) { const text = newItemTexts[checklistId]?.trim(); if (!text) return; try { await cardDetailsApi.addChecklistItem(card.id, checklistId, { text }); await refreshCard(); setNewItemTexts((prev) => ({ ...prev, [checklistId]: '' })); } catch { toast.error('Failed to add item'); } }
  async function handleToggleItem(checklistId, itemId) { try { await cardDetailsApi.toggleChecklistItem(card.id, checklistId, itemId); await refreshCard(); } catch { toast.error('Failed to toggle item'); } }
  async function handleDeleteItem(checklistId, itemId) { try { await cardDetailsApi.deleteChecklistItem(card.id, checklistId, itemId); await refreshCard(); } catch { toast.error('Failed to delete item'); } }
  async function handleAddComment() { if (!newCommentText.trim()) return; try { await cardDetailsApi.addComment(card.id, { text: newCommentText.trim() }); await refreshCard(); setNewCommentText(''); } catch { toast.error('Failed to add comment'); } }
  async function handleDeleteComment(commentId) { try { await cardDetailsApi.deleteComment(card.id, commentId); await refreshCard(); } catch { toast.error('Failed to delete comment'); } }

  function relativeTime(dateStr) {
    const now = Date.now(); const then = new Date(dateStr).getTime(); const diffSec = Math.round((now - then) / 1000);
    if (diffSec < 60) return 'just now';
    const diffMin = Math.round(diffSec / 60); if (diffMin < 60) return `${diffMin} minute${diffMin !== 1 ? 's' : ''} ago`;
    const diffHr = Math.round(diffMin / 60); if (diffHr < 24) return `${diffHr} hour${diffHr !== 1 ? 's' : ''} ago`;
    const diffDay = Math.round(diffHr / 24); if (diffDay < 30) return `${diffDay} day${diffDay !== 1 ? 's' : ''} ago`;
    const diffMon = Math.round(diffDay / 30); return `${diffMon} month${diffMon !== 1 ? 's' : ''} ago`;
  }

  const gradBtn = "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white rounded-lg text-sm font-semibold hover:from-indigo-500 hover:to-cyan-400 transition-all shadow-lg shadow-indigo-500/20";
  const inputCls = "w-full rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all";
  const linkBtn = "text-sm px-2 py-1 rounded-lg transition-colors text-indigo-500 hover:text-indigo-400";

  return (
    <div className="fixed inset-0 backdrop-blur-md flex items-start justify-center z-50 overflow-y-auto py-12 px-4" style={{ background: 'var(--modal-backdrop)' }} onClick={handleBackdropClick}>
      <div ref={modalRef} className="rounded-2xl shadow-2xl w-full max-w-2xl p-6 relative theme-transition" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }} onClick={(e) => e.stopPropagation()}>

        {/* Close */}
        <button onClick={onClose} className="absolute top-4 right-4 transition-colors p-1 rounded-lg" style={S.textMut}
          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        {/* Title */}
        <div className="mb-6 pr-8">
          {editingTitle ? (
            <input ref={titleInputRef} type="text" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle}
              onKeyDown={(e) => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') { setTitle(card.title); setEditingTitle(false); } }}
              className="text-xl font-bold w-full rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-indigo-500/30"
              style={{ ...S.input, borderColor: 'var(--border-hover)' }} />
          ) : (
            <h2 onClick={() => setEditingTitle(true)} className="text-xl font-bold cursor-pointer rounded-lg px-3 py-1.5 -mx-3 transition-colors" style={{ color: 'var(--text-primary)' }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--hover-bg)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
              {card.title}
            </h2>
          )}
        </div>

        {/* Labels */}
        <div className="mb-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={S.section}>Labels</h3>
          <div className="flex flex-wrap gap-2 mb-2">
            {card.labels?.map((label) => (
              <span key={label.id} className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-white text-sm font-medium" style={{ backgroundColor: label.color, boxShadow: `0 0 8px ${label.color}30` }}>
                {label.text}
                <button onClick={() => handleDeleteLabel(label.id)} className="ml-1 hover:bg-white/30 rounded-full p-0.5 transition-colors">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </span>
            ))}
          </div>
          {showLabelForm ? (
            <div className="rounded-xl p-3" style={S.panel}>
              <input type="text" placeholder="Label text" value={labelText} onChange={(e) => setLabelText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddLabel()} className={inputCls + ' mb-2'} style={S.input} />
              <div className="flex gap-2 mb-2">
                {LABEL_COLORS.map((color) => (
                  <button key={color} onClick={() => setLabelColor(color)} className={`w-8 h-8 rounded-full transition-all ${labelColor === color ? 'ring-2 ring-offset-2 ring-indigo-400 scale-110' : 'hover:scale-105'}`} style={{ backgroundColor: color, boxShadow: labelColor === color ? `0 0 12px ${color}50` : 'none' }} />
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={handleAddLabel} className={gradBtn + ' px-3 py-1'}>Add</button>
                <button onClick={() => setShowLabelForm(false)} className="px-3 py-1 text-sm transition-colors" style={S.textMut}>Cancel</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowLabelForm(true)} className={linkBtn}>+ Add Label</button>
          )}
        </div>

        {/* Due Date */}
        <div className="mb-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={S.section}>Due Date</h3>
          <div className="flex items-center gap-3">
            <input type="date" value={dueDate} onChange={(e) => saveDueDate(e.target.value)} className="rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" style={S.input} />
            {card.dueDate && (
              <>
                <DueDateBadge date={card.dueDate} />
                <button onClick={() => saveDueDate('')} className="text-red-400/60 hover:text-red-400 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={S.section}>Description</h3>
          {editingDesc ? (
            <div>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} autoFocus className="w-full rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 resize-y transition-all" style={S.input} />
              <div className="flex gap-2 mt-2">
                <button onClick={saveDescription} className={gradBtn + ' px-3 py-1.5'}>Save</button>
                <button onClick={() => { setDescription(card.description || ''); setEditingDesc(false); }} className="px-3 py-1.5 text-sm transition-colors" style={S.textMut}>Cancel</button>
              </div>
            </div>
          ) : (
            <div onClick={() => setEditingDesc(true)} className="min-h-[60px] rounded-lg p-3 text-sm cursor-pointer transition-colors whitespace-pre-wrap"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', color: card.description ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
              {card.description || 'Add a more detailed description...'}
            </div>
          )}
        </div>

        {/* Checklists */}
        <div className="mb-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={S.section}>Checklists</h3>
          {card.checklists?.map((checklist) => {
            const total = checklist.items?.length || 0;
            const checked = checklist.items?.filter((i) => i.checked).length || 0;
            const percent = total > 0 ? Math.round((checked / total) * 100) : 0;
            return (
              <div key={checklist.id} className="mb-4 rounded-xl p-3" style={S.panel}>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{checklist.title}</h4>
                  <button onClick={() => handleDeleteChecklist(checklist.id)} className="text-red-400/60 hover:text-red-400 text-sm transition-colors">Delete</button>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs w-8" style={S.textMut}>{percent}%</span>
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--checklist-bar-bg)' }}>
                    <div className={`h-full rounded-full transition-all ${percent === 100 ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
                <div className="space-y-1 mb-2">
                  {checklist.items?.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 group rounded-lg px-1 py-0.5 transition-colors"
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--hover-bg)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                      <input type="checkbox" checked={item.checked} onChange={() => handleToggleItem(checklist.id, item.id)}
                        className="rounded text-indigo-500 cursor-pointer focus:ring-indigo-500/30"
                        style={{ borderColor: 'var(--checkbox-border)', background: 'var(--checkbox-bg)' }} />
                      <span className={`flex-1 text-sm ${item.checked ? 'line-through' : ''}`} style={{ color: item.checked ? 'var(--text-muted)' : 'var(--text-primary)' }}>{item.text}</span>
                      <button onClick={() => handleDeleteItem(checklist.id, item.id)} className="opacity-0 group-hover:opacity-100 text-red-400/60 hover:text-red-400 transition-all">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="Add an item..." value={newItemTexts[checklist.id] || ''}
                    onChange={(e) => setNewItemTexts((prev) => ({ ...prev, [checklist.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem(checklist.id)}
                    className="flex-1 rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all" style={S.input} />
                  <button onClick={() => handleAddChecklistItem(checklist.id)} className="px-2 py-1 rounded-lg text-sm transition-colors" style={{ ...S.panel, color: 'var(--text-secondary)' }}>Add</button>
                </div>
              </div>
            );
          })}
          {showChecklistForm ? (
            <div className="flex gap-2">
              <input type="text" placeholder="Checklist title..." value={newChecklistTitle} onChange={(e) => setNewChecklistTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddChecklist()} autoFocus className={inputCls} style={S.input} />
              <button onClick={handleAddChecklist} className={gradBtn + ' px-3 py-1.5'}>Add</button>
              <button onClick={() => { setShowChecklistForm(false); setNewChecklistTitle(''); }} className="px-2 text-sm transition-colors" style={S.textMut}>Cancel</button>
            </div>
          ) : (
            <button onClick={() => setShowChecklistForm(true)} className={linkBtn}>+ Add Checklist</button>
          )}
        </div>

        {/* Comments */}
        <div className="mb-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={S.section}>Comments</h3>
          <div className="flex gap-2 mb-4">
            <input type="text" placeholder="Write a comment..." value={newCommentText} onChange={(e) => setNewCommentText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddComment()} className={inputCls} style={S.input} />
            <button onClick={handleAddComment} className={gradBtn + ' px-4 py-2'}>Post</button>
          </div>
          <div className="space-y-3">
            {card.comments?.map((comment) => (
              <div key={comment.id} className="rounded-xl p-3 group" style={S.panel}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0">
                      {comment.user?.name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <span className="text-sm font-medium" style={S.textSec}>{comment.user?.name || 'Unknown'}</span>
                    <span className="text-xs" style={S.textMut}>{relativeTime(comment.createdAt)}</span>
                  </div>
                  <button onClick={() => handleDeleteComment(comment.id)} className="opacity-0 group-hover:opacity-100 text-red-400/60 hover:text-red-400 text-xs transition-all">Delete</button>
                </div>
                <p className="text-sm pl-8" style={S.textSec}>{comment.text}</p>
              </div>
            ))}
          </div>
          {card.comments?.length === 0 && <p className="text-sm text-center py-2" style={S.textMut}>No comments yet</p>}
        </div>
      </div>
    </div>
  );
}
