type SuggestionListProps = {
  id: string
  label: string
  items: { key: string; text: string }[]
  activeIndex: number
  onPick: (index: number) => void
}

export default function SuggestionList({
  id,
  label,
  items,
  activeIndex,
  onPick,
}: SuggestionListProps) {
  return (
    <ul className="search-list" role="listbox" id={`${id}-list`} aria-label={label}>
      {items.map((item, index) => (
        <li
          key={item.key}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === activeIndex}
          className={index === activeIndex ? 'search-option search-option-active' : 'search-option'}
          // Mouse down, not click: the click would first blur the field and close the list.
          onMouseDown={(event) => {
            event.preventDefault()
            onPick(index)
          }}
        >
          {item.text}
        </li>
      ))}
    </ul>
  )
}
