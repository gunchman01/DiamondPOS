import type {BootInfo} from '../../../shared/types'
import {SERVER_PORT} from '../../../shared/constants'

export interface HelpSection {
  id: string
  title: string
  body: string
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** The Store Server's address(es) as seen from this computer */
export function serverAddresses(boot?: BootInfo): string[] {
  if (!boot) return []
  if (boot.config.mode === 'server') return boot.lanAddresses
  try {
    const host = new URL(boot.config.serverUrl).hostname
    return host ? [host] : []
  } catch {
    return []
  }
}

/** Replace {server_ip}, {server_ips}, {kiosk_url}, {kiosk_urls} and {port} with this store's values */
export function fillPlaceholders(md: string, boot?: BootInfo): string {
  const ips = serverAddresses(boot)
  const ip = ips[0] ?? '192.168.1.20'
  const url = (h: string) => `http://${h}:${SERVER_PORT}/kiosk`
  return md
    .replace(/\{server_ips\}/g, ips.length ? ips.join(' or ') : `${ip} (example: see Settings → This Computer)`)
    .replace(/\{server_ip\}/g, ip)
    .replace(/\{kiosk_urls\}/g, (ips.length ? ips : [ip]).map(url).join(' or '))
    .replace(/\{kiosk_url\}/g, url(ip))
    .replace(/\{port\}/g, String(SERVER_PORT))
}

/** Split the manual into its "## " sections (the "# " title line is dropped) */
export function helpSections(md: string): HelpSection[] {
  const out: HelpSection[] = []
  for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
    const m = /^##\s+(.*)$/.exec(line)
    if (m) out.push({ id: slug(m[1]), title: m[1].trim(), body: '' })
    else if (out.length && !/^#\s/.test(line)) out[out.length - 1].body += line + '\n'
  }
  return out
}

