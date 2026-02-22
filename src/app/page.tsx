"use client";

import { useState, useEffect, useCallback } from "react";

type Status = "open" | "planned" | "in_progress" | "completed";

interface Feature {
  id: string;
  title: string;
  description: string;
  votes: number;
  status: Status;
  category: string;
  author: string;
  createdAt: string;
  votedBy: string[]; // simple fingerprints
}

const STATUS_CONFIG: Record<Status, { label: string; color: string }> = {
  open: { label: "Open", color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  planned: { label: "Planned", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  in_progress: { label: "In Progress", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  completed: { label: "Completed", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
};

const CATEGORIES = ["All", "UI/UX", "Features", "Performance", "Content", "Integration"];

const KEY = "feature_requests";
const USER_KEY = "feature_user_id";

function getUserId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(USER_KEY);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(USER_KEY, id); }
  return id;
}

const get = (): Feature[] => typeof window !== "undefined" ? JSON.parse(localStorage.getItem(KEY) || "[]") : [];
const save = (f: Feature[]) => localStorage.setItem(KEY, JSON.stringify(f));

export default function Home() {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"votes" | "newest">("votes");
  const [isAdmin, setIsAdmin] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Features");
  const [author, setAuthor] = useState("");

  const refresh = useCallback(() => setFeatures(get()), []);
  useEffect(() => { refresh(); }, [refresh]);

  const userId = getUserId();

  const handleVote = (id: string) => {
    const items = get();
    const item = items.find((f) => f.id === id);
    if (!item) return;
    if (item.votedBy.includes(userId)) {
      item.votedBy = item.votedBy.filter((v) => v !== userId);
      item.votes--;
    } else {
      item.votedBy.push(userId);
      item.votes++;
    }
    save(items);
    refresh();
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    const items = get();
    items.push({
      id: crypto.randomUUID(), title, description, category,
      author: author || "Anonymous", votes: 1, status: "open",
      votedBy: [userId], createdAt: new Date().toISOString(),
    });
    save(items);
    setTitle(""); setDescription(""); setAuthor("");
    setShowAdd(false);
    refresh();
  };

  const updateStatus = (id: string, status: Status) => {
    const items = get();
    const item = items.find((f) => f.id === id);
    if (item) { item.status = status; save(items); refresh(); }
  };

  const filtered = features
    .filter((f) => filterCategory === "All" || f.category === filterCategory)
    .filter((f) => filterStatus === "all" || f.status === filterStatus)
    .sort((a, b) => sortBy === "votes" ? b.votes - a.votes : b.createdAt.localeCompare(a.createdAt));

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Feature Requests</h1>
            <p className="text-gray-500">Vote on what we should build next</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setIsAdmin(!isAdmin)} className="text-xs text-gray-400">
              {isAdmin ? "👤 User" : "🔐 Admin"}
            </button>
            <button onClick={() => setShowAdd(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg">
              + Request Feature
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex gap-1">
            {CATEGORIES.map((cat) => (
              <button key={cat} onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm ${filterCategory === cat ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800"}`}>
                {cat}
              </button>
            ))}
          </div>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border px-3 py-1.5 text-sm dark:bg-gray-800">
            <option value="all">All statuses</option>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as "votes" | "newest")}
            className="rounded-lg border px-3 py-1.5 text-sm dark:bg-gray-800">
            <option value="votes">Most voted</option>
            <option value="newest">Newest</option>
          </select>
        </div>

        {/* Feature list */}
        <div className="space-y-3">
          {filtered.map((feature) => {
            const hasVoted = feature.votedBy.includes(userId);
            return (
              <div key={feature.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex gap-4">
                <button onClick={() => handleVote(feature.id)}
                  className={`flex flex-col items-center justify-center w-16 shrink-0 rounded-xl border-2 transition-all ${
                    hasVoted ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                  }`}>
                  <span className={`text-lg ${hasVoted ? "text-blue-600" : "text-gray-400"}`}>▲</span>
                  <span className={`font-bold ${hasVoted ? "text-blue-600" : ""}`}>{feature.votes}</span>
                </button>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold">{feature.title}</h3>
                    <div className="flex gap-2 items-center">
                      {isAdmin ? (
                        <select value={feature.status} onChange={(e) => updateStatus(feature.id, e.target.value as Status)}
                          className="text-xs rounded border px-2 py-1 dark:bg-gray-800">
                          {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                        </select>
                      ) : (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_CONFIG[feature.status].color}`}>
                          {STATUS_CONFIG[feature.status].label}
                        </span>
                      )}
                    </div>
                  </div>
                  {feature.description && <p className="text-sm text-gray-500 mt-1">{feature.description}</p>}
                  <div className="flex gap-3 mt-2 text-xs text-gray-400">
                    <span>{feature.category}</span>
                    <span>by {feature.author}</span>
                    <span>{new Date(feature.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            <p className="text-6xl mb-4">💡</p>
            <p>No feature requests yet. Be the first!</p>
          </div>
        )}

        {/* Add Modal */}
        {showAdd && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowAdd(false)}>
            <form onSubmit={handleAdd} onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-gray-900 rounded-xl p-6 w-full max-w-md shadow-xl space-y-4">
              <h2 className="text-xl font-bold">Request a Feature</h2>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Feature title *"
                className="w-full rounded border px-3 py-2 dark:bg-gray-800" />
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Describe the feature..."
                className="w-full rounded border px-3 py-2 dark:bg-gray-800" />
              <div className="grid grid-cols-2 gap-3">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border px-3 py-2 dark:bg-gray-800">
                  {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Your name"
                  className="rounded border px-3 py-2 dark:bg-gray-800" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Submit</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
