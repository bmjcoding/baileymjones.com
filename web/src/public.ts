// Display switches for the cockpit's live panes. The values are the PUBLIC object in App.tsx.
//
// Everything they govern is already public on GitHub and Substack; the switches decide what this site shows. Each is enforced
// twice: a source that is switched off is never fetched, and anything it would have filled is not drawn.
//
//   repos           public repositories: the "public code" rows, each repository's record, "last push", and the "repository"
//                   row on a work record. Off also drops Activity lines about the account's own repositories.
//   commitMessages  the first line of a commit message, wherever one would show. Off: only the short hash and date.
//   othersRepos     activity in other people's repositories (pull requests, reviews, comments). Off: left out of Activity.
//   posts           Substack posts: the Writing reader's list and the latest essay on the first screen.
//   hide            repository names to leave out everywhere (case-insensitive).
//
// Activity's count is of the lines it shows, not of everything GitHub returned.
// These switches only affect what the page draws. The relay (api/ and vite.config.ts) still answers for any public repository
// of the account, so hiding a name here does not stop someone requesting it from /api by hand.
export interface Public {
  show: { repos: boolean; commitMessages: boolean; othersRepos: boolean; posts: boolean };
  hide: string[];
}

/** A query string can switch things off for one load, for testing: ?show=-repos,-posts&hide=name,name. It can only take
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
