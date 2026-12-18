/**
 * Hooks for the project rows of the app's Home pane, which sit outside the sidebar: a row becomes draggable onto a
 * constellation, and its right-click menu gains "Add to constellation" entries. Plain DOM, no Solid and no app imports,
 * so jsdom tests drive it. Selectors come from a capture of the real Home pane.
 */
export const ROW = "[data-home-row]"
const LABEL = '[data-slot="home-row-label"]'
const MENU = '[role="menu"][data-component="menu-v2-content"]'
const ITEM = '[role="menuitem"]'
const MENU_WINDOW_MS = 1_500

export type Target = { key: string; name: string }

export type HomeHooks = {
  /** The project a row shows, from its label; undefined when it is not one the app lists. */
  resolve(label: string): Target | undefined
  sections(): { id: string; name: string }[]
  /** The constellation a project is pinned in. */
  pinnedIn(key: string): string | undefined
  pin(target: Target, sectionID: string): void
  unpin(target: Target): void
  /** Asks for a name, creates the constellation and pins the project into it. */
  pinInNew(target: Target): void
  dragStart(target: Target): void
  dragEnd(): void
  labels: { heading: string; remove: string; create: string }
}

export const PROJECT_DRAG_TYPE = "application/x-opencode-sidebar-tree-project"

export function installHomeHooks(doc: Document, hooks: HomeHooks) {
  const view = doc.defaultView!
  let lastRow: { target: Target; at: number } | undefined

  const targetOf = (node: EventTarget | null) => {
    const row = node instanceof view.Element ? node.closest<HTMLElement>(ROW) : null
    const label = row?.querySelector(LABEL)?.textContent?.trim()

    return row && label ? { row, target: hooks.resolve(label) } : undefined
  }

  // A row is not draggable in the app; mark it so, as rows appear and change.
  let frame = 0
  const mark = () => {
    frame = 0
    doc.querySelectorAll<HTMLElement>(ROW).forEach((row) => {
      if (row.getAttribute("draggable") !== "true") row.setAttribute("draggable", "true")
    })
  }
  const schedule = () => {
    if (!frame) frame = view.requestAnimationFrame(mark)
  }

  const onDragStart = (event: DragEvent) => {
    const hit = targetOf(event.target)

    if (!hit?.target) return
    event.dataTransfer?.setData(PROJECT_DRAG_TYPE, hit.target.key)
    event.dataTransfer?.setData("text/plain", hit.target.name)

    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move"
    hooks.dragStart(hit.target)
  }

  const onContextMenu = (event: MouseEvent) => {
    const hit = targetOf(event.target)

    lastRow = hit?.target ? { target: hit.target, at: Date.now() } : undefined
  }

  const close = (menu: Element) =>
    menu.dispatchEvent(new view.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))

  const extend = (menu: HTMLElement, target: Target) => {
    const items = Array.from(menu.querySelectorAll<HTMLElement>(ITEM))
    const last = items[items.length - 1]

    if (!last || menu.hasAttribute("data-ocsb-extended")) return
    menu.setAttribute("data-ocsb-extended", "")

    const made: HTMLElement[] = []
    const separator = menu.querySelector<HTMLElement>('[role="separator"]')?.cloneNode(true) as HTMLElement | undefined

    const row = (text: string, checked: boolean, run: () => void) => {
      const item = last.cloneNode(true) as HTMLElement

      item.removeAttribute("id")
      item.removeAttribute("data-key")
      item.removeAttribute("data-highlighted")
      item.setAttribute("data-ocsb-menu-item", "")
      item.setAttribute("tabindex", "-1")
      item.setAttribute("aria-checked", String(checked))
      item.querySelectorAll("svg, use").forEach((icon) => icon.remove())
      const leaf = Array.from(item.querySelectorAll<HTMLElement>("*")).filter((node) => !node.children.length).pop()

      ;(leaf ?? item).textContent = checked ? `✓ ${text}` : text
      item.addEventListener("click", (click) => {
        click.stopPropagation()
        run()
        close(menu)
      })
      made.push(item)
    }

    const current = hooks.pinnedIn(target.key)

    hooks.sections().forEach((section) => row(section.name, section.id === current, () => hooks.pin(target, section.id)))
    row(hooks.labels.create, false, () => hooks.pinInNew(target))

    if (current) row(hooks.labels.remove, false, () => hooks.unpin(target))

    const heading = last.cloneNode(true) as HTMLElement

    heading.removeAttribute("id")
    heading.removeAttribute("data-key")
    heading.setAttribute("role", "presentation")
    heading.setAttribute("data-ocsb-menu-heading", "")
    heading.querySelectorAll("svg, use").forEach((icon) => icon.remove())
    const leaf = Array.from(heading.querySelectorAll<HTMLElement>("*")).filter((node) => !node.children.length).pop()

    ;(leaf ?? heading).textContent = hooks.labels.heading

    const parent = last.parentElement!
    const at = last

    if (separator) parent.insertBefore(separator.cloneNode(true), at)
    parent.insertBefore(heading, at)
    made.forEach((item) => parent.insertBefore(item, at))
  }

  const observer = new view.MutationObserver((records) => {
    schedule()

    if (!lastRow || Date.now() - lastRow.at > MENU_WINDOW_MS) return

    for (const record of records)
      record.addedNodes.forEach((node) => {
        if (!(node instanceof view.HTMLElement) || !lastRow) return
        const menu = node.matches(MENU) ? node : node.querySelector<HTMLElement>(MENU)

        if (menu) extend(menu, lastRow.target)
      })
  })

  doc.addEventListener("dragstart", onDragStart, true)
  doc.addEventListener("dragend", hooks.dragEnd, true)
  doc.addEventListener("contextmenu", onContextMenu, true)
  observer.observe(doc.body, { childList: true, subtree: true })
  mark()

  return () => {
    observer.disconnect()
    doc.removeEventListener("dragstart", onDragStart, true)
    doc.removeEventListener("dragend", hooks.dragEnd, true)
    doc.removeEventListener("contextmenu", onContextMenu, true)
    doc.querySelectorAll(ROW).forEach((row) => row.removeAttribute("draggable"))
    doc.querySelectorAll("[data-ocsb-menu-item], [data-ocsb-menu-heading]").forEach((node) => node.remove())
  }
}
