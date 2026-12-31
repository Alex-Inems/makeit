"use client";

import { useEffect, useState } from "react";
import { ImageUpload } from "@/components/admin/image-upload";
import { RichText } from "@/components/admin/rich-text";
import { Button, Field, areaClass, inputClass } from "@/components/admin/ui";

type Post = {
  id: string;
  title: string;
  handle: string;
  summary_html?: string | null;
  body_html?: string | null;
  image_src?: string | null;
};

const empty = { title: "", summary: "", body: "", image: "" };

function plainExcerpt(html: string) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 180 ? `${text.slice(0, 177).trim()}…` : text;
}

export function JournalEditor({ variant = "default", showHeading = true }: { variant?: "default" | "orisis"; showHeading?: boolean }) {
  const orisis = variant === "orisis";
  const [posts, setPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/shop/resources?type=articles");
    const json = await res.json();
    setPosts(Array.isArray(json.rows) ? json.rows : []);
  }

  useEffect(() => {
    void load();
  }, []);

  function reset() {
    setEditing(null);
    setDraft(empty);
  }

  async function save() {
    setError("");
    setStatus("");
    const title = draft.title.trim();
    if (!title) {
      setError("Add a title");
      return;
    }
    const row = {
      title,
      summary_html: orisis ? plainExcerpt(draft.body) || draft.summary.trim() : draft.summary.trim(),
      body_html: draft.body.trim(),
      image_src: draft.image.trim() || null,
    };
    const res = await fetch("/api/shop/resources", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { type: "articles", id: editing, row } : { type: "articles", row }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not save the post");
      return;
    }
    setStatus(editing ? "Post updated" : "Post published");
    reset();
    await load();
  }

  async function remove(id: string) {
    setError("");
    const res = await fetch(`/api/shop/resources?type=articles&id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete the post");
      return;
    }
    if (editing === id) reset();
    await load();
  }

  return (
    <div className="space-y-3">
      {showHeading ? (
        <>
          <h2 className="text-[15px] font-semibold">{orisis ? "Blog" : "Journal"}</h2>
          <p className="text-[13px] text-muted">{orisis ? "Each post needs a title and the text. The section stays hidden until there is a post." : "Posts you publish show on the shop when there is at least one. An empty journal stays hidden."}</p>
        </>
      ) : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {status ? <p className="text-sm text-accent">{status}</p> : null}
      {posts.length ? (
        <ul className="space-y-2">
          {posts.map((post) => (
            <li key={post.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#ece7f2] px-3 py-2">
              <span className="min-w-0 truncate text-[14px]">{post.title}</span>
              <span className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className="text-[13px] font-semibold"
                  onClick={() => {
                    setEditing(post.id);
                    setDraft({
                      title: post.title || "",
                      summary: post.summary_html || "",
                      body: post.body_html || "",
                      image: post.image_src || "",
                    });
                  }}
                >
                  Edit
                </button>
                <button type="button" className="text-[13px] text-danger" onClick={() => void remove(post.id)}>
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted">No posts yet.</p>
      )}
      <Field label="Title">
        <input className={inputClass} value={draft.title} placeholder="Title" onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      </Field>
      {orisis ? null : (
      <Field label="Short summary">
        <textarea className={areaClass} value={draft.summary} placeholder="The line under the title on the homepage." onChange={(event) => setDraft({ ...draft, summary: event.target.value })} />
      </Field>
      )}
      {orisis ? null : (
      <Field label="Cover">
        <ImageUpload label="Cover photo" hint="Shown on the journal card" value={draft.image} kind="banner" onUrl={(url) => setDraft({ ...draft, image: url })} />
      </Field>
      )}
      <Field label={orisis ? "Text" : "Post"}>
        <RichText key={editing || "new"} value={draft.body} onChange={(body) => setDraft({ ...draft, body })} />
      </Field>
      <div className="flex gap-2">
        <Button type="button" onClick={() => void save()}>{editing ? "Update post" : "Publish post"}</Button>
        {editing ? (
          <Button type="button" variant="secondary" onClick={reset}>Cancel</Button>
        ) : null}
      </div>
    </div>
  );
}
