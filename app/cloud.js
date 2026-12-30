// Only on claude.ai: keeps the log in the viewer's private part of the page's database, so it follows the account.
// The phone's copy stays the working one. Each trip is one document; the newer `rev` wins; a deleted trip leaves {gone, rev}.

export async function connect({changed, status}) {
  const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]), id = db && await user?.id();
  if (!id) return status("local");
  const mine = db.collection(`data/users/${id}`);
  let server = null, queue = Promise.resolve(), late = setTimeout(() => status("late"), 10000);
  mine.onSnapshot(snap => {
    if (snap.metadata.fromCache) return;   // may be older than what another device saved
    clearTimeout(late);
    server = new Map(snap.docs.map(d => [d.id, d.data()]));
    status("account");
    changed(server);
  }, () => { clearTimeout(late); server = null; status("local"); });
  return {
    /** Sends what the server does not have yet, one document at a time. `docs` is a list of [id, body with rev]. */
    push(docs) {
      if (!server) return;   // the first answer from the server calls changed(), which pushes
      queue = queue.then(async () => {
        for (const [key, body] of docs) if (server && (server.get(key)?.rev || 0) < body.rev) {
          await mine.doc(key).set(body);
          server?.set(key, body);
        }
        if (server) status("account");
      }).catch(e => { console.warn("log not saved to the account", e.code || e); status("late"); });
    }
  };
}
