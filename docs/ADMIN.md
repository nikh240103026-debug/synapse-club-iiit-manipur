# Admin panel

`/admin` is where the team manages students, messages, the calendar, website content and access.

## Turn it on

1. In Supabase, open **SQL Editor**, paste all of `supabase/schema.sql` and run it. It is safe to run again and keeps existing data. Supabase may warn about destructive statements, because the script replaces functions and one storage policy.
2. Deploy the site.
3. Sign in at `/profile` with the owner's college account. The designation appears on the profile with a button that opens the panel.

The first owner is set near the start of the admin section in `schema.sql`. That line only acts while there is no owner.

## Levels

| Level | What it is for |
| --- | --- |
| Designation only | A title on the person's profile. They cannot open the panel. |
| Viewer | Sees students and their activity. |
| Editor | Also messages, the calendar and website content. |
| Admin | Also edits, suspends and deletes students, gives access, and reads the log. |
| Owner | Everything, always. |

The boxes under a level can be changed for each person. Nobody below owner can act on someone at their own level or above, or give access they do not have. There is always at least one owner.

## Good to know

- The database checks access on every request. The browser only hides what someone cannot use.
- Access is tied to the college email and needs a Google sign-in with that address.
- Suspending signs a student out and blocks their account, but deletes nothing. A deleted student can sign up again.
- The team can hide a public profile. Only the student can make a profile public.
- Messages appear on the student's profile page. No email is sent.
- Pages opened by signed-in students are kept for 180 days. Visitors without an account are not recorded. The privacy page says this, so change it if you change what is recorded.
- Published content takes effect the next time someone opens the site. The last 50 versions of each part are kept, and the panel lists the latest 20.
- Uploads go to the public `site` bucket in Supabase Storage: JPG, PNG, WebP or PDF, up to 10 MB. Anyone with the link can open them.
- The activity log cannot be changed from the panel. Someone with access to the Supabase project can still change it.

## Changing the rules

Access names are listed in `private.all_access` in `supabase/schema.sql` and in `ACCESS` in `src/lib/admin.js`. Keep them the same.
