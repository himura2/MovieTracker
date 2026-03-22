export function SearchBar({
  value,
  onChange,
  onSearch,
  onClear,
}: {
  value: string
  onChange: (value: string) => void
  onSearch: (query: string) => Promise<void> | void
  onClear?: () => void
}) {
  return (
    <form
      className='row'
      onSubmit={(e) => {
        e.preventDefault()
        onSearch(value.trim())
      }}
    >
      <div style={{ position: 'relative', flex: 1 }}>
        <input
          placeholder='Поиск'
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ width: '100%' }}
        />
        {value ? (
          <button
            type='button'
            onClick={() => {
              onChange('')
              onClear?.()
            }}
            style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              border: 'none',
              background: 'transparent',
              color: 'rgba(255,255,255,0.7)',
              cursor: 'pointer',
            }}
            aria-label='Очистить'
          >
            ✕
          </button>
        ) : null}
      </div>
      <button className='btn primary' type='submit'>
        Поиск
      </button>
    </form>
  )
}
