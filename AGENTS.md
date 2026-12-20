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

- Student and school data is read and written in the browser through the generated Cloud client with row-level security (signed-in staff only); queries run only once a session exists. Why: no privileged work is needed, and it keeps data access in one place (`src/lib/students-data.ts`).
- Pure record rules (validation, Excel row mapping, Marathi dates) live in `src/lib/students.ts` and `src/lib/marathi.ts` and are covered by `src/test/school-rules.test.ts`. Why: they must stay testable without a database.
- Certificates print through `PrintableSheet`, which portals a copy into `.print-root`; print CSS hides everything else. Why: the sidebar layout must never reach the printed A4 page.
- A certificate's QR code opens the public `/verify/$token` page, which reads a snapshot saved in `issued_certificates` at print time through the `verify_certificate` function (one row by its secret id, open to signed-out visitors). Why: outsiders must never be able to list students or read the register itself.
- Student photos are files in the private `student-photos` storage bucket, with only the path on the student record, and are saved outside `StudentInput`. Why: lists and Excel backups stay small and an import can never wipe a photo.
