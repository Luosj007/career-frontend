import type { SelectOption } from '../components/Select'

/** 下拉选项前面补一项「全部 xx」（value 为空串） */
export function withAllOption(label: string, items: SelectOption[]): SelectOption[] {
  return [{ value: '', label }, ...items]
}
