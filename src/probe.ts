/**
 * Evidence tool: records how a project row and its right-click menu are built in the app's Home pane, so the hooks
 * that add "Add to constellation" and drag-to-pin can target real elements. It changes nothing in the app.
 */
import type { Context } from "@opencode/plugin/gui"

const describe = (el: Element) => {
  const attrs = Array.from(el.attributes)
    .filter((a) => /^(class|id|role|draggable|data-|aria-)/.test(a.name))
    .map((a) => `${a.name}="${a.value.slice(0, 80)}"`)
    .join(" ")

  return `<${el.tagName.toLowerCase()} ${attrs}> ${(el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40)}`
}

const chain = (start: Element) => {
  const lines: string[] = []

  for (let el: Element | null = start, depth = 0; el && depth < 9; el = el.parentElement, depth++)
    lines.push(`${"  ".repeat(depth)}${describe(el)}`)

  return lines.join("\n")
}

const once = <K extends keyof DocumentEventMap>(type: K, ms: number) =>
  new Promise<DocumentEventMap[K] | undefined>((resolve) => {
    const done = (event?: DocumentEventMap[K]) => {
      clearTimeout(timer)
      document.removeEventListener(type, handler, true)
      resolve(event)
    }
    const handler = (event: DocumentEventMap[K]) => done(event)
    const timer = setTimeout(() => done(undefined), ms)

    document.addEventListener(type, handler, true)
  })

const menuReport = () => {
  const menu = Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]')).find((m) => m.offsetParent !== null)

  if (!menu) return "No open menu found."
  const items = Array.from(menu.querySelectorAll('[role^="menuitem"]'))

  return `${describe(menu)}\nitems: ${items.map((i) => (i.textContent ?? "").trim()).join(" | ")}\nfirst item: ${items[0] ? describe(items[0]) : "-"}`
}

export async function captureProjectDom(ctx: Context) {
  ctx.toast.show({ title: ctx.t("probe.step1"), description: ctx.t("probe.step1.hint") })
  const context = await once("contextmenu", 30_000)

  if (!context) return
  const row = chain(context.target as Element)

  await new Promise((resolve) => setTimeout(resolve, 500))
  const menu = menuReport()

  ctx.toast.show({ title: ctx.t("probe.step2"), description: ctx.t("probe.step2.hint") })
  const drag = await once("dragstart", 20_000)
  const dragReport = drag
    ? `dragstart on:\n${chain(drag.target as Element)}\ntypes: ${Array.from(drag.dataTransfer?.types ?? []).join(", ")}`
    : "No drag started."

  const report = `ROW (right-click target, up to the page)\n${row}\n\nMENU\n${menu}\n\nDRAG\n${dragReport}\n`

  try {
    await navigator.clipboard.writeText(report)
    ctx.toast.show({ title: ctx.t("probe.copied") })
  } catch {
    await ctx.dialogs.prompt({ title: ctx.t("probe.copy"), value: report, submit: ctx.t("probe.done") })
  }
}
