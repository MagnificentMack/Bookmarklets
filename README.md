# Bookmarklets

A hub of bookmarklet tools. One bookmark opens a small menu on any page, and the menu loads each tool from this repo through jsDelivr.

## The loader bookmark

Make a bookmark whose address is this (one line). Keys and settings are optional; leave out any you don't use.

```
javascript:(()=>{window.__CHAT_DB='https://YOUR-PROJECT-default-rtdb.firebaseio.com';window.__CHAT_ROOM='your-room';window.__CHAT_NAME='Your name';window.__VAULT='your vault passphrase';var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/MagnificentMack/Bookmarklets@main/hub.js?_='+Date.now();document.head.appendChild(s)})()
```

| Setting | Used by |
| --- | --- |
| `__CHAT_DB` | Chat and the API key vault (your Firebase Realtime Database address) |
| `__CHAT_ROOM`, `__CHAT_NAME` | Chat |
| `__VAULT` | Passphrase that unlocks your saved API keys on every site |
| `__K`, `__OR` | Old single Gemini / OpenRouter keys. They still work, but the API keys tool is better |

## The menu

- Type to search, arrows and Enter to run, or press 1 to 9 to run that row.
- The star pins a tool to the top. The ⋮ button offers a new tab, a bookmark you can drag to your bookmarks bar (for sites that block the hub), or the code to copy.
- The menu appears straight away from the list saved last time, then refreshes. Hovering a tool starts downloading it, so it opens faster.
- Settings (gear): look, sorting, and **Update now**, which fetches the newest version from GitHub.

## Adding or changing a tool

1. Put the file in `tools/`.
2. Add it to `tools.json`:

```json
{
  "name": "My tool",
  "file": "my-tool.js",
  "desc": "One line shown under the name",
  "tags": "words that help search",
  "needs": ["lib/apipool.js"],
  "sites": ["example.com"],
  "v": "1.0", "date": "2026-12-25", "note": "What changed (shows a NEW or UPDATED badge)"
}
```

Only `name` and `file` are required. `needs` loads shared files first, `sites` puts the tool at the top on those websites, and changing `v` shows an UPDATED badge.

Every tool works the same way: running it again closes it, and it keeps its windows inside a shadow root so page styles cannot break it.

## Shared AI library (`lib/apipool.js`)

Used by AI chat, the screenshot tool, the API keys tool and the Krillion game.

- Keeps any number of API keys (Gemini, OpenRouter, Claude, any OpenAI-style service) in an encrypted vault in your database, and moves to the next key when one runs out.
- `APIPool.ask({ messages, system, image, signal, temperature, maxTokens })` sends a request. Each message can carry its own picture (`image`, base64 JPEG). `signal` lets a Stop button cancel it.
- `APIPool.capture({ hide: [element], select: true })` takes a screenshot of the tab. The browser asks which tab or screen to share once; the share is then reused until `APIPool.stopCapture()`. With `select: true` you drag a box around the part you want (Enter = whole screen, Esc = cancel).
- `APIPool.toJpeg(fileOrBlob)` turns a pasted or dropped picture into the same format.

## Firebase

Only the Realtime Database is used, through its REST address (no Firebase SDK, no sign-in, no Firebase hosting).

- `rooms/{room}/messages`, `reads`, `presence`: the chat.
- `vault/{id}`: the encrypted API keys (`blob`) and how much each key has been used today (`state`). The id comes from your passphrase, so only someone with the passphrase can find or read it, and the keys are encrypted in the browser before they are saved.

`chat-database-rules.json` holds the database rules for both. Paste it into Firebase console > Realtime Database > Rules and publish. Without the `vault` part the API keys tool shows "The database refused the vault".

## Tools and shortcuts

| Tool | Shortcuts and tips |
| --- | --- |
| AI chat | 📷 or Alt+S for a screenshot (drag an area, or Enter for the whole screen). Paste or drop pictures. Enter sends, Shift+Enter new line, Esc stops an answer. |
| Chat | Esc hides it in a small button, Up arrow brings back your last message. Messages that say your name are highlighted and beep. |
| API keys | Paste a key and the service is picked for you. Test all checks every key. |
| IFrame | Type an address or words to search in the title bar. Double-click the bar to maximise. |
| Krillion Cheats | Alt+A asks. Pick a preset or type your own question, and tick "Pick an area first" to send only part of the screen. |
| Krillion Game | Uses any key in your vault. |
| Chess | Click or drag pieces. Hint, Undo, play as Black, four levels. Your game is saved. |
| Tic-tac-toe | Keys 1 to 9 play a square, N starts a new round, click the board after a game to play again. |
| Bit Jets | P pauses (it also pauses when you click away), F or double-click the title for a full window. |
| Fireball, Lightning | Click anywhere. Esc or run again to turn off. |
