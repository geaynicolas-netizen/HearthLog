# Hearthlog

A shared household database and dashboard (object types, classes and properties, like a small M-Files).

## Run it on Supabase

1. In Supabase, SQL Editor: run `supabase/schema.sql`, then `supabase/docs.sql`.
2. In Supabase, Authentication, URL Configuration: set **Site URL** to the address where Hearthlog is hosted (for example the GitHub Pages address) and add it under **Redirect URLs**.
3. Open `index.html` from that address. The first person to create an account becomes admin. Everyone after that waits until an admin gives them a role in Settings, Access.
4. To bring data over from the claude.ai version: there, Settings, Backup, **Export**. Here, Settings, Backup, **Import an export file**.

Google Calendar, Google Drive and the Claude features only work in the claude.ai version for now.
