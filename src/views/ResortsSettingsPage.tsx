"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Palmtree, Plus, Pencil, Trash2, Check, X, User, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';
import { useResorts, useCreateResort, useUpdateResort, useDeleteResort } from '@/hooks/useResorts';
import { slugify } from '@/lib/slug';
import type { Resort } from '@/lib/types/resort';

const ResortsSettingsPage: React.FC = () => {
  const resortsQuery = useResorts();
  const createResort = useCreateResort();
  const updateResortMutation = useUpdateResort();
  const deleteResortMutation = useDeleteResort();

  const [resortName, setResortName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editResortName, setEditResortName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');

  const resorts = resortsQuery.data ?? [];

  const handleAddResort = (e: React.FormEvent) => {
    e.preventDefault();
    const name = resortName.trim();
    const owner = ownerName.trim();
    if (!name || !owner) {
      toast.error('Enter both resort name and owner name');
      return;
    }
    createResort.mutate({ resortName: name, ownerName: owner, status: 'active' }, {
      onSuccess: () => { setResortName(''); setOwnerName(''); toast.success('Resort added'); },
      onError: (err) => toast.error(err.message || 'Could not add resort'),
    });
  };

  const startEdit = (resort: Resort) => {
    setEditingId(resort._id);
    setEditResortName(resort.resortName);
    setEditOwnerName(resort.ownerName);
  };
  const cancelEdit = () => { setEditingId(null); setEditResortName(''); setEditOwnerName(''); };
  const saveEdit = (resort: Resort) => {
    const name = editResortName.trim();
    const owner = editOwnerName.trim();
    if (!name || !owner) { toast.error('Enter both resort name and owner name'); return; }
    updateResortMutation.mutate({ id: resort._id, payload: { resortName: name, ownerName: owner, status: resort.status } }, {
      onSuccess: () => { cancelEdit(); toast.success('Resort updated'); },
      onError: (err) => toast.error(err.message || 'Could not update resort'),
    });
  };
  const toggleStatus = (resort: Resort) => {
    const nextStatus = resort.status === 'active' ? 'inactive' : 'active';
    updateResortMutation.mutate({ id: resort._id, payload: { resortName: resort.resortName, ownerName: resort.ownerName, status: nextStatus } }, {
      onError: (err) => toast.error(err.message || 'Could not update resort'),
    });
  };
  const handleDelete = (resort: Resort) => {
    if (!confirm(`Remove ${resort.resortName}?`)) return;
    deleteResortMutation.mutate(resort._id, {
      onSuccess: () => toast.success('Resort removed'),
      onError: (err) => toast.error(err.message || 'Could not remove resort'),
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2"><Palmtree className="w-7 h-7 text-primary" /> Resorts</h2>
        <p className="text-sm text-muted-foreground">Manage resorts and their owners</p>
      </div>

      <motion.form onSubmit={handleAddResort} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-xl border border-border p-6 shadow-sm mb-6">
        <h3 className="font-semibold text-foreground mb-4">Add Resort</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={resortName} onChange={e => setResortName(e.target.value)} placeholder="Resort name"
            className="flex-1 px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          <input type="text" value={ownerName} onChange={e => setOwnerName(e.target.value)} placeholder="Owner name"
            className="flex-1 px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          <button type="submit" disabled={createResort.isPending}
            className="px-6 py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap">
            <Plus className="w-4 h-4" /> Add Resort
          </button>
        </div>
      </motion.form>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-semibold text-foreground">Resorts ({resorts.length})</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Toggle to enable/disable a resort.</p>
        </div>
        <div className="divide-y divide-border max-h-[28rem] overflow-y-auto">
          {resortsQuery.isLoading && (
            <p className="text-center text-muted-foreground py-10 text-sm">Loading resorts...</p>
          )}
          {!resortsQuery.isLoading && resorts.length === 0 && (
            <p className="text-center text-muted-foreground py-10 text-sm">No resorts yet</p>
          )}
          {resorts.map(resort => (
            <div key={resort._id} className="flex items-center justify-between gap-3 px-4 py-3">
              {editingId === resort._id ? (
                <>
                  <div className="flex-1 flex flex-col sm:flex-row gap-2">
                    <input value={editResortName} onChange={e => setEditResortName(e.target.value)} placeholder="Resort name"
                      className="flex-1 px-3 py-2 rounded-lg bg-muted text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
                    <input value={editOwnerName} onChange={e => setEditOwnerName(e.target.value)} placeholder="Owner name"
                      className="flex-1 px-3 py-2 rounded-lg bg-muted text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => saveEdit(resort)} className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20"><Check className="w-4 h-4" /></button>
                    <button onClick={cancelEdit} className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-muted/70"><X className="w-4 h-4" /></button>
                  </div>
                </>
              ) : (
                <>
                  <div className="min-w-0 flex items-center gap-2">
                    <Palmtree className="w-4 h-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <Link href={`/resort-takeaway/${slugify(resort.resortName)}`}
                        className="font-medium text-foreground text-sm truncate hover:text-primary hover:underline block">
                        {resort.resortName}
                      </Link>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                        <User className="w-3 h-3 shrink-0" /> {resort.ownerName}
                      </p>
                    </div>
                    {resort.status === 'inactive' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">Inactive</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Link href={`/resort-takeaway/${slugify(resort.resortName)}`}
                      className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary" title="View orders">
                      <ClipboardList className="w-4 h-4" />
                    </Link>
                    <button onClick={() => toggleStatus(resort)}
                      className={`w-11 h-6 rounded-full transition-colors relative ${resort.status === 'active' ? 'bg-primary' : 'bg-muted'}`}>
                      <span className={`block w-4 h-4 rounded-full bg-white shadow-sm absolute top-1 transition-transform ${resort.status === 'active' ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <button onClick={() => startEdit(resort)} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(resort)}
                      className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ResortsSettingsPage;
