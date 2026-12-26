interface KeywordSearchProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  /** 宽度修饰类，默认 f-search；技能库用自己的 sk-search */
  className?: string
}

/** 列表关键字搜索框：即时输入值由 useListQuery 防抖后写进 query */
export default function KeywordSearch({
  value,
  onChange,
  placeholder,
  className = 'f-search'
}: KeywordSearchProps) {
  return (
    <input
      className={`field ${className}`}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
