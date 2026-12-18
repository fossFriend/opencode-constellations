/** Pinned projects: how a session maps to its project, and how all of a project's sessions are fetched. */
import type { SessionInfo } from "@opencode/client/promise"
import type { ServerRef } from "@opencode/plugin/gui"

const PAGE_SIZE = 100
const MAX_PAGES = 10
/** Folders outside a repository share this project id, so the folder itself tells them apart. */
const GLOBAL_PROJECT = "global"
const DIR_PREFIX = "dir:"

export function projectKey(server: string, projectID: string | undefined, directory: string) {
  const id = projectID && projectID !== GLOBAL_PROJECT ? projectID : DIR_PREFIX + directory
  return `${server}\n${id}`
}

export async function fetchProjectSessions(ref: ServerRef, key: string) {
  const id = key.slice(key.indexOf("\n") + 1)
  const scope = id.startsWith(DIR_PREFIX) ? { directory: id.slice(DIR_PREFIX.length) } : { project: id }
  const found: SessionInfo[] = []
  let cursor: string | undefined

  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await ref.client.session.list(
      cursor ? { cursor } : { ...scope, limit: PAGE_SIZE, order: "desc", parentID: null, archived: false },
    )
    found.push(...result.data)
    cursor = (result as { cursor?: { next?: string | null } }).cursor?.next ?? undefined
    if (!cursor) break
  }
  return found
}
