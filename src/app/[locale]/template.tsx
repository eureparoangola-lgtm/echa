/** Re-mounts on every navigation: in the installed app, each screen slides in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="app:animate-[page-in_0.25s_ease-out]">{children}</div>;
}
