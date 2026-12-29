export const workbench = { title: '工作台', href: '/admin' };

export const adminGroups = [
  {
    title: '数据中心',
    icon: 'icon:admin-chart',
    items: [
      { path: 'growth', title: '玩家增长' },
      { path: 'online-users', title: '在线监测' },
      { path: 'ai-usage', title: 'AI 用量' },
    ],
  },
  {
    title: '玩家管理',
    icon: 'icon:admin-users',
    items: [
      { path: 'accounts', title: '账号管理' },
      { path: 'feedback', title: '用户反馈' },
      { path: 'world-chat', title: '世界聊天' },
      { path: 'transfers', title: '跨服转入审核' },
    ],
  },
  {
    title: '运营管理',
    icon: 'icon:admin-speaker',
    items: [
      { path: 'broadcast/game-mail', title: '系统邮件' },
      { path: 'announcement', title: '游戏公告' },
      { path: 'redeem-codes', title: '兑换码管理', label: '兑换码' },
      { path: 'sponsorship', title: '功德簿管理', label: '功德簿' },
      { path: 'community-group', title: 'QQ交流群', label: '社群配置' },
    ],
  },
  {
    title: '游戏内容',
    icon: 'icon:admin-box',
    items: [
      { path: 'item-library', title: '材料库' },
      { path: 'reputation-shop', title: '声望商店管理', label: '声望商店' },
      { path: 'sect-shop', title: '宗门宝库管理', label: '宗门宝库' },
    ],
  },
  {
    title: '活动管理',
    icon: 'icon:admin-calendar',
    items: [
      { path: 'alchemy-contest', title: '炼丹大会管理', label: '炼丹大会' },
      { path: 'baixiao-meet', title: '百晓盛会题库', label: '百晓盛会' },
      { path: 'dungeon-scenarios', title: '云游剧本管理', label: '云游剧本' },
    ],
  },
  {
    title: '系统与工具',
    icon: 'icon:admin-wrench',
    items: [
      { path: 'captcha', title: '人机验证' },
      { path: 'enemy-simulator', title: '敌人生成模拟器' },
      { path: 'tower-enemy-sets', title: '蜃楼敌人' },
    ],
  },
] as const;

export type AdminGroup = (typeof adminGroups)[number];
export type AdminItem = AdminGroup['items'][number];
export function navLabel(item: AdminItem) {
  return 'label' in item ? item.label : item.title;
}

<<<<<<< HEAD
export const adminNavItems: AdminNavItem[] = [
  {
    title: '总览',
    description: '后台入口与能力地图',
    href: '/admin',
  },
  {
    title: '玩家增长',
    description: '活跃、留存、新手成长与渠道质量',
    href: '/admin/growth',
  },
  {
    title: '用户反馈',
    description: '查看和管理用户反馈',
    href: '/admin/feedback',
  },
  {
    title: '账号管理',
    description: '查询账号与改绑登录邮箱',
    href: '/admin/accounts',
  },
  {
    title: '人机验证',
    description: '查看验证明细、统计和场景参数',
    href: '/admin/captcha',
  },
  {
    title: '世界聊天',
    description: '查看频道记录与管理玩家禁言',
    href: '/admin/world-chat',
  },
  {
    title: '跨服转入审核',
    description: '审核申请与维护来源服公钥白名单',
    href: '/admin/transfers',
  },
  {
    title: '系统邮件',
    description: '按条件发布公告与奖励',
    href: '/admin/broadcast/game-mail',
  },
  {
    title: '游戏公告',
    description: '认证页横幅公告配置',
    href: '/admin/announcement',
  },
  {
    title: '材料库',
    description: '材料与灵种来源维护',
    href: '/admin/item-library',
  },
  {
    title: '声望商店管理',
    description: '配置万界商行兑换商品',
    href: '/admin/reputation-shop',
  },
  {
    title: '宗门宝库管理',
    description: '配置宗门贡献兑换商品',
    href: '/admin/sect-shop',
  },
  {
    title: '兑换码管理',
    description: '活动兑换码创建与停用',
    href: '/admin/redeem-codes',
  },
  // [daoyou-fork L1] fork-patch: gm-panel
  {
    title: '定向发货',
    description: '按角色直接投递奖励邮件',
    href: '/admin/gm',
  },
  {
    title: 'GM 审计',
    description: '发货与发码操作留痕',
    href: '/admin/audit',
  },
  {
    title: '功德簿管理',
    description: '订单处理、方案配置与人工补记',
    href: '/admin/sponsorship',
  },
  {
    title: 'AI 用量',
    description: '按场景、模型查看用量与估算费用',
    href: '/admin/ai-usage',
  },
  // [daoyou-fork L1] fork-patch: local-llm
  {
    title: '模型配置',
    description: '切换到本地 OpenAI 兼容接口',
    href: '/admin/llm',
  },
  {
    title: '在线监测',
    description: '查看在线趋势与角色明细',
    href: '/admin/online-users',
  },
  {
    title: '敌人生成模拟器',
    description: '查看生成范围、样本技能与古魔敌阵',
    href: '/admin/enemy-simulator',
  },
  {
    title: '蜃楼敌人',
    description: '查看每周阵容、机制与战斗属性',
    href: '/admin/tower-enemy-sets',
  },
  {
    title: '炼丹大会',
    description: '查看赛期题目、材料与备用题，手动补跑准备',
    href: '/admin/alchemy-contest',
  },
  {
    title: '百晓盛会',
    description: '检查组卷并批量导入题目',
    href: '/admin/baixiao-meet',
  },
  {
    title: '云游剧本',
    description: '解谜副本剧本库存、剧本详情与生成任务',
    href: '/admin/dungeon-scenarios',
  },
  {
    title: 'QQ交流群',
    description: '玩家社群 QQ 群号配置',
    href: '/admin/community-group',
  },
];
=======
export function adminRoute(
  path: AdminItem['path'],
  child?: { segment: string; title: string },
) {
  for (const group of adminGroups) {
    const item = group.items.find((entry) => entry.path === path);
    if (item)
      return {
        path: child ? `${path}/${child.segment}` : path,
        handle: { title: child?.title ?? item.title, group, item },
      };
  }
  throw new Error(`未注册的后台入口：${path}`);
}
export type AdminHandle = ReturnType<typeof adminRoute>['handle'];
>>>>>>> 6ade6e10013f15908e4f7aa67a093ce264782b5b
