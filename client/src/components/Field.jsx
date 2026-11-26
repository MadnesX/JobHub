import { cloneElement, useId } from 'react';

/** Etichetă + control + mesaj de eroare legate accesibil. */
export default function Field({ label, error, children }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? `${id}-error` : undefined,
      })}
      {error && <small id={`${id}-error`} className="field-error">{error}</small>}
    </div>
  );
}
