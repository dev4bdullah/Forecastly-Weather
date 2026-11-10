export default function ErrorNotice({ title, message, onRetry }) {
  return (
    <div className="notice" role="alert">
      <svg className="notice__icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 7v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="16.5" r="1.1" fill="currentColor" />
      </svg>
      <div className="notice__body">
        <p className="notice__title">{title}</p>
        <p className="notice__message">{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="button button--ghost notice__action" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
