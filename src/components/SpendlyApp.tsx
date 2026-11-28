"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownLeft, ArrowUpRight, ChartNoAxesCombined, CircleDollarSign, LayoutDashboard,
  ListFilter, LoaderCircle, Pencil, Plus, ReceiptText, Search, Trash2, Wallet, X,
} from "lucide-react";

type Transaction = {
  id: string;
  title: string;
  amount: string;
  type: "INCOME" | "EXPENSE";
  category: string;
  date: string;
};
type Summary = {
  income: string;
  expenses: string;
  balance: string;
  count: number;
  categories: { name: string; amount: string }[];
};
type View = "dashboard" | "transactions";

const expenseCategories = ["Food & Dining", "Transport", "Shopping", "Bills & Utilities", "Health", "Entertainment", "Other"];
const incomeCategories = ["Salary", "Freelance", "Investment", "Gift", "Other"];
const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const money = (value: string | number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));
const shortDate = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(year, month - 1, day));
};

async function responseJson<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Something went wrong.");
  return data as T;
}

export default function SpendlyApp({ view }: { view: View }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary>({ income: "0", expenses: "0", balance: "0", count: 0, categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [transactionData, summaryData] = await Promise.all([
        fetch("/api/transactions", { cache: "no-store" }).then(responseJson<Transaction[]>),
        fetch("/api/summary", { cache: "no-store" }).then(responseJson<Summary>),
      ]);
      setTransactions(transactionData);
      setSummary(summaryData);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your data.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Loading persisted data on mount is the synchronization effect for this client view.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadData(); }, [loadData]);

  const categories = useMemo(() => Array.from(new Set(transactions.map((transaction) => transaction.category))).sort(), [transactions]);
  const visibleTransactions = useMemo(() => transactions.filter((transaction) => {
    const matchesText = `${transaction.title} ${transaction.category}`.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "ALL" || transaction.type === typeFilter;
    const matchesCategory = categoryFilter === "ALL" || transaction.category === categoryFilter;
    return matchesText && matchesType && matchesCategory;
  }), [transactions, search, typeFilter, categoryFilter]);
  const shownTransactions = view === "dashboard" ? transactions.slice(0, 5) : visibleTransactions;

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (transaction: Transaction) => { setEditing(transaction); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  async function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      title: String(formData.get("title") ?? ""),
      amount: String(formData.get("amount") ?? ""),
      type: String(formData.get("type")),
      category: String(formData.get("category")),
      date: String(formData.get("date")),
    };
    const response = await fetch(editing ? `/api/transactions/${editing.id}` : "/api/transactions", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await responseJson<Transaction>(response);
    closeForm();
    setNotice(editing ? "Transaction updated." : "Transaction added.");
    await loadData();
    window.setTimeout(() => setNotice(""), 3000);
  }

  async function deleteTransaction(transaction: Transaction) {
    if (!window.confirm(`Delete "${transaction.title}"? This cannot be undone.`)) return;
    try {
      await responseJson(await fetch(`/api/transactions/${transaction.id}`, { method: "DELETE" }));
      setNotice("Transaction deleted.");
      await loadData();
      window.setTimeout(() => setNotice(""), 3000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the transaction.");
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="mobile-brand"><span className="brand-mark"><Wallet size={17} /></span> Spendly</div>
        <Link href="/" className="brand"><span className="brand-mark"><Wallet size={19} /></span> Spendly</Link>
        <nav className="nav-list" aria-label="Main navigation">
          <Link className={`nav-link ${view === "dashboard" ? "active" : ""}`} href="/"><LayoutDashboard size={17} /> Dashboard</Link>
          <Link className={`nav-link ${view === "transactions" ? "active" : ""}`} href="/transactions"><ReceiptText size={17} /> Transactions</Link>
        </nav>
        <div className="sidebar-note">A clear view of your money, all in one place.</div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="page-heading">
            <h1>{view === "dashboard" ? "Dashboard" : "Transactions"}</h1>
            <p>{view === "dashboard" ? "Track your income and spending at a glance." : "Review and manage your transactions."}</p>
          </div>
          <button type="button" className="primary-button" onClick={openNew}><Plus size={17} /> Add transaction</button>
        </header>

        {notice && <div role="status" className="notice success">{notice}</div>}
        {error && <div role="alert" className="notice">{error} <button type="button" className="text-link" onClick={() => void loadData()}>Retry</button></div>}

        {view === "dashboard" && (
          <section className="summary-grid" aria-label="Financial summary">
            <SummaryCard label="Total income" value={money(summary.income)} icon={<ArrowDownLeft size={18} />} caption="All recorded income" />
            <SummaryCard label="Total expenses" value={money(summary.expenses)} icon={<ArrowUpRight size={18} />} caption="All recorded expenses" expense />
            <SummaryCard label="Current balance" value={money(summary.balance)} icon={<Wallet size={18} />} caption={`${summary.count} transactions`} />
          </section>
        )}

        {view === "dashboard" ? (
          <div className="content-grid">
            <section className="panel">
              <div className="panel-heading"><h2>Recent transactions</h2><Link className="text-link" href="/transactions">View all →</Link></div>
              <TransactionRows transactions={shownTransactions} loading={loading} onAdd={openNew} onEdit={openEdit} onDelete={deleteTransaction} dashboard />
            </section>
            <section className="panel category-panel">
              <div className="panel-heading"><h2>Spending by category</h2><ChartNoAxesCombined size={17} color="#15966f" /></div>
              {summary.categories.length ? (
                <div className="category-list">
                  {summary.categories.map((category) => {
                    const maxAmount = Number(summary.categories[0]?.amount || 1);
                    return <div className="category-row" key={category.name}>
                      <div className="category-label"><span>{category.name}</span><strong>{money(category.amount)}</strong></div>
                      <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(4, Number(category.amount) / maxAmount * 100)}%` }} /></div>
                    </div>;
                  })}
                </div>
              ) : <EmptyState title="No expenses yet" message="Add an expense to see your spending categories." onAdd={openNew} />}
            </section>
          </div>
        ) : (
          <section className="panel">
            <div className="filters">
              <label className="field-control search-control" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Search size={16} color="#87938e" />
                <input aria-label="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search transactions" style={{ border: 0, outline: 0, width: "100%" }} />
              </label>
              <select className="field-control filter-select" aria-label="Filter by type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="ALL">All types</option><option value="INCOME">Income</option><option value="EXPENSE">Expense</option>
              </select>
              <select className="field-control filter-select" aria-label="Filter by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="ALL">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}
              </select>
              {(search || typeFilter !== "ALL" || categoryFilter !== "ALL") && <button className="secondary-button" type="button" onClick={() => { setSearch(""); setTypeFilter("ALL"); setCategoryFilter("ALL"); }}><ListFilter size={15} /> Clear filters</button>}
            </div>
            <TransactionRows transactions={shownTransactions} loading={loading} onAdd={openNew} onEdit={openEdit} onDelete={deleteTransaction} filtered={Boolean(search || typeFilter !== "ALL" || categoryFilter !== "ALL")} />
          </section>
        )}
      </main>

      {formOpen && <TransactionModal key={editing?.id ?? "new"} transaction={editing} onClose={closeForm} onSave={saveTransaction} />}
    </div>
  );
}

function SummaryCard({ label, value, icon, caption, expense = false }: { label: string; value: string; icon: React.ReactNode; caption: string; expense?: boolean }) {
  return <article className={`summary-card ${expense ? "expenses" : ""}`}>
    <div className="summary-card-top"><span>{label}</span><span className="summary-icon">{icon}</span></div>
    <div className="summary-value">{value}</div><div className="summary-subtitle">{caption}</div>
  </article>;
}

function TransactionRows({ transactions, loading, onAdd, onEdit, onDelete, dashboard = false, filtered = false }: {
  transactions: Transaction[]; loading: boolean; onAdd: () => void; onEdit: (transaction: Transaction) => void; onDelete: (transaction: Transaction) => void; dashboard?: boolean; filtered?: boolean;
}) {
  if (loading) return <div className="loading"><LoaderCircle size={20} className="animate-spin" /> Loading transactions…</div>;
  if (transactions.length === 0) return <EmptyState
    title={filtered ? "No matching transactions" : "Nothing here yet"}
    message={filtered ? "Try changing or clearing your filters." : "Add your first transaction to start tracking your finances."}
    onAdd={filtered ? undefined : onAdd}
  />;
  if (dashboard) return <div className="recent-list">{transactions.map((transaction) => <RecentRow key={transaction.id} transaction={transaction} />)}</div>;
  return <div className="table-wrap">
    <table className="transaction-table">
      <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th>Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{transactions.map((transaction) => <tr key={transaction.id}>
        <td>{shortDate(transaction.date)}</td><td className="table-description">{transaction.title}</td>
        <td><span className="category-chip">{transaction.category}</span></td>
        <td>{transaction.type === "INCOME" ? "Income" : "Expense"}</td>
        <td className={`transaction-amount ${transaction.type === "INCOME" ? "income" : ""}`}>{transaction.type === "INCOME" ? "+" : "−"}{money(transaction.amount)}</td>
        <td><div className="actions"><button type="button" className="icon-button" aria-label={`Edit ${transaction.title}`} onClick={() => onEdit(transaction)}><Pencil size={15} /></button><button type="button" className="icon-button danger" aria-label={`Delete ${transaction.title}`} onClick={() => onDelete(transaction)}><Trash2 size={15} /></button></div></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

function RecentRow({ transaction }: { transaction: Transaction }) {
  const income = transaction.type === "INCOME";
  return <div className="recent-row">
    <span className={`transaction-symbol ${income ? "income" : ""}`}>{income ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span>
    <div><div className="transaction-name">{transaction.title}</div><div className="transaction-meta">{transaction.category} · {shortDate(transaction.date)}</div></div>
    <div className={`transaction-amount ${income ? "income" : ""}`}>{income ? "+" : "−"}{money(transaction.amount)}</div>
  </div>;
}

function EmptyState({ title, message, onAdd }: { title: string; message: string; onAdd?: () => void }) {
  return <div className="empty-state"><div className="empty-icon"><CircleDollarSign size={23} /></div><h3>{title}</h3><p>{message}</p>{onAdd && <button type="button" className="primary-button" onClick={onAdd}><Plus size={16} /> Add transaction</button>}</div>;
}

function TransactionModal({ transaction, onClose, onSave }: {
  transaction: Transaction | null; onClose: () => void; onSave: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  const [type, setType] = useState<"INCOME" | "EXPENSE">(transaction?.type ?? "EXPENSE");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const availableCategories = type === "INCOME" ? incomeCategories : expenseCategories;
  const categoryOptions = transaction && !availableCategories.includes(transaction.category)
    ? [transaction.category, ...availableCategories]
    : availableCategories;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(event);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save transaction.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title">
      <div className="modal-header"><div><h2 id="transaction-modal-title">{transaction ? "Edit transaction" : "Add transaction"}</h2><p>Enter the details below to save it to your records.</p></div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
      <form className="modal-form" onSubmit={submit}>
        <div className="form-field"><label htmlFor="type">Type</label><select id="type" name="type" value={type} onChange={(event) => setType(event.target.value as "INCOME" | "EXPENSE")}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></div>
        <div className="form-field"><label htmlFor="category">Category</label><select id="category" name="category" defaultValue={transaction?.category ?? availableCategories[0]} key={type}>{categoryOptions.map((category) => <option key={category}>{category}</option>)}</select></div>
        <div className="form-field"><label htmlFor="amount">Amount</label><input id="amount" name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" defaultValue={transaction?.amount ?? ""} required /></div>
        <div className="form-field"><label htmlFor="title">Description</label><input id="title" name="title" maxLength={100} placeholder="e.g. Grocery shopping" defaultValue={transaction?.title ?? ""} required /></div>
        <div className="form-field"><label htmlFor="date">Date</label><input id="date" name="date" type="date" defaultValue={transaction?.date.slice(0, 10) ?? today()} required /></div>
        {error && <div role="alert" className="notice" style={{ margin: 0 }}>{error}</div>}
        <div className="modal-actions"><button type="submit" className={`primary-button ${saving ? "button-disabled" : ""}`} disabled={saving}>{saving ? "Saving…" : transaction ? "Save changes" : "Save transaction"}</button><button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button></div>
      </form>
    </section>
  </div>;
}
