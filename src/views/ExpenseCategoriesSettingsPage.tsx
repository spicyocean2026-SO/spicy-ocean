"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wallet, Plus, Pencil, Trash2, Check, X, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { useRestaurant } from '@/context/RestaurantContext';
import { useRouter } from 'next/navigation';
import { useExpenseCategories, useCreateExpenseCategory, useUpdateExpenseCategory, useDeleteExpenseCategory } from '@/hooks/useExpenseCategories';
import type { ExpenseCategory } from '@/lib/types/expenseCategory';

const ExpenseCategoriesSettingsPage: React.FC = () => {
  const { isCounterAuthenticated } = useRestaurant();
  const router = useRouter();
  const categoriesQuery = useExpenseCategories();
  const createCategory = useCreateExpenseCategory();
  const updateCategoryMutation = useUpdateExpenseCategory();
  const deleteCategoryMutation = useDeleteExpenseCategory();
  const [expenseCategoryName, setExpenseCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const expenseCategories = categoriesQuery.data ?? [];

  if (!isCounterAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] p-4">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please login via Counter Dashboard first</p>
          <button onClick={() => router.push('/counter')} className="px-4 py-2 rounded-lg gradient-primary text-primary-foreground font-medium text-sm">Go to Counter</button>
        </div>
      </div>
    );
  }

  const handleAddExpenseCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const name = expenseCategoryName.trim();
    if (!name) return;
    createCategory.mutate({ name }, {
      onSuccess: () => { setExpenseCategoryName(''); toast.success('Category added'); },
      onError: (err) => toast.error(err.message || 'Could not add category'),
    });
  };
  const startEditCategory = (cat: ExpenseCategory) => {
    setEditingCategoryId(cat._id);
    setEditCategoryName(cat.name);
  };
  const cancelEditCategory = () => { setEditingCategoryId(null); setEditCategoryName(''); };
  const saveEditCategory = (cat: ExpenseCategory) => {
    const name = editCategoryName.trim();
    if (!name) { toast.error('Enter a valid category name'); return; }
    updateCategoryMutation.mutate({ id: cat._id, payload: { name, icon: cat.icon, color: cat.color, status: cat.status } }, {
      onSuccess: () => { cancelEditCategory(); toast.success('Category updated'); },
      onError: (err) => toast.error(err.message || 'Could not update category'),
    });
  };
  const toggleCategoryStatus = (cat: ExpenseCategory) => {
    const nextStatus = cat.status === 'active' ? 'inactive' : 'active';
    updateCategoryMutation.mutate({ id: cat._id, payload: { name: cat.name, icon: cat.icon, color: cat.color, status: nextStatus } }, {
      onError: (err) => toast.error(err.message || 'Could not update category'),
    });
  };
  const handleDeleteExpenseCategory = (cat: ExpenseCategory) => {
    if (!confirm(`Remove ${cat.name}?`)) return;
    deleteCategoryMutation.mutate(cat._id, {
      onSuccess: () => toast.success('Category removed'),
      onError: (err) => toast.error(err.message || 'Could not remove category'),
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2"><Wallet className="w-7 h-7 text-primary" /> Expense Categories</h2>
        <p className="text-sm text-muted-foreground">Manage the categories used when logging expenses</p>
      </div>

      {/* Add Category Form */}
      <motion.form onSubmit={handleAddExpenseCategory} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-xl border border-border p-6 shadow-sm mb-6">
        <h3 className="font-semibold text-foreground mb-4">Add Expense Category</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={expenseCategoryName} onChange={e => setExpenseCategoryName(e.target.value)} placeholder="e.g. Vegetables"
            className="flex-1 px-4 py-2.5 rounded-xl bg-muted border-0 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
          <button type="submit" disabled={createCategory.isPending}
            className="px-6 py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>
      </motion.form>

      {/* Category List */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-semibold text-foreground">Expense Categories ({expenseCategories.length})</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Used when logging expenses. Toggle to enable/disable.</p>
        </div>
        <div className="divide-y divide-border max-h-[28rem] overflow-y-auto">
          {categoriesQuery.isLoading && (
            <p className="text-center text-muted-foreground py-10 text-sm">Loading categories...</p>
          )}
          {!categoriesQuery.isLoading && expenseCategories.length === 0 && (
            <p className="text-center text-muted-foreground py-10 text-sm">No expense categories yet</p>
          )}
          {expenseCategories.map(cat => (
            <div key={cat._id} className="flex items-center justify-between gap-3 px-4 py-3">
              {editingCategoryId === cat._id ? (
                <>
                  <input value={editCategoryName} onChange={e => setEditCategoryName(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-muted text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  <div className="flex items-center gap-1">
                    <button onClick={() => saveEditCategory(cat)} className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20"><Check className="w-4 h-4" /></button>
                    <button onClick={cancelEditCategory} className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-muted/70"><X className="w-4 h-4" /></button>
                  </div>
                </>
              ) : (
                <>
                  <div className="min-w-0 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-primary shrink-0" />
                    <p className="font-medium text-foreground text-sm truncate">{cat.name}</p>
                    {cat.status === 'inactive' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">Inactive</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => toggleCategoryStatus(cat)}
                      className={`w-11 h-6 rounded-full transition-colors relative ${cat.status === 'active' ? 'bg-primary' : 'bg-muted'}`}>
                      <span className={`block w-4 h-4 rounded-full bg-white shadow-sm absolute top-1 transition-transform ${cat.status === 'active' ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <button onClick={() => startEditCategory(cat)} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDeleteExpenseCategory(cat)}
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

export default ExpenseCategoriesSettingsPage;
