export function Stat({
  name,
  value,
  icon,
}: {
  name: string;
  value: string | number;
  icon: string;
}) {
  return (
    <article className="stat panel">
      <span>{icon}</span>
      <div>
        <small>{name}</small>
        <b>{value}</b>
      </div>
    </article>
  );
}
