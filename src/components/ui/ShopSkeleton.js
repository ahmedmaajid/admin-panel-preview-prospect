function Shimmer({ className = "" }) {
  return <span className={`block animate-pulse bg-[#e6e3dc] ${className}`} />;
}

export function ShopSkeleton() {
  return (
    <div className="mt-6 mb-20" role="status" aria-label="Loading products">
      <div className="px-5 pt-16 pb-10 md:px-10 md:pt-24 md:pb-14">
        <Shimmer className="h-11 w-40 sm:h-13" />
        <Shimmer className="mt-5 h-3.5 w-72 max-w-full" />
        <Shimmer className="mt-2 h-3.5 w-56 max-w-full" />
      </div>
      <div className="flex items-center justify-between gap-8 bg-[#f6f5f2] px-5 py-6 md:px-10">
        <Shimmer className="h-3.5 w-52 max-w-[55%]" />
        <Shimmer className="h-3.5 w-24" />
      </div>
      <div className="grid grid-cols-2 gap-1 lg:grid-cols-5" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="min-w-0 bg-[#f2f0eb] p-1">
            <Shimmer className="aspect-[6/7] w-full" />
            <div className="px-2 py-4 sm:px-4">
              <Shimmer className="h-4 w-4/5" />
              <Shimmer className="mt-3 h-3 w-3/5" />
              <Shimmer className="mt-4 ml-auto h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Loading products…</span>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div role="status" aria-label="Loading product" className="min-h-[80vh] py-5">
      <Shimmer className="h-3 w-48 max-w-full" />
      <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <Shimmer className="mx-auto aspect-[4/5] w-full max-w-[380px]" />
          <div className="mt-4 flex justify-center gap-3">
            <Shimmer className="size-20" /><Shimmer className="size-20" /><Shimmer className="size-20" />
          </div>
        </div>
        <div className="space-y-5">
          <Shimmer className="h-10 w-3/4" />
          <Shimmer className="h-4 w-1/3" />
          <Shimmer className="h-3 w-full" />
          <Shimmer className="h-3 w-4/5" />
          <Shimmer className="mt-8 h-16 w-full" />
          <Shimmer className="h-16 w-full" />
          <Shimmer className="h-16 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading product…</span>
    </div>
  );
}
