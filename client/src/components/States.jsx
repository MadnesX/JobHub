export const Loading = () => <p className="state" role="status">Se încarcă…</p>;

export const Empty = ({ children }) => <p className="state">{children}</p>;

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state error" role="alert">
      <p>{message}</p>
      {onRetry && <button type="button" onClick={onRetry}>Reîncearcă</button>}
    </div>
  );
}
