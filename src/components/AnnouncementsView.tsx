import { FormEvent, useState } from 'react';
import { Pencil, Pin, Search, Trash2 } from 'lucide-react';
import { CAMPUS_IMAGES, TODAY_ISO } from '../data/seedData';
import {
  Announcement,
  AnnouncementAudience,
  AnnouncementCategory,
  Role,
  SchoolData,
} from '../types';
import { formatShortDate, getInitials } from '../utils/format';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

interface AnnouncementsViewProps {
  data: SchoolData;
  role: Role;
  onAddAnnouncement: (ann: Omit<Announcement, 'id'>) => void;
  onUpdateAnnouncement: (id: string, patch: Partial<Omit<Announcement, 'id'>>) => void;
  onDeleteAnnouncement: (id: string) => void;
  triggerNewAnnouncement: number;
}

const CATEGORIES: AnnouncementCategory[] = ['Academic', 'Events', 'Athletics', 'Urgent'];
const AUDIENCES: AnnouncementAudience[] = ['All Campus', 'Students', 'Parents', 'Faculty'];

export function AnnouncementsView({
  data,
  role,
  onAddAnnouncement,
  onUpdateAnnouncement,
  onDeleteAnnouncement,
  triggerNewAnnouncement,
}: AnnouncementsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AnnouncementCategory>('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [lastTrigger, setLastTrigger] = useState(triggerNewAnnouncement);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('Academic');
  const [audience, setAudience] = useState<AnnouncementAudience>('All Campus');
  const [pinned, setPinned] = useState(false);

  const canManage = role === 'admin' || role === 'teacher';

  if (triggerNewAnnouncement !== lastTrigger) {
    setLastTrigger(triggerNewAnnouncement);
    setEditing(null);
    setTitle('');
    setBody('');
    setCategory('Academic');
    setAudience('All Campus');
    setPinned(false);
    setFormOpen(true);
  }

  const visibleAnnouncements = [...data.announcements]
    .filter((a) => {
      if (role === 'student' && a.audience === 'Faculty') return false;
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.body.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.postedAt.localeCompare(a.postedAt));

  const openEdit = (ann: Announcement) => {
    setEditing(ann);
    setTitle(ann.title);
    setBody(ann.body);
    setCategory(ann.category);
    setAudience(ann.audience);
    setPinned(ann.pinned);
    setFormOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    if (editing) {
      onUpdateAnnouncement(editing.id, {
        title: title.trim(),
        body: body.trim(),
        category,
        audience,
        pinned,
      });
    } else {
      onAddAnnouncement({
        title: title.trim(),
        body: body.trim(),
        category,
        audience,
        pinned,
        postedAt: TODAY_ISO,
        author: role === 'admin' ? 'Principal Margaret Bennett' : 'Mr. David Chen',
        authorRole: role === 'admin' ? 'Head of School' : 'Mathematics Department Chair',
        authorAvatar: role === 'admin' ? CAMPUS_IMAGES.principal : CAMPUS_IMAGES.teacherMath,
      });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campus notices..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notices feed */}
      {visibleAnnouncements.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 px-6 py-12 text-center text-sm text-slate-500">
          No announcements match your filters.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleAnnouncements.map((ann) => (
            <article
              key={ann.id}
              className="bg-white rounded-xl border border-slate-200 p-6 sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                    <span
                      className={
                        ann.category === 'Urgent'
                          ? 'text-red-700 font-semibold'
                          : 'font-medium text-slate-700'
                      }
                    >
                      {ann.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ann.audience}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatShortDate(ann.postedAt)}</span>
                    {ann.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#14532D] font-medium">Pinned</span>
                      </>
                    )}
                  </p>
                  <h2 className="mt-2 font-display text-xl font-semibold text-slate-900 leading-snug">
                    {ann.title}
                  </h2>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateAnnouncement(ann.id, { pinned: !ann.pinned })}
                      aria-label={ann.pinned ? 'Unpin notice' : 'Pin notice'}
                      className={`p-2 rounded-lg transition-colors ${
                        ann.pinned
                          ? 'text-[#14532D] bg-emerald-50 hover:bg-emerald-100'
                          : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(ann)}
                      aria-label={`Edit ${ann.title}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ann)}
                      aria-label={`Delete ${ann.title}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl">
                {ann.body}
              </p>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
                <Avatar
                  src={ann.authorAvatar}
                  name={ann.author}
                  initials={getInitials(ann.author)}
                  size="sm"
                />
                <div>
                  <p className="text-xs font-medium text-slate-900">{ann.author}</p>
                  <p className="text-xs text-slate-500">{ann.authorRole}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Announcement Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Announcement' : 'Post Announcement'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Headline</label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Science Fair Project Proposals Due Friday"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Audience</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              >
                {AUDIENCES.map((aud) => (
                  <option key={aud} value={aud}>
                    {aud}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share key dates, location, and any actions required..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none resize-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="accent-[#14532D]"
            />
            Pin this announcement to the top of the noticeboard
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg"
            >
              {editing ? 'Save Changes' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete announcement?"
        message={`Remove "${deleteTarget?.title || ''}" from the campus noticeboard?`}
        confirmLabel="Delete Notice"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteAnnouncement(deleteTarget.id);
        }}
      />
    </div>
  );
}
