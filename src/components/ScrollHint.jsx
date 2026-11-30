/* Small scroll cue: the word "Scroll" over a thin gold line that
   draws downward on a loop. Pure CSS — the Hero's ScrollTrigger fades
   the whole cue out once scrolling starts. */
export default function ScrollHint() {
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden="true">
      <span className="font-body text-[0.65rem] font-light uppercase tracking-[0.4em] text-ivory/60">
        Scroll
      </span>
      <span className="relative block h-14 w-px overflow-hidden bg-ivory/15">
        <span className="scroll-line absolute left-0 top-0 block h-full w-px bg-gold" />
      </span>
    </div>
  )
}
