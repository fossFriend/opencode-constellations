// The Home pane hooks, on markup shaped like a capture of the real pane. Run: node --import tsx test/home.test.mjs
import { JSDOM } from "jsdom"
import { installHomeHooks } from "../src/home.ts"

let failed = 0
const check = (ok, name) => {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}`)
  if (!ok) failed++
}
const tick = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms))

const dom = new JSDOM(
  `<body><div data-home-row><button data-component="home-project-row"><span data-slot="home-row-label"> Spaces </span></button></div>
   <div data-home-row><button data-component="home-project-row"><span data-slot="home-row-label">Ghost</span></button></div></body>`,
  { pretendToBeVisual: true },
)
const { document, window } = dom.window
const log = { pins: [], unpins: [], news: [], drags: [], ends: 0, pinned: undefined }
const spaces = { key: "local\nP1", name: "Spaces" }

const stop = installHomeHooks(document, {
  resolve: (label) => (label === "Spaces" ? spaces : undefined),
  sections: () => [{ id: "s1", name: "Rust" }, { id: "s2", name: "Dotnet" }],
  pinnedIn: () => log.pinned,
  pin: (target, id) => log.pins.push([target.key, id]),
  unpin: (target) => log.unpins.push(target.key),
  pinInNew: (target) => log.news.push(target.key),
  dragStart: (target) => log.drags.push(target.key),
  dragEnd: () => log.ends++,
  labels: { heading: "Add to constellation", remove: "Remove", create: "New constellation…" },
})

const rows = [...document.querySelectorAll("[data-home-row]")]
check(rows.every((row) => row.getAttribute("draggable") === "true"), "every project row becomes draggable")

const types = {}
const drag = (row) => {
  const event = new window.Event("dragstart", { bubbles: true, cancelable: true })
  event.dataTransfer = { setData: (type, value) => (types[type] = value), effectAllowed: "" }
  row.querySelector("span").dispatchEvent(event)
}
drag(rows[1])
check(log.drags.length === 0, "a project the app does not list does not start a drag")
drag(rows[0])
check(log.drags[0] === "local\nP1" && types["application/x-opencode-sidebar-tree-project"] === "local\nP1", "dragging a listed row starts a project drag")
document.dispatchEvent(new window.Event("dragend", { bubbles: true }))
check(log.ends === 1, "the end of the drag is reported")

const openMenu = () => {
  const menu = document.createElement("div")
  menu.setAttribute("role", "menu")
  menu.setAttribute("data-component", "menu-v2-content")
  menu.innerHTML = ["New session", "Edit project", "Close"]
    .map((text, at) => `<div role="menuitem" id="i${at}" data-key="k${at}" data-component="menu-v2-item"><svg><use href="#x"/></svg><span>${text}</span></div>`)
    .join("")
  document.body.appendChild(menu)
  return menu
}
const escapes = []
document.addEventListener("keydown", (event) => event.key === "Escape" && escapes.push(1), true)

rows[0].querySelector("span").dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true }))
let menu = openMenu()
await tick()
let texts = [...menu.querySelectorAll("[role=menuitem], [data-ocsb-menu-heading]")].map((n) => n.textContent.trim())
check(JSON.stringify(texts) === JSON.stringify(["New session", "Edit project", "Add to constellation", "Rust", "Dotnet", "New constellation…", "Close"]), "the project menu gains the constellations before its last item")
check(menu.querySelectorAll("[data-ocsb-menu-item] svg").length === 0 && !menu.querySelector("[data-ocsb-menu-item][id]"), "added items carry no icon and no duplicated ids")

menu.querySelectorAll("[data-ocsb-menu-item]")[1].click()
check(JSON.stringify(log.pins) === '[["local\\nP1","s2"]]' && escapes.length === 1, "choosing a constellation pins the project and closes the menu")
menu.remove()

log.pinned = "s1"
rows[0].querySelector("span").dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true }))
menu = openMenu()
await tick()
texts = [...menu.querySelectorAll("[data-ocsb-menu-item]")].map((n) => n.textContent.trim())
check(texts[0] === "✓ Rust" && texts.includes("Remove"), "the pinned constellation is checked and Remove is offered")
menu.remove()

// A menu that opens without a project row right-click is left alone.
rows[0].querySelector("span").dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true }))
document.body.querySelector("[data-home-row]").remove()
await tick(1_600)
menu = openMenu()
await tick()
check(!menu.querySelector("[data-ocsb-menu-item]"), "a menu opened long after the right-click is not extended")

stop()
check(!document.querySelector("[data-home-row][draggable]"), "removing the plugin removes the hooks")
if (failed) {
  console.log("\nFAILED")
  process.exit(1)
}
