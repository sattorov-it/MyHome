export default function VariantTabs({ plans, index, onSelect, chosenId }) {
  return (
    <div className="variants">
      {plans.map((p, i) => (
        <button key={p.id} className={i === index ? 'variant on' : 'variant'} onClick={() => onSelect(i)}>
          Вариант {p.number} {p.id === chosenId && <span className="badge">✓ интихобшуда</span>}
          <small>{p.houseArea} м² · офтоб {p.sunScore} · роҳатӣ {p.comfortScore}</small>
        </button>
      ))}
    </div>
  )
}
