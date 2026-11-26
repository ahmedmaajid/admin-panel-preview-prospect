export default function VideoPlayButton({ label, onClick, animatedRing = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Play video: ${label}`}
      className="absolute inset-0 z-[5] m-auto flex size-12 items-center justify-center rounded-full border border-black/5 bg-white text-[#263b36] shadow-sm transition-[transform,box-shadow] duration-200 hover:scale-105 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#263b36] motion-reduce:transition-none"
    >
      {animatedRing && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 rounded-full border border-[#263b36]/45 motion-reduce:animate-none animate-[gift-play-ring_2.4s_ease-out_infinite]"
        />
      )}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="ml-0.5 size-4 fill-current">
        <path d="M7 4.8c0-.77.84-1.25 1.5-.86l11.1 6.4a.96.96 0 0 1 0 1.66L8.5 18.4c-.66.39-1.5-.09-1.5-.86V4.8Z" />
      </svg>
    </button>
  );
}
