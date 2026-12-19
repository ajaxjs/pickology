export const fruitOptions = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '樱桃', value: 'cherry' },
  { label: '葡萄', value: 'grape' },
  { label: '橘子', value: 'orange' },
  { label: '西瓜', value: 'melon' },
  { label: '芒果', value: 'mango' },
]

export const periodOptions = [
  [
    { label: '上午', value: 'am' },
    { label: '下午', value: 'pm' },
  ],
  Array.from({ length: 12 }, (_, i) => ({ label: `${i + 1}时`, value: i + 1 })),
  [
    { label: '00分', value: 0 },
    { label: '15分', value: 15 },
    { label: '30分', value: 30 },
    { label: '45分', value: 45 },
  ],
]

export const regionTree = [
  {
    label: '浙江省',
    value: 'zj',
    children: [
      {
        label: '杭州市',
        value: 'hz',
        children: [
          { label: '西湖区', value: 'xh' },
          { label: '滨江区', value: 'bj' },
          { label: '余杭区', value: 'yh' },
        ],
      },
      {
        label: '宁波市',
        value: 'nb',
        children: [
          { label: '海曙区', value: 'hs' },
          { label: '鄞州区', value: 'yz' },
        ],
      },
    ],
  },
  {
    label: '江苏省',
    value: 'js',
    children: [
      {
        label: '南京市',
        value: 'nj',
        children: [
          { label: '玄武区', value: 'xw' },
          { label: '鼓楼区', value: 'gl' },
        ],
      },
      { label: '苏州市', value: 'sz' },
    ],
  },
  {
    label: '广东省',
    value: 'gd',
    children: [
      {
        label: '广州市',
        value: 'gz',
        children: [
          { label: '天河区', value: 'th' },
          { label: '越秀区', value: 'yx' },
        ],
      },
    ],
  },
]

export const presets = {
  single: fruitOptions,
  multi: periodOptions,
  cascade: regionTree,
} as const

export type PresetName = keyof typeof presets
