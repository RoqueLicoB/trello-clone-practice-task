import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Header from '../components/Header.jsx';
import * as boardsApi from '../api/boards.js';

const PRESET_COLORS = ['#0079bf', '#d29034', '#519839', '#b04632', '#89609e', '#cd5a91'];

export default function BoardsPage() {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newColor, setNewColor] = useState(PRESET_COLORS[0]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBoards();
  }, []);

  async function fetchBoards() {
    try {
      const boards = await boardsApi.getBoards();
      setBoards(boards);
    } catch {
      toast.error('Failed to load boards');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateBoard(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const board = await boardsApi.createBoard({ title: newTitle.trim(), color: newColor });
      setBoards((prev) => [...prev, board]);
      setNewTitle('');
      setNewColor(PRESET_COLORS[0]);
      setShowForm(false);
      toast.success('Board created');
    } catch {
      toast.error('Failed to create board');
    }
  }

  async function handleDeleteBoard(e, boardId, boardTitle) {
    e.stopPropagation();
    if (!window.confirm(`Delete board "${boardTitle}"? This cannot be undone.`)) return;
    try {
      await boardsApi.deleteBoard(boardId);
      setBoards((prev) => prev.filter((b) => b.id !== boardId));
      toast.success('Board deleted');
    } catch {
      toast.error('Failed to delete board');
    }
  }

  return (
    <div className="min-h-screen relative" style={{ background: 'var(--bg-base)' }}>
      <div className="bg-glow" />
      <Header />
      <main className="pt-12 relative z-10">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <h1 className="text-2xl font-bold text-gradient mb-6">Your Boards</h1>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-2 border-t-transparent" style={{ borderColor: 'var(--spinner-color)', borderTopColor: 'transparent' }} />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {boards.map((board) => (
                <div
                  key={board.id}
                  onClick={() => navigate(`/boards/${board.id}`)}
                  className="relative group rounded-xl h-36 p-4 cursor-pointer transition-all transform hover:-translate-y-0.5 flex flex-col justify-between glow-hover"
                  style={{
                    backgroundColor: board.color || '#0079bf',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--card-shadow)',
                  }}
                >
                  <h3 className="text-white font-bold text-base truncate pr-6 drop-shadow">{board.title}</h3>

                  <div className="flex items-center gap-3 flex-wrap text-xs text-white/80">
                    <span>{board.listCount} lists</span>
                    <span>{board.cardCount} cards</span>
                    {board.pastDueCount > 0 && (
                      <span className="bg-red-500/90 px-1.5 py-0.5 rounded text-white shadow-sm shadow-red-500/30">
                        {board.pastDueCount} overdue
                      </span>
                    )}
                    {board.dueSoonCount > 0 && (
                      <span className="bg-yellow-400/90 px-1.5 py-0.5 rounded text-gray-900 shadow-sm shadow-yellow-400/30">
                        {board.dueSoonCount} due soon
                      </span>
                    )}
                  </div>

                  <button
                    onClick={(e) => handleDeleteBoard(e, board.id, board.title)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-black/30 hover:bg-red-500/80 text-white rounded-lg p-1.5 transition-all"
                    title="Delete board"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}

              {showForm ? (
                <div className="rounded-xl p-4 theme-transition" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}>
                  <form onSubmit={handleCreateBoard}>
                    <input
                      type="text"
                      placeholder="Board title"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      autoFocus
                      className="w-full rounded-lg px-3 py-2 text-sm mb-3 outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                    />
                    <div className="flex gap-2 mb-3">
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setNewColor(color)}
                          className={`w-8 h-8 rounded-lg transition-all ${newColor === color ? 'ring-2 ring-offset-2 ring-indigo-400 scale-110' : 'hover:scale-105'}`}
                          style={{ backgroundColor: color, '--tw-ring-offset-color': 'var(--bg-surface)' }}
                        />
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button type="submit" className="bg-gradient-to-r from-indigo-600 to-cyan-500 text-white px-4 py-1.5 rounded-lg text-sm font-semibold hover:from-indigo-500 hover:to-cyan-400 transition-all shadow-lg shadow-indigo-500/20">
                        Create
                      </button>
                      <button type="button" onClick={() => { setShowForm(false); setNewTitle(''); }} className="px-2 text-sm transition-colors" style={{ color: 'var(--text-muted)' }}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div
                  onClick={() => setShowForm(true)}
                  className="rounded-xl h-36 p-4 cursor-pointer transition-all flex items-center justify-center glow-hover"
                  style={{ background: 'var(--hover-bg)', border: '1px dashed var(--border-color)' }}
                >
                  <span className="font-medium text-sm flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Create new board
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
