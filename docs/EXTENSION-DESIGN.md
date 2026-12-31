# Browser extension design, revision 2

**Status: proposed. No product code reads a page.** This approves no reading of a real page and no publication. Revision 1 was never merged. It proposed five yes or no answers about a page's structure and advised against building them, because they almost never changed the ideas. Ramsey has since said that LiftHarrier works best when it can see the target site. Revision 2 therefore starts from the page's own words, chosen by the person.

## Conclusion

| Step | What it does | Browser permission | State |
|---|---|---|---|
| 1. Copy by hand | The person copies the page's words into named fields and says what is true on the page | None | Built in the unreleased workspace |
| 2. Send selected words | The person selects words on the page, right-clicks and chooses where they belong | `contextMenus`, plus what the chosen layout needs | Proposed. Prototype on made-up pages after review |
| 3. Read a page automatically | An extension finds headlines, buttons and terms by itself | Reading the whole page | Not proposed |

Step 1 already gives the ideas everything that step 2 would. Step 2 only saves switching and pasting. It should be built if practitioners say that copying is what slows them down, or if Ramsey wants LiftHarrier to sit next to the page.

Step 3 has to read everything to find a few lines. That includes names, prices, account details and anything else on a signed-in page.

## Step 2: how it works

1. The person starts LiftHarrier from the extension's button. The window says what it does and doesn't receive.
2. On the page, the person selects words, opens the browser's own right-click menu, or the same menu with the keyboard, and picks a place such as "Main headline".
3. The browser hands over [the selected text](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/menus/OnClickData). LiftHarrier runs no script in the page and can't ask for anything else.
4. The words appear in the same field as in step 1. The person can edit or delete them. Only then can ideas use them.
5. The rest is the existing workspace: same checks, same ideas, same files.

Words are untrusted text. They are shown as text, never as markup, and the AI chat prompt marks them as information and not as instructions.

### Refused

| Case | Result |
|---|---|
| Selection inside a form field or other editable part | Refused. It can hold what a visitor typed |
| Selection in a frame | Refused in the first version |
| Origin that isn't in the fixed list. For the prototype, only made-up names ending in `.test` | Refused |
| Text longer than the field allows | Refused with the limit. Never cut, because half a sentence can say something else |
| Email address, link, long number, key or hidden characters | Refused by the same check as typed text |
| Words from another address than the first ones | Refused. The person can start again with the new page |

In each case the browser has already given the text to the extension. The extension drops it at once and shows only the reason.

### Page binding

Each selection arrives with the page's address. The first one sets the page for the session, and every later one must match it. The address stays in memory, is only compared, and never reaches a field, file, log or prompt. The window shows the site's name, so the person knows which page the words belong to.

The whole address counts, including the parts after `?` and `#`. It is never shortened or tidied, because that could join two different pages.

There is no later read, so a page change can't cause a wrong one. Words that were already chosen stay visible, marked as taken from the earlier page. They can't be used for new ideas or prompts until the person starts a new session and reviews them again. Closing the window ends the session and drops the address.

### Permissions

| Item | Decision |
|---|---|
| `contextMenus` | Yes. Chrome's [permission list](https://developer.chrome.com/docs/extensions/reference/permissions-list) shows no warning for it |
| `sidePanel` | Only if that layout is chosen |
| `activeTab`, `scripting` | No for LiftHarrier. They are needed only for the fallback below |
| Site access, fixed content scripts, `tabs`, `webNavigation`, `storage`, `cookies`, `webRequest`, `debugger`, clipboard, downloads, `identity`, native messaging | No |
| Messages from pages or other extensions, remote code, analytics, error reports | None |
| Extension pages | Own scripts and styles only, connections set to none |

The browser starts the extension's small background script when the menu item is used. It passes the text to the open window and keeps nothing. If no window is open, it drops the text.

**Fallback.** If the menu proves unusable, a "Use selected words" button can read the current selection with `activeTab` and `scripting`. That runs a script in the page, so the shared session rules below apply in full.

## What was measured

A [throwaway probe](evidence/selection-probe.mjs) read selections on a made-up local page in Chromium 159 ([result](evidence/selection-probe-result.json)). It tests the fallback's way of reading, not the menu, because an automated browser can't open the menu.

| Question | Result |
|---|---|
| Can a hostile page change the text that the extension reads? | Not by replacing the page's own functions. The page can still show false words |
| Does the page notice? | It can notice the person selecting text, as always. It didn't notice the read |
| Is hidden text included? | Text with `display:none` isn't. **Transparent and off-screen text is**, so the person must see the words before they are used |
| Does selecting the whole page include field values, frames or closed components? | No |
| Does selecting inside a text field include its value? | **Yes**, so editable places must be refused. A password field gave dots only |
| Does the selection survive `history.pushState`? | Yes, so the address must be compared |

## Shared with SignalHarrier

Both tools share the rules and tests for a script that reads a page: one click starts it, one tab, one document, the address is compared again before the read and before use, everything ends on a page change, tab switch, error or after five minutes, and pages with password or card fields are refused. `pushState` keeps the same document ID, as SignalHarrier's own probe found, so the ID alone is never enough.

What each tool may receive stays separate. LiftHarrier gets selected words. SignalHarrier gets fixed codes for named signals. The two are never joined in one permission or session.

## Threats and controls

| Threat | Control | What remains |
|---|---|---|
| Someone selects private data | Shown before use, automatic check, warning beside the fields | The check misses names and most other private details |
| Words on the page give orders to an AI | Marked as information in the prompt, shown to the person in full, answers checked on return | A model may still follow them |
| Hidden words are selected too | The person sees and edits the exact text | A person may not look |
| Client wording leaves the browser | No connections. Only the person can save a file or copy the prompt | Files and prompts hold these words, and the page says so |
| The extension grows | Closed permission list, a source test that bans page scripts | Every release needs review |
| People take it for an audit | Tickets say that LiftHarrier has not seen the page and that the author confirmed each statement | Needs testing with people |

## Tests before a prototype is accepted

- **Menu, by hand and with the keyboard:** normal text, several lines, a very long selection, right-to-left text, text in a field, a frame and a closed component.
- **Privacy:** marker words in fields, cookies, storage, the address and unselected text never appear in a field, file, message or log. No request leaves the browser.
- **Page changes:** reload, other page, `pushState`, back and forward between two selections.
- **Same result:** selected words give the same ideas as the same words typed by hand.
- **Access:** keyboard, screen reader, zoom and narrow width.

The menu's real behavior has to be tested on made-up pages before a prototype is approved: what the browser hands over with a selection, whether fields and frames are recognized every time, and what arrives after an address change. The browser may pass on text or extra details before LiftHarrier can refuse them.

Not verified yet: whether the browser cuts long selections, how line breaks arrive, whether the menu works in every place where text can be selected, and Firefox and Safari.

## Review so far

The independent review of December 30, 2026 prefers selected words only, with the menu first, and asked for the stricter address and page-change rules above. It accepts no extension code. Ramsey decides how LiftHarrier sits next to the page, from rendered options. Reading any real page and publishing an extension need separate approval.
