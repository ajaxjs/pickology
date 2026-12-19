import type { PickerOption } from './types'

/** 共享空数组，保证补空列在多次重建之间引用稳定，避免无谓的重渲染 */
const EMPTY: PickerOption[] = []

export function childrenOf(option: PickerOption | undefined, key: string): PickerOption[] {
  const children = option?.[key]
  return Array.isArray(children) && children.length > 0 ? (children as PickerOption[]) : EMPTY
}

/** 数据的最大层级，与当前选中路径无关；空数据按 1 级算 */
export function treeDepth(nodes: PickerOption[], key: string): number {
  let depth = 1
  for (const node of nodes) {
    const children = childrenOf(node, key)
    if (children.length) depth = Math.max(depth, 1 + treeDepth(children, key))
  }
  return depth
}

export function isCascadeTree(options: PickerOption[], key: string): boolean {
  return options.some((option) => childrenOf(option, key).length > 0)
}

export function isMultiColumn(input: unknown[]): input is PickerOption[][] {
  return input.length > 0 && Array.isArray(input[0])
}

/**
 * 依据已选路径展开各列数据。
 * 列数 = 1 + 路径上连续含 children 的节点数，叶子节点之后的列会被移除。
 */
export function cascadeColumns(tree: PickerOption[], path: PickerOption[], key: string): PickerOption[][] {
  const columns: PickerOption[][] = [tree]
  for (const node of path) {
    const children = childrenOf(node, key)
    if (!children.length) break
    columns.push(children)
  }
  return columns
}
