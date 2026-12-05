type Props = { value: number; max: number; onChange: (v: number) => void; disabled?: boolean; testid?: string }

// Количество товара. Больше остатка набрать можно руками в поле: такой
// случай бэкенд обязан отбить 422, а фронт показать ошибку.
export function Stepper({ value, max, onChange, disabled, testid }: Props) {
  return (
    <div className="stepper">
      <button type="button" aria-label="меньше" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <input
        aria-label="количество"
        data-testid={testid}
        inputMode="numeric"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ''), 10)
          if (n > 0) onChange(n)
        }}
      />
      <button type="button" aria-label="больше" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  )
}
