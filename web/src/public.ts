// What the cockpit's live panes may publish about him. The settings themselves are the PUBLIC object at the top of App.tsx.
//
// Everything they govern is already public on GitHub and Substack. The question is what he wants on his own home page. Each switch
// is honoured twice: a source that is switched off is never asked for, and anything it would have filled is not drawn.
//
//   repos           his public repositories: the "public code" rows in Contents, the record a repository opens (languages, dates,
//                   licence, last commits), "last push" on Now, and the "repository" row on Blacksand and Basalt. Off, Activity
//                   also leaves out what he did in his own repositories, since each line names one.
//   commitMessages  the first line of a commit message, wherever one would show: beside a push in Activity, in a repository's
//                   last commits, and under "last push" on Now. Off: the short hash and the date are shown and no words.
//   othersRepos     activity in repositories that are not his (a pull request, review or comment on someone else's project).
//                   Off: those lines are left out of Activity and out of its count.
//   posts           his Substack posts: the list in the Writing reader, and "last post" on Now.
//   hide            repository names to leave out everywhere: the list, their records, and any Activity line about them.
//                   Case does not matter.
//
// With a switch off or a name hidden, Activity's count is of the lines it shows, not of everything GitHub returned.
// The relay (dev.mjs) keeps its own list and still answers for anything on it. Hiding a repository here keeps it off the page; to
// stop the relay serving it to someone who asks by hand, take it off the relay's list too.
export interface Public {
  show: { repos: boolean; commitMessages: boolean; othersRepos: boolean; posts: boolean };
  hide: string[];
}

/** For a test, or the owner trying a setting, one load can switch things off: ?show=-repos,-posts&hide=name,name. It can only take
 *  away, never add, and nothing is stored. */
export function resolvePublic(base: Public, search: string): Public {
  const p = new URLSearchParams(search);
  const show = { ...base.show };
  for (const bit of (p.get("show") ?? "").split(",")) {
    const key = bit.replace(/^-/, "") as keyof Public["show"];
    if (bit.startsWith("-") && key in show) show[key] = false;
  }
  const hide = [...base.hide, ...(p.get("hide") ?? "").split(",")].map((s) => s.trim().toLowerCase()).filter(Boolean);
  return { show, hide };
}
