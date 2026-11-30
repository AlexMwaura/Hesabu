import Link from "next/link";

function shift(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Pick a day: previous / next links plus a date field. Works without JavaScript. */
export function DateNav({ date, path, today }: { date: string; path: string; today: string }) {
  const next = shift(date, 1);
  return (
    <form className="datenav" action={path} method="get">
      <Link className="button quiet" href={`${path}?date=${shift(date, -1)}`} aria-label="Previous day">←</Link>
      <input type="date" name="date" defaultValue={date} max={today} aria-label="Day" />
      <button className="quiet" type="submit">Show</button>
      {date < today ? <Link className="button quiet" href={`${path}?date=${next}`} aria-label="Next day">→</Link> : null}
    </form>
  );
}
