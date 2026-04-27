<script lang="ts">
  import { onMount } from "svelte";
  import { play } from "../sfx";

  type Note = { id: number; text: string; ts: number };

  const STORAGE_KEY = "fidgy-ideas";

  let notes = $state<Note[]>([]);
  let draft = $state("");
  let textarea: HTMLTextAreaElement;

  onMount(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) notes = JSON.parse(raw);
    } catch { /* ignore */ }
  });

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch { /* ignore */ }
  }

  function save() {
    const text = draft.trim();
    if (!text) return;
    notes = [{ id: Date.now(), text, ts: Date.now() }, ...notes].slice(0, 50);
    draft = "";
    persist();
    play("pop", 0.4);
    textarea?.focus();
  }

  function remove(id: number) {
    notes = notes.filter((n) => n.id !== id);
    persist();
    play("click", 0.3);
  }

  function onKey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      save();
    }
  }

  function fmt(ts: number) {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
</script>

<div class="ideas">
  <textarea
    bind:this={textarea}
    bind:value={draft}
    onkeydown={onKey}
    placeholder="capture a thought…  (⌘+enter)"
    rows="3"
  ></textarea>

  <div class="actions">
    <span class="muted hint">{notes.length} saved · stored locally</span>
    <button class="btn btn-primary" onclick={save} disabled={!draft.trim()}>save</button>
  </div>

  <div class="list">
    {#each notes as n (n.id)}
      <div class="note">
        <div class="note-text">{n.text}</div>
        <div class="note-meta">
          <span class="muted">{fmt(n.ts)}</span>
          <button class="x" onclick={() => remove(n.id)} aria-label="delete">×</button>
        </div>
      </div>
    {:else}
      <div class="empty muted">no ideas yet — type one above</div>
    {/each}
  </div>
</div>

<style>
  .ideas {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
    min-height: 0;
  }
  textarea {
    width: 100%;
    border: 1.5px solid var(--panel-border);
    border-radius: 12px;
    padding: 10px 12px;
    resize: none;
    font-size: 13px;
    line-height: 1.4;
    font-family: inherit;
    background: #fafbfd;
    color: var(--text);
    outline: none;
    transition: border-color 0.15s;
  }
  textarea:focus {
    border-color: var(--accent);
  }
  .actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .hint { font-size: 11px; }
  .btn:disabled { opacity: 0.4; cursor: not-allowed; }

  .list {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-right: -4px;
    padding-right: 4px;
  }
  .list::-webkit-scrollbar { width: 4px; }
  .list::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 4px; }

  .note {
    background: #fafbfd;
    border-radius: 10px;
    padding: 8px 10px;
    border: 1px solid var(--panel-border);
  }
  .note-text {
    font-size: 12.5px;
    line-height: 1.4;
    word-wrap: break-word;
    -webkit-user-select: text;
    user-select: text;
  }
  .note-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 4px;
    font-size: 11px;
  }
  .x {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.05);
    color: var(--muted);
    display: grid;
    place-items: center;
    font-size: 12px;
  }
  .x:hover { background: rgba(0,0,0,0.12); color: var(--text); }
  .empty {
    text-align: center;
    padding: 20px 0;
    font-size: 12px;
  }
</style>
