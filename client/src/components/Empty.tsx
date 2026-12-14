export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty">
      <span>✿</span>
      <b>{title}</b>
      <p>{text}</p>
    </div>
  );
}
