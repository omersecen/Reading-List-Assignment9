export default function ErrorMessage({ error, className }) {
  if (!error) return null;
  return (
    <div className={className} role="alert">
      <p>{error.message}</p>
      {error.details?.length > 0 && (
        <ul>
          {error.details.map((detail, index) => <li key={index}>{detail}</li>)}
        </ul>
      )}
    </div>
  );
}
