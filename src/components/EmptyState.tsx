export default function EmptyState() {
  return (
    <div className="py-10 text-center">
      <div className="text-3xl">🔎</div>
      <p className="mt-2 text-sm font-medium text-slate-700">Find your next winning product</p>
      <p className="mx-auto mt-1 max-w-[16rem] text-xs text-slate-500">
        Enter a niche keyword like <span className="font-semibold">“pet toys”</span> and we&apos;ll
        compare live AliExpress prices with eBay listings, then rank the best opportunities.
      </p>
    </div>
  );
}
