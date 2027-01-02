/** Takes the room of its widest text, so that nothing next to it moves when the text changes. */
export function SteadyText({
  children,
  sizes,
}: {
  children: string
  /** All texts that can appear, or only the widest ones. */
  sizes: string[]
}) {
  return (
    <span className="steady" data-sizes={[...new Set(sizes)].join('\n')}>
      {children}
    </span>
  )
}
