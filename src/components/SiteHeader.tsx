import { Link } from "@tanstack/react-router";

export function SiteHeader() {
  return (
    <header className="border-b-2 border-border bg-card">
      <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
        <Link to="/" className="min-w-0 truncate font-display text-2xl text-primary">
          Fun Fun English
        </Link>
        <Link
          to="/teacher"
          className="shrink-0 rounded-full border-2 border-border bg-background px-4 py-1.5 text-sm font-bold text-muted-foreground hover:text-foreground"
        >
          선생님
        </Link>
      </div>
    </header>
  );
}
