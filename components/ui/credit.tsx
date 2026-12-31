import { copy } from '@/lib/copy'

/** Who made this. On the first page of the site, on the phone and on the television while it waits. Never near the clip. */
export function Credit() {
  return (
    <a className="credit" href={`https://${copy.credit.site}`} target="_blank" rel="noopener">
      <img src="/art/udee-logo.jpg" alt="UD Webapp Studio" />
      <span>{copy.credit.by} <b>{copy.credit.name}</b><small>{copy.credit.site}</small></span>
    </a>
  )
}
