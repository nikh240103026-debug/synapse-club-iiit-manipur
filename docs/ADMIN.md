# Admin panel

`/admin` is where the team manages students, messages, the calendar, attendance, website content and access.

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
| Editor | Also messages, the calendar, attendance, events and website content. |
| Admin | Also edits, suspends and deletes students, gives access, and reads the log. |
| Owner | Everything, always. |

To add people, use **Add to team** beside a name under **Students**, or tick several and add them together. You can also use **Add someone** under **Team and access**, which takes an email for someone who has not signed in yet. If a student's name matches the core team on the public Team page, their designation is filled in. Check that it is the same person before you save.

The boxes under a level can be changed for each person. Nobody below owner can act on someone at their own level or above, or give access they do not have. There is always at least one owner.

## Attendance

1. After a class, open **Attendance** and choose it. Classes come from the calendar and can be marked from the day they are held.
2. Tick everyone who came and press **Save attendance**. Anyone left unticked is absent. Open the class again to correct it.
3. **Export** saves the full register as a spreadsheet file.

- Only students who have signed in on the site are on the list. If someone is missing, ask them to sign in at `/profile`, then press **Refresh list**. Your ticks are kept.
- A class held before a student joined does not count against them. You can still tick them if they were there.
- Students see their own record on their profile and on the calendar. It is never public and does not change their profile strength.
- A register belongs to the class's date. If you change the date of a class that is already marked, its register stays on the old date: clear it there and mark the class again.
- Existing editors and admins do not get this by themselves. An owner ticks **Mark attendance** for them under **Team and access**.

## Events

Events are workshops, hackathons and talks that students register for. Regular classes stay in the calendar.

1. Open **Events**, press **Add event** and fill it in. It starts as a draft that only the team can see.
2. Set the status to **Published** when it is ready. It appears on `/events`, and on the home page while registration is open. **Copy link** gives an address to share.
3. The event's page lists everyone registered. **Export** saves the list as a spreadsheet file, and **Message everyone** writes to them on the site.

- Students need a college account to register. They can cancel until the event starts, which frees the seat.
- For a team event, tick **Ask for a team name**. Each member registers separately with the same name.
- An event students have registered for cannot go back to a draft. Set it to **Cancelled** instead, and message them: a cancellation is shown on the site but not sent.
- A team event also gets a **team finder** on its page until registration closes. Signed-in students post what they need, and a reply shares the sender's college email with the author. If you run events, you can remove any post there.
- Deleting an event also deletes its list. Export it first if you need it.
- Visitors see how many seats are left, never who registered.
- Existing editors and admins do not get this by themselves. An owner ticks **Run events** for them under **Team and access**.

## Showcase

Finished student projects on `/showcase`, and on the home page once there is one.

1. A student sends a project from their profile. It waits under **Showcase**, and the overview shows how many are waiting.
2. Open it, try its links, correct the text if needed and add a picture. Tick **Team pick** to show it first.
3. Approve it, or decline it with a reply. The student gets the decision as a message on the site.

- Anyone with **Change website content** can do this.
- If a student changes an approved project, it leaves the showcase until it is approved again.
- **Add project** adds one for someone without an account, such as an alumnus. Ask them first.
- A project goes when its student deletes their account, and is hidden while they are suspended.

## Good to know

- The database checks access on every request. The browser only hides what someone cannot use.
- Access is tied to the college email and needs a Google sign-in with that address.
- Suspending signs a student out and blocks their account, but deletes nothing. A deleted student can sign up again.
- The team can hide a public profile. Only the student can make a profile public.
- Messages appear on the student's profile page. No email is sent.
- Pages opened by signed-in students are kept for 180 days. Visitors without an account are not recorded. The privacy page says this, so change it if you change what is recorded.
- Published content takes effect the next time someone opens the site. The last 50 versions of each part are kept, and the panel lists the latest 20.
- Photos on `/gallery` come from **Website**, then **Event pages**: add them to an event's **Photos**, several at once if you like. Large photos are made smaller as they upload.
- Uploads go to the public `site` bucket in Supabase Storage: JPG, PNG, WebP or PDF, up to 10 MB. Anyone with the link can open them.
- The activity log cannot be changed from the panel. Someone with access to the Supabase project can still change it.

## Changing the rules

Access names are listed in `private.all_access` in `supabase/schema.sql` and in `ACCESS` in `src/lib/admin.js`. Keep them the same.
