import { Button } from '@app/components/design-system/button';
import { ContentState } from '@app/components/design-system/content-state';
import { InputField } from '@app/components/design-system/input';
import { Notice } from '@app/components/design-system/notice';
import { Pagination } from '@app/components/design-system/pagination';
import {
  SelectField,
  SelectOption,
} from '@app/components/design-system/select';
import { OptionStrip } from '@app/components/design-system/tabs';
import {
  InventoryGrid,
  ItemSlot,
} from '@app/components/feature/items/ItemSlot';
import { apiFetch } from '@app/lib/api/fetch';
import { QUALITY_VALUES } from '@daoyou/constants/qualities';
import { DAO_EQUIPMENT_TEMPLATES_V1 } from '@daoyou/game-content/equipment/base';
import { DAO_WEAPONS } from '@daoyou/game-content/equipment/weapons';
import { formationManual } from '@daoyou/game-content/formations';
import { ITEM_DEFINITIONS } from '@daoyou/game-content/items';
import { findMysteryBag } from '@daoyou/game-content/items/mystery-bags';
import { TALISMAN_SCENARIO_OPTIONS } from '@daoyou/game-domain/consumables';
import { OPEN_EQUIPMENT_LEVELS } from '@daoyou/game-domain/equipment';
import { FormationIdSchema } from '@daoyou/game-domain/formations';
import type { ItemGrant } from '@daoyou/game-domain/inventory';
import {
  INVENTORY_MATERIAL_TYPES,
  MATERIAL_TYPE_NAMES,
  seedFactsOf,
} from '@daoyou/game-domain/inventory';
import type { ItemLibraryEntry } from '@daoyou/game-domain/items/catalog';
import { ALCHEMY_PROPERTY_LABELS } from '@daoyou/game-rules/alchemy';
import { equipmentRealm } from '@daoyou/game-rules/equipment/forging';
import {
  libraryMaterialGrant,
  rewardDisplayItem,
  RewardItemSchema,
} from '@daoyou/game-rules/rewards/materials';
import {
  buildSpiritGardenSeed,
  SPIRIT_GARDEN_SPECIES,
} from '@daoyou/game-rules/spirit-field';
import { useEffect, useState } from 'react';
import { AdminDialog } from './AdminDialog';

const spiritGardenSeeds: ItemGrant[] = SPIRIT_GARDEN_SPECIES.map((species) => ({
  definitionId: 'seed.v1',
  quantity: 1,
  instanceData: seedFactsOf(buildSpiritGardenSeed(species.id, species.quality)),
}));

const kinds = {
  beast_book: '传承灵印',
  beast_refinement: '归元灵露',
  beast_rejuvenation: '化生果',
  beast_lure: '引妖香',
  mystery_bag: '神秘储物袋',
  manual_jade: '功法玉简',
  formation_manual: '阵法秘籍',
  blueprint: '图纸',
  inscription: '阵纹',
  material: '材料',
  seed: '灵种',
  pill: '丹药',
  spirit_fruit: '灵果',
  talisman: '符箓',
  equipment: '道装',
};
const families = {
  healing: '疗伤',
  mana: '回元',
  detox: '解毒',
  cultivation: '修为',
  beast_cultivation: '灵兽修为',
  insight: '感悟',
  breakthrough: '突破',
  tempering: '淬体',
  marrow_wash: '洗髓',
  longevity: '延寿',
  hybrid: '复合',
};
// [daoyou-fork L1] fork-patch: gm-panel —— 道装可指定属性选项
type EquipmentOptions = {
  elements: string[];
  slot?: string | null;
  /** 只有法兵与法衣可附灵 */
  canAttachSpirit?: boolean;
  baseStatRanges: Array<{ attr: string; min: number; max: number }>;
  bonusAttrs: Array<{ value: string; label: string }>;
  formationLevelLimits: Array<{ equipmentLevel: number; maxLevel: number }>;
  inscriptions: Array<{
    id: string;
    name: string;
    attr: string;
    valuePerLevel: number;
  }>;
  essences: Array<{ id: string; name: string; description: string }>;
  arts: Array<{
    id: string;
    name: string;
    description: string;
    rageCost: number;
  }>;
  baseBonusRanges?: Array<{ level: number; min: number; max: number }>;
};

const PANEL_ATTR_LABELS: Record<string, string> = {
  physicalAtk: '物攻',
  physicalDef: '物防',
  magicAtk: '法攻',
  magicDef: '法防',
  maxHp: '气血',
  maxMp: '法力',
  healPower: '治疗',
  speed: '速度',
  hit: '命中',
  dodge: '闪避',
  critRate: '物暴',
  spellCritRate: '法暴',
  physicalFuryRate: '物怒',
  sealHit: '封禁命中',
  sealResist: '封禁抵抗',
};

type BonusDraft = { attr: string; value: string };
type FormationDraft = { patternId: string; level: string };

const EMPTY_BONUS: BonusDraft = { attr: '', value: '' };
const EMPTY_FORMATION: FormationDraft = { patternId: '', level: '1' };

export function RewardItemPicker({
  onSelect,
  disabled = false,
  label = '选择道具',
}: {
  onSelect: (item: ItemGrant) => void;
  disabled?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<keyof typeof kinds>('beast_book');
  const [query, setQuery] = useState('');
  const [materialType, setMaterialType] = useState<string>('herb');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [materials, setMaterials] = useState<ItemGrant[]>([]);
  const [generated, setGenerated] = useState<
    Array<{ kind: string; item: ItemGrant }>
  >([]);
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [quality, setQuality] = useState<string>('凡品');
  const [effect, setEffect] = useState('restore_hp');
  const [secondary, setSecondary] = useState('');
  const [tertiary, setTertiary] = useState('');
  const [appearance, setAppearance] = useState('middle');
  const [family, setFamily] = useState('healing');
  const [scenario, setScenario] = useState<string>(
    TALISMAN_SCENARIO_OPTIONS[0].value,
  );
  const [templateId, setTemplateId] = useState<string>(
    DAO_EQUIPMENT_TEMPLATES_V1[0].id,
  );
  const [level, setLevel] = useState('10');
  const [baseQuality, setBaseQuality] = useState('0');
  const [weapon, setWeapon] = useState('sword');
  // [daoyou-fork L1] fork-patch: gm-panel —— 道装非器胚属性
  const [element, setElement] = useState('');
  const [bonusA, setBonusA] = useState<BonusDraft>(EMPTY_BONUS);
  const [bonusB, setBonusB] = useState<BonusDraft>(EMPTY_BONUS);
  const [essenceIds, setEssenceIds] = useState<string[]>([]);
  const [artId, setArtId] = useState('');
  const [formationA, setFormationA] =
    useState<FormationDraft>(EMPTY_FORMATION);
  const [formationB, setFormationB] =
    useState<FormationDraft>(EMPTY_FORMATION);
  const [eqOptions, setEqOptions] = useState<EquipmentOptions | null>(null);
  const [baseDrafts, setBaseDrafts] = useState<Record<string, string>>({});
  const baseStatOverrides = Object.entries(baseDrafts)
    .filter(([, value]) => value.trim() !== '')
    .map(([attr, value]) => ({ attr, value: Number(value) }));
  const bonusDrafts = [bonusA, bonusB]
    .filter((draft) => draft.attr && draft.value.trim() !== '')
    .map((draft) => ({ attr: draft.attr, value: Number(draft.value) }));
  const formationDrafts = [formationA, formationB].some(
    (draft) => draft.patternId,
  )
    ? [formationA, formationB].map((draft) =>
        draft.patternId
          ? { patternId: draft.patternId, level: Number(draft.level) || 1 }
          : null,
      )
    : [];
  const formationMaxLevel =
    eqOptions?.formationLevelLimits.find(
      (rule) => rule.equipmentLevel === Number(level),
    )?.maxLevel ?? 0;
  const bonusRange = eqOptions?.baseBonusRanges?.find(
    (rule) => rule.level === Number(level),
  );
  const bonusHint = bonusRange
    ? `数值范围 ${bonusRange.min}~${bonusRange.max}`
    : '当前境界未开放';
  const selectedArt = eqOptions?.arts.find((item) => item.id === artId);
  // 仅法兵与法衣可附灵：其他部位不展示、也不提交附灵
  const canAttachSpirit = eqOptions?.canAttachSpirit === true;
  const setBonusAt = (index: number, next: BonusDraft) => {
    if (index === 0) setBonusA(next);
    else setBonusB(next);
  };
  const setFormationAt = (index: number, next: FormationDraft) => {
    if (index === 0) setFormationA(next);
    else setFormationB(next);
  };
  const isGenerator = [
    'pill',
    'spirit_fruit',
    'talisman',
    'equipment',
  ].includes(kind);
  const isLibrary = kind === 'material';
  useEffect(() => {
    if (!open || !isLibrary) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setPending(true);
      setError('');
      setMaterials([]);
      try {
        const params = new URLSearchParams({
          type: 'material',
          status: 'published',
          page: String(page),
          pageSize: '24',
          q: query,
          materialType,
        });
        const response = await apiFetch(`/api/admin/item-library?${params}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? '加载失败');
        const grants: ItemGrant[] = [];
        for (const entry of data.items as ItemLibraryEntry[]) {
          try {
            const grant = libraryMaterialGrant(entry);
            if (grant.definitionId === 'material.v1') grants.push(grant);
          } catch {
            /* Historical unsupported materials are not selectable. */
          }
        }
        if (!controller.signal.aborted) {
          setMaterials(grants);
          setPages(data.totalPages ?? 1);
        }
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : '加载失败');
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, isLibrary, kind, query, page, materialType]);
  // [daoyou-fork L1] fork-patch: gm-panel —— 拉取道装可指定的属性
  useEffect(() => {
    if (!open || kind !== 'equipment') return;
    let cancelled = false;
    void (async () => {
      try {
        const params = new URLSearchParams({
          templateId,
          equipmentLevel: level,
          baseQuality,
        });
        if (templateId.includes('.weapon.')) {
          params.set('weaponType', weapon);
        }
        const response = await apiFetch(
          `/api/admin/reward-items/equipment-options?${params.toString()}`,
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? '加载道装选项失败');
        if (cancelled) return;
        const options = data.data as EquipmentOptions;
        setEqOptions(options);
        setEssenceIds((prev) =>
          prev.filter((id) => options.essences.some((e) => e.id === id)),
        );
        setArtId((prev) =>
          prev && options.arts.some((a) => a.id === prev) ? prev : '',
        );
        setFormationA(EMPTY_FORMATION);
        setFormationB(EMPTY_FORMATION);
        setBaseDrafts({});
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : '加载道装选项失败');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, kind, templateId, level, baseQuality, weapon]);
  const catalogue: ItemGrant[] =
    kind === 'seed'
      ? spiritGardenSeeds
      : kind === 'formation_manual'
        ? FormationIdSchema.options.map(formationManual)
        : isGenerator
          ? generated
              .filter((entry) => entry.kind === kind)
              .map((entry) => entry.item)
          : ITEM_DEFINITIONS.filter((d) => d.kind === kind).map((d) => ({
              definitionId: d.id,
              quantity: 1,
            }));
  const filtered = catalogue.filter(
    (item) =>
      rewardDisplayItem(item).name.includes(query) ||
      (kind === 'mystery_bag' &&
        findMysteryBag(item.definitionId)?.bagType.includes(query)),
  );
  const totalPages = isLibrary
    ? pages
    : Math.max(1, Math.ceil(filtered.length / 24));
  const items = isLibrary
    ? materials
    : filtered.slice((page - 1) * 24, page * 24);
  function select(item: ItemGrant) {
    onSelect(RewardItemSchema.parse(item));
    setOpen(false);
  }
  async function generate() {
    setPending(true);
    setError('');

    try {
      const input =
        kind === 'equipment'
          ? {
              kind,
              templateId,
              equipmentLevel: Number(level),
              baseQuality: Number(baseQuality),
              ...(templateId.includes('.weapon.')
                ? { weaponType: weapon }
                : {}),
              // [daoyou-fork L1] fork-patch: gm-panel —— 器胚与非器胚属性
              ...(baseStatOverrides.length
                ? { baseStats: baseStatOverrides }
                : {}),
              ...(element ? { element } : {}),
              ...(canAttachSpirit && bonusDrafts.length
                ? { attributeBonuses: bonusDrafts }
                : {}),
              ...(essenceIds.length ? { essenceIds } : {}),
              ...(artId ? { artId } : {}),
              ...(formationDrafts.length
                ? { formationInscriptions: formationDrafts }
                : {}),
            }
          : kind === 'talisman'
            ? { kind, scenario }
            : kind === 'spirit_fruit'
              ? { kind, name, quality, family }
              : {
                  kind,
                  name,
                  quality,
                  effects: [effect, secondary, tertiary].filter(Boolean),
                  appearance,
                };
      const response = await apiFetch('/api/admin/reward-items/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? '生成失败');
      const item = RewardItemSchema.parse(data.item);
      setGenerated((previous) => [{ kind, item }, ...previous]);
      setQuery('');
      setPage(1);
      setCreating(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : '生成失败');
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <AdminDialog
        open={open}
        onClose={() => {
          setOpen(false);
          setCreating(false);
        }}
        title={creating ? `生成${kinds[kind]}` : '选择道具'}
        size="full"
        busy={pending}
        footer={
          creating ? (
            <>
              <Button disabled={pending} onClick={() => setCreating(false)}>
                返回道具列表
              </Button>
              <Button
                variant="primary"
                loading={pending}
                onClick={() => void generate()}
              >
                生成并预览
              </Button>
            </>
          ) : (
            <span className="text-ink-secondary mr-auto text-sm">
              点击物品格查看详情，在预览中选择。
            </span>
          )
        }
      >
        <div className="space-y-4">
          {!creating ? (
            <>
              <OptionStrip
                label="道具分类"
                value={kind}
                disabled={pending}
                options={(Object.keys(kinds) as (keyof typeof kinds)[]).map(
                  (value) => ({ value, label: kinds[value] }),
                )}
                onValueChange={(value) => {
                  setKind(value);
                  setPage(1);
                  setQuery('');
                  setMaterials([]);
                  setError('');
                }}
              />
              <div className="flex flex-wrap items-end justify-between gap-3">
                <InputField
                  label="搜索道具"
                  value={query}
                  onValueChange={(v) => {
                    setQuery(v);
                    setPage(1);
                  }}
                />
                {kind === 'material' && (
                  <SelectField
                    label="材料种类"
                    value={materialType}
                    onValueChange={(v) => {
                      setMaterialType(v);
                      setPage(1);
                    }}
                  >
                    {INVENTORY_MATERIAL_TYPES.map((v) => (
                      <SelectOption key={v} value={v}>
                        {MATERIAL_TYPE_NAMES[v]}
                      </SelectOption>
                    ))}
                  </SelectField>
                )}
                {isGenerator && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      setCreating(true);
                      setError('');
                    }}
                  >
                    生成{kinds[kind]}
                  </Button>
                )}
              </div>
              {pending ? (
                <Notice>加载中…</Notice>
              ) : (
                <InventoryGrid className="grid-cols-3 sm:grid-cols-6">
                  {items.map((item, index) => (
                    <ItemSlot
                      key={`${kind}-${page}-${index}`}
                      item={rewardDisplayItem(item)}
                      quantityLabel="奖励"
                    >
                      {(close) => (
                        <Button
                          variant="primary"
                          onClick={() => {
                            close();
                            select(item);
                          }}
                        >
                          选择此物
                        </Button>
                      )}
                    </ItemSlot>
                  ))}
                </InventoryGrid>
              )}
              {!pending && !items.length && (
                <ContentState
                  kind={
                    isGenerator &&
                    !generated.some((entry) => entry.kind === kind)
                      ? 'empty'
                      : 'no-results'
                  }
                >
                  {isGenerator &&
                  !generated.some((entry) => entry.kind === kind)
                    ? `尚未生成${kinds[kind]}，生成后将在这里预览与选择。`
                    : '没有匹配的道具'}
                </ContentState>
              )}
              {totalPages > 1 && (
                <Pagination.Root className="border-ink/10 border-t pt-3">
                  <Pagination.Previous
                    disabled={page <= 1 || pending}
                    onClick={() => setPage((p) => p - 1)}
                  />
                  <Pagination.Count>
                    {page} / {totalPages}
                  </Pagination.Count>
                  <Pagination.Next
                    disabled={page >= totalPages || pending}
                    onClick={() => setPage((p) => p + 1)}
                  />
                </Pagination.Root>
              )}
            </>
          ) : (
            <>
              <fieldset
                disabled={pending}
                className="grid gap-3 sm:grid-cols-2"
              >
                {(kind === 'pill' || kind === 'spirit_fruit') && (
                  <>
                    <InputField
                      label="名称"
                      value={name}
                      onValueChange={setName}
                    />
                    <SelectField
                      label="品质"
                      value={quality}
                      onValueChange={setQuality}
                    >
                      {QUALITY_VALUES.map((q) => (
                        <SelectOption key={q}>{q}</SelectOption>
                      ))}
                    </SelectField>
                  </>
                )}
                {kind === 'pill' && (
                  <>
                    {[
                      ['主药效', effect, setEffect],
                      ['辅药效', secondary, setSecondary],
                      ['第三药效', tertiary, setTertiary],
                    ].map(([label, value, setter], i) => (
                      <SelectField
                        key={i}
                        label={label as string}
                        value={value as string}
                        onValueChange={setter as (v: string) => void}
                      >
                        {i > 0 && <SelectOption value="">无</SelectOption>}
                        {Object.entries(ALCHEMY_PROPERTY_LABELS).map(
                          ([v, l]) => (
                            <SelectOption key={v} value={v}>
                              {l}
                            </SelectOption>
                          ),
                        )}
                      </SelectField>
                    ))}
                    <SelectField
                      label="品相"
                      value={appearance}
                      onValueChange={setAppearance}
                    >
                      {Object.entries({
                        low: '下品',
                        middle: '中品',
                        high: '上品',
                        perfect: '极品',
                      }).map(([v, l]) => (
                        <SelectOption key={v} value={v}>
                          {l}
                        </SelectOption>
                      ))}
                    </SelectField>
                  </>
                )}
                {kind === 'spirit_fruit' && (
                  <SelectField
                    label="果效"
                    value={family}
                    onValueChange={setFamily}
                  >
                    {Object.entries(families).map(([v, l]) => (
                      <SelectOption key={v} value={v}>
                        {l}
                      </SelectOption>
                    ))}
                  </SelectField>
                )}
                {kind === 'talisman' && (
                  <SelectField
                    label="用途"
                    value={scenario}
                    onValueChange={setScenario}
                  >
                    {TALISMAN_SCENARIO_OPTIONS.map((o) => (
                      <SelectOption key={o.value} value={o.value}>
                        {o.label}
                      </SelectOption>
                    ))}
                  </SelectField>
                )}
                {kind === 'equipment' && (
                  <>
                    <SelectField
                      label="部位"
                      value={templateId}
                      onValueChange={setTemplateId}
                    >
                      {DAO_EQUIPMENT_TEMPLATES_V1.map((t) => (
                        <SelectOption key={t.id} value={t.id}>
                          {t.name}
                        </SelectOption>
                      ))}
                    </SelectField>
                    <SelectField
                      label="境界"
                      value={level}
                      onValueChange={setLevel}
                    >
                      {OPEN_EQUIPMENT_LEVELS.map((l) => (
                        <SelectOption key={l} value={l}>
                          {equipmentRealm(l).realm}
                        </SelectOption>
                      ))}
                    </SelectField>
                    <InputField
                      label="材料品阶进度（0～1）"
                      value={baseQuality}
                      onValueChange={setBaseQuality}
                    />
                    {templateId.includes('.weapon.') && (
                      <SelectField
                        label="器形"
                        value={weapon}
                        onValueChange={setWeapon}
                      >
                        {Object.entries(DAO_WEAPONS).map(([v, d]) => (
                          <SelectOption key={v} value={v}>
                            {d.name}
                          </SelectOption>
                        ))}
                      </SelectField>
                    )}
                    {/* [daoyou-fork L1] fork-patch: gm-panel —— 器胚与非器胚属性 */}
                    {eqOptions?.baseStatRanges.length ? (
                      <fieldset className="border-ink/15 rounded border p-2">
                        <legend className="text-ink/60 px-1 text-xs">
                          器胚属性（留空则按区间随机）
                        </legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {eqOptions.baseStatRanges.map((item) => (
                            <InputField
                              key={item.attr}
                              label={`${PANEL_ATTR_LABELS[item.attr] ?? item.attr}（${item.min}~${item.max}）`}
                              value={baseDrafts[item.attr] ?? ''}
                              onChange={(event) => { const value = event.target.value; return setBaseDrafts((prev) => ({
                                  ...prev,
                                  [item.attr]: value,
                                })); }}
                              placeholder={`${item.min}~${item.max}`}
                            />
                          ))}
                        </div>
                      </fieldset>
                    ) : null}
                    <SelectField
                      label="五行属性"
                      value={element}
                      onValueChange={setElement}
                    >
                      <SelectOption value="">随机（按生成规则）</SelectOption>
                      {(eqOptions?.elements ?? []).map((value) => (
                        <SelectOption key={value} value={value}>
                          {value}
                        </SelectOption>
                      ))}
                    </SelectField>

                    {/* 仅法兵与法衣可附灵，其他部位整块不渲染 */}
                    {(canAttachSpirit ? [0, 1] : []).map((index) => {
                      const draft = index === 0 ? bonusA : bonusB;
                      return (
                        <div key={index} className="flex flex-wrap gap-2">
                          <div className="min-w-[9rem] flex-1">
                            <SelectField
                              label={`附灵 ${index + 1} 属性`}
                              value={draft.attr}
                              onValueChange={(value) =>
                                setBonusAt(index, { ...draft, attr: value })
                              }
                            >
                              <SelectOption value="">无</SelectOption>
                              {(eqOptions?.bonusAttrs ?? []).map((item) => (
                                <SelectOption key={item.value} value={item.value}>
                                  {item.label}
                                </SelectOption>
                              ))}
                            </SelectField>
                          </div>
                          <div className="min-w-[7rem] flex-1">
                            <InputField
                              label="数值"
                              value={draft.value}
                              onChange={(event) => { const value = event.target.value; return setBonusAt(index, { ...draft, value }); }}
                              placeholder={bonusHint}
                            />
                          </div>
                        </div>
                      );
                    })}

                    {eqOptions?.essences.length ? (
                      <fieldset className="border-ink/15 rounded border p-2">
                        <legend className="text-ink/60 px-1 text-xs">
                          器蕴（最多 2 条，效果已按内容包渲染）
                        </legend>
                        <div className="grid gap-0.5">
                          {eqOptions.essences.map((item) => {
                            const checked = essenceIds.includes(item.id);
                            return (
                              <label
                                key={item.id}
                                className={`flex items-start gap-2 rounded px-1 py-0.5 text-sm ${checked ? 'bg-ink/5' : ''}`}
                              >
                                <input
                                  type="checkbox"
                                  className="mt-1"
                                  checked={checked}
                                  onChange={(event) => {
                                    if (event.target.checked) {
                                      setEssenceIds((prev) =>
                                        prev.length >= 2
                                          ? prev
                                          : [...prev, item.id],
                                      );
                                    } else {
                                      setEssenceIds((prev) =>
                                        prev.filter((id) => id !== item.id),
                                      );
                                    }
                                  }}
                                />
                                <span className="text-ink w-[3.4rem] shrink-0">
                                  {item.name}
                                </span>
                                <span className="text-ink-secondary flex-1 text-[0.82rem] leading-snug">
                                  {item.description}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    ) : null}

                    {eqOptions?.arts.length ? (
                      <SelectField
                        label="器诀"
                        value={artId}
                        onValueChange={setArtId}
                        hint={
                          selectedArt
                            ? `战意 ${selectedArt.rageCost} · ${selectedArt.description}`
                            : '未选器诀（法器不携带主动技能）'
                        }
                      >
                        <SelectOption value="">无</SelectOption>
                        {eqOptions.arts.map((item) => (
                          <SelectOption key={item.id} value={item.id}>
                            {item.name}（战意 {item.rageCost}）
                          </SelectOption>
                        ))}
                      </SelectField>
                    ) : null}

                    {eqOptions?.inscriptions.length ? (
                      <fieldset className="border-ink/15 rounded border p-2">
                        <legend className="text-ink/60 px-1 text-xs">
                          阵法灵纹（双孔，每孔上限 {formationMaxLevel} 级）
                        </legend>
                        {[0, 1].map((index) => {
                          const draft =
                            index === 0 ? formationA : formationB;
                          const pattern = eqOptions.inscriptions.find(
                            (item) => item.id === draft.patternId,
                          );
                          const lv = Number(draft.level);
                          const validLv =
                            Number.isInteger(lv) && lv >= 1 && lv <= formationMaxLevel;
                          const effectText = !pattern
                            ? '空孔，不提供属性'
                            : validLv
                              ? `${PANEL_ATTR_LABELS[pattern.attr] ?? pattern.attr} +${
                                  pattern.valuePerLevel * lv
                                }（${pattern.valuePerLevel}/级 × ${lv} 级）`
                              : `${PANEL_ATTR_LABELS[pattern.attr] ?? pattern.attr} ${pattern.valuePerLevel}/级（等级需 1~${formationMaxLevel}）`;
                          return (
                            <div
                              key={index}
                              className="flex flex-wrap items-start gap-2 py-1"
                            >
                              <div className="min-w-[10rem] flex-1">
                                <SelectField
                                  label={`${index + 1} 孔阵纹`}
                                  value={draft.patternId}
                                  onValueChange={(value) =>
                                    setFormationAt(index, {
                                      ...draft,
                                      patternId: value,
                                    })
                                  }
                                >
                                  <SelectOption value="">空孔</SelectOption>
                                  {(eqOptions?.inscriptions ?? []).map(
                                    (item) => (
                                      <SelectOption key={item.id} value={item.id}>
                                        {item.name}
                                      </SelectOption>
                                    ),
                                  )}
                                </SelectField>
                              </div>
                              <div className="w-[5.5rem] shrink-0">
                                <InputField
                                  label="等级"
                                  value={draft.level}
                                  onChange={(event) => { const value = event.target.value; return setFormationAt(index, {
                                      ...draft,
                                      level: value,
                                    }); }}
                                  placeholder={`1~${formationMaxLevel}`}
                                />
                              </div>
                              <div
                                className={`flex-[2] pb-1.5 text-[0.82rem] leading-snug ${
                                  pattern && !validLv
                                    ? 'text-crimson'
                                    : 'text-ink-secondary'
                                }`}
                                style={{ minWidth: '9rem' }}
                              >
                                {effectText}
                              </div>
                            </div>
                          );
                        })}
                      </fieldset>
                    ) : null}
                  </>
                )}
              </fieldset>
            </>
          )}
          {error && <Notice tone="warning">{error}</Notice>}
        </div>
      </AdminDialog>
    </>
  );
}
