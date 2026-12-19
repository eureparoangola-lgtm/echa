// A short fade between app screens. Opacity only: a transform would break position:fixed bars.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-[page-in_0.22s_ease-out]">{children}</div>;
}
