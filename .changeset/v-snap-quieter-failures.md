---
'v-snap': patch
---

**After a browser upgrade, an ordinary failure no longer mentions browsers.** An image that the upgrade didn't change keeps its reference, which still names the older browser. So if you changed that view later, the failure's message suggested that the browser might be the cause. Now v-snap asks git whether the upgrade checked the reference, and mentions browsers only if it may not have, such as after you merge an older branch.

If git can't say, as in a CI checkout without the history, the message says that your code is the likely cause. Without a git repository, it no longer suggests `npx v-snap upgrade-browser`, which needs one.
