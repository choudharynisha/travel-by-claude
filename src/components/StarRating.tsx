interface Props {
  value: number;
  onChange?: (value: number) => void;
}

export default function StarRating({ value, onChange }: Props) {
  return (
    <span className="stars" role={onChange ? 'radiogroup' : undefined} aria-label={`Rating ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            className={n <= value ? 'on' : ''}
            onClick={() => onChange(value === n ? 0 : n)}
          >
            ★
          </button>
        ) : (
          <span key={n} className={n <= value ? 'on' : ''}>
            ★
          </span>
        ),
      )}
    </span>
  );
}
