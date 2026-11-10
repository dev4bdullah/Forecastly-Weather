// The generated one-line summary, revealed word by word each time it changes.
export default function SummaryLine({ text }) {
  if (!text) return null;
  const words = text.split(' ');

  return (
    <p className="summary" key={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`}>
          <span className="summary__word" style={{ '--i': index }}>
            {word}
          </span>
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}
