export default function HomeProductSkeleton({ grid = false, tabs = grid }) {
  return <div role="status" aria-label="Loading products">
    {tabs && <div aria-hidden="true" className="mt-6 flex gap-6 overflow-hidden lg:mt-8">
      {[84, 88, 36, 100].map((width) => <span key={width} style={{ width }} className="h-5 shrink-0 animate-pulse bg-[#e6e3dc] motion-reduce:animate-none" />)}
    </div>}
    <ul aria-hidden="true" className={`${grid ? "mt-10 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0" : "mt-[clamp(32px,4vw,56px)]"} -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex gap-[2px] overflow-x-hidden px-[calc(var(--spacing-inset)+var(--spacing-fp))]`}>
      {Array.from({ length: grid ? 8 : 4 }, (_, index) => <li key={index} className={`w-[72%] shrink-0 px-0.5 pb-3 sm:w-[40%] sm:px-1 sm:pb-4 ${grid ? "md:w-auto" : "lg:w-[calc((100%-6px)/4)]"}`}>
        <span className="block aspect-[6/7] animate-pulse bg-[#e6e3dc] motion-reduce:animate-none" />
        <div className="px-1 pt-3.5 sm:px-1.5"><span className="block h-4 w-3/4 animate-pulse bg-[#e6e3dc] motion-reduce:animate-none" /><span className="mt-3 block h-3 w-1/2 animate-pulse bg-[#e6e3dc] motion-reduce:animate-none" /></div>
        <div className="mt-3 flex justify-between px-1"><span className="block h-3 w-20 animate-pulse bg-[#e6e3dc] motion-reduce:animate-none" /><span className="block h-3 w-20 animate-pulse bg-[#e6e3dc] motion-reduce:animate-none" /></div>
      </li>)}
    </ul>
    <span className="sr-only">Loading products…</span>
  </div>;
}
