<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Sentence-building and dialogue-ordering rules (splitting, choices, answer check, teacher input cleanup) live in `src/lib/sentence-builder.ts` as pure functions with tests in `src/test/`; UI never re-implements them. Why: one tested source for what counts as a correct answer.
- Word choices are generated in event handlers, never during render. Why: random order during SSR causes hydration mismatches.
- Built-in grade sentences are a fixed set in `src/lib/general-sentences.ts`, grouped by sentence frame; teacher-entered units and sentences live in the database. Why: only teacher content grows.
- Units/sentences/dialogues are public-read; every write goes through a server function in `src/lib/teacher.functions.ts` that calls `requireTeacher()` (encrypted session cookie set after the shared `TEACHER_PASSWORD` check) before using the service-role client. Why: no accounts, so the session check is the only write guard.
- The selected grade is URL search state (`grade`, parsed by `parseGradeSearch`). Why: shareable links and no hydration issues.

- Dialogue problems store ordered line snapshots (speaker, English, Korean) on the unit, not references to editable sentences. Why: teachers can add lines and later sentence edits must not silently change a dialogue answer.
