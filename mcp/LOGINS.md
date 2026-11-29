# Logins without showing secrets

**The agent asks, Helm fills, the agent only sees dots.**

## Who is trusted

- **The person** owns the passwords and approves each use.
- **The agent** is an LLM that might be steered by a malicious page (prompt injection). It must never learn a password, and it must not be able to send one somewhere else.
- **The Helm MCP server** is trusted local code. It holds a password in memory only long enough to type it, then keeps a copy only to scrub it from outputs until the page moves on.
- **Pages are untrusted**, except that the site a login belongs to already knows its own password.

## What works today

1. **The person adds a login** in a terminal. The agent has no tool for this.

   ```bash
   helm-mcp logins add github.com tanishq        # asks for the password; nothing is echoed
   helm-mcp logins add-totp github.com tanishq   # optional: the authenticator secret or otpauth:// link
   helm-mcp logins list
   helm-mcp logins remove github.com tanishq
   ```

   The password goes to the macOS Keychain (generic password, service "Helm MCP"), passed to `security -i` on stdin so it never appears in a process list. A small index of site and username pairs (no secrets) is kept in `~/Library/Application Support/Helm MCP/logins.json`, so the agent can see which logins exist.

2. **The agent lists logins:** `logins action=list` returns sites and usernames only.

3. **The agent asks for a sign-in:** `logins action=fill` on the site's login page. The server:
   1. refuses unless the page is https (or http on this machine);
   2. refuses if the agent could be watching the page: it ran JavaScript in this document, or init scripts or request routes are active. The agent then has to remove them and reload;
   3. finds the username and password fields in a fresh isolated world with a random name, which agent code can't reach;
   4. picks the vault entry whose site matches the tab's **real** host (exactly, or as a parent domain). The `site` argument can only narrow the choice, never send a login to another host;
   5. shows a macOS dialog naming the page's origin: "An AI agent wants to sign in to https://github.com as tanishq. Allow / Deny". It times out to Deny after 60 s. This stands in for Helm's Ember "needs you" sheet;
   6. reads the password from the Keychain (macOS may ask once whether `security` may read it);
   7. fills the username normally, then focuses the password field and types the password with `Input.insertText`;
   8. arms **secret mode** for that document.

4. **Secret mode lasts until that tab's main frame moves to another document** (normally the form submit). It is keyed by the document, so it survives reconnects and comes back if the page is restored from the back/forward cache. While it's on, in every tab, because code in one tab can reach another:
   - **Blocked:** `evaluate` (pages and extension workers), `storage`, `init_scripts`, `network_route`, `webmcp call`, `sessions save` with storage, and reading request bodies. Each says why and what to do.
   - **Selectors:** value-attribute selectors (`[value^=…]`) are blocked. `text=` never matches password values.
   - **Screenshots and PDFs:** they work, but are refused if the field stopped being a password field (a "show password" toggle).

   Separately, and for the rest of the server's life, every text the server returns passes through a scrubber. That covers results and errors, snapshots, find, page text and Markdown, console logs, network lists and bodies, WebMCP output and titles. The scrubber replaces the password, and its URL-encoded, form-encoded, JSON-escaped, base64 and HTML-escaped forms, with dots. Snapshots, page text and request bodies are scrubbed *before* any truncation, so a cut can't leave half a password. Chromium's accessibility tree already shows password fields as dots.
   - `logins action=status` says whether a tab holds a filled password.

The agent then clicks "Sign in". The page navigates and the blocks lift.

5. **Or let Helm finish the sign-in:** `logins fill {submit: true}` works through the whole flow.
   - **Two-page sign-ins** (Google, Microsoft, Apple): it types the username, clicks Next, waits for the password page, and fills that.
   - **Signing in:** it presses Sign in.
   - **2FA codes:** if the site then asks for a code and a 2FA secret is saved for that login, Helm computes the code (RFC 6238) and types it. The secret never leaves the Keychain and the server; the code is scrubbed from output like a password.
   - **Steps only you can do:** for a phone tap, a passkey, a security key or an emailed code, it hands off to you. It shows a banner and a notification, waits, and goes on when the page moves past the step (or you click Done). `handoff: false` returns instead, so the agent can decide.

   A second step is only recognised from a code field or wording like "Verify it's you", "Check your phone" or "Enter the code". Pages that merely mention 2FA don't count.

`npm test` covers all of this ("logins: vault fill without revealing the password"), with a throwaway keychain and approval turned off:

- a two-page sign-in that ends in a 2FA code typed from the vault;
- a sign-in that waits for "Tap Yes on your phone", handed to the person;
- no fill on another host, even when `site` names the right one;
- no fill after the agent ran code on the page;
- evaluate is blocked on the login tab and on other tabs;
- storage and value selectors are blocked;
- no password in snapshots or text;
- after sign-in, the POST body in the network log shows dots.

## Helm's own password manager

Helium force-disables Chromium's password manager (`disable-password-manager.patch`: a policy handler pins `credentials_enable_service` to false). If Helm ever turns it back on, `logins` also offers those logins: `list` reads them through `passwordsPrivate` (usernames only), and `fill` clicks the field, picks the suggestion with the keyboard, and arms secret mode the same way.

## Google

See the README's "Google sign-in" section. In short: reuse a profile that's already signed in, or let the person sign in once through `handoff`. Google binds sessions to the profile, so copying Google cookies elsewhere doesn't work.

## Known gaps

- **The site's own JavaScript can read the field.** That's unavoidable and fine, because the login belongs to that site. An XSS hole on the site is out of scope.
- **Popups:** a page's popup attaches right after it's created, so its first requests can miss "all tabs" routes. That doesn't matter for logins, since fill refuses while any routes exist.
- **Encodings:** the scrubber knows the common encodings, not every possible transformation of the password. That's why code-running tools are blocked outright instead of relying on scrubbing.
- **Other CDP clients:** the protection lives in this server's tools. An agent that also has a raw CDP client could read the field. That's what the native half is for.

## The native half

See NATIVE-REQUESTS.md, item 5.

- `helmPrivate.fillCredentialForAgent({ tabId, site, username })` shows the **Ember** sheet in the tab (Allow once / Always for this site / Deny) and fills through the browser's autofill driver, so the server never handles the password at all.
- A DevTools session filter in the browser scrubs agent-filled secrets from everything sent to agent CDP sessions (`Runtime` results, DOM values, `Network` post data, console). That covers every client, not just this server.
- Agent sessions are identified by the "Let AI agents control Helm" token (NATIVE-REQUESTS.md, item 2).
