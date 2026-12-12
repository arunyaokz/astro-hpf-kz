// Work with the existing enquiry shape. Guided answers are a fresh merge on every review.
const fieldKeys = ['from', 'to', 'cargo', 'weight', 'pieces', 'volume', 'dimensions', 'ready', 'window', 'service', 'notes'];
const rack = /货架|\b(?:racks?|racking|shelving)\b|стеллаж/iu;
const zhEquipment = String.raw`(?:设备|机械|机床|车床|铣床|钻床|镗床|磨床|加工中心|叉车|挖掘机)`;
const enEquipment = String.raw`\b(?:machinery|machines?|equipment|lathes?|milling machines?|machining cent(?:er|re)s?|turning cent(?:er|re)s?|cnc mills?|forklifts?|excavators?)\b`;
const ruEquipment = String.raw`(?:оборудован\p{L}*|(?:токарн\p{L}*|фрезерн\p{L}*|сверлильн\p{L}*)\s+(?:стан(?:ок|к)\p{L}*|центр\p{L}*)|обрабатывающ\p{L}*\s+центр\p{L}*|стан(?:ок|к)\p{L}*|спецтехник\p{L}*)`;
const equipment = new RegExp([zhEquipment, enEquipment, ruEquipment].join('|'), 'iu');
const enParts = String.raw`\b(?:(?:spare|replacement)\s+)?parts\b`;
const standaloneParts = new RegExp([
  String.raw`${zhEquipment}+的?(?:零件|配件|备件)`,
  String.raw`${enEquipment}[ -]+${enParts}`,
  String.raw`${enParts}\s+for\s+(?:(?:a|an|the|cnc)\s+)*${enEquipment}`,
  String.raw`(?:запчаст|детал|комплектующ)\p{L}*\s+(?:для\s+)?${ruEquipment}`,
].join('|'), 'giu');
const packagingInPieces = /木箱|纸箱|托盘|无包装|裸装|[包捆袋桶]$|\b(?:crates?|cartons?|pallets?|bags?|bundles?|drums?|unpacked)\b|деревянн|картон|паллет|поддон|мешк|без упаковки/iu;
const knownInNotes = {
  packaging: /木箱|纸箱|托盘|裸装|包装方式\s*[—:：]|\b(?:packed in|wooden crates?|cardboard cartons?|on pallets|unpacked|packaging\s*[—:])|деревянн\p{L}* ящик|картон\p{L}* короб|на поддон|без упаковки|упаковка\s*[—:]/iu,
  maxWeight: /(?:最重单件|单件最重)[^\d]{0,12}\d|\bheaviest (?:packed )?(?:unit|package)[^\d]{0,24}\d|сам\p{L}* тяж[её]л\p{L}* мест\p{L}*[^\d]{0,24}\d/iu,
  lifting: /(?:需要|需|无需|不用|不需)吊装|吊装\s*[—:：]\s*(?:需要|不需要)|\b(?:lifting|crane) (?:is )?(?:needed|required|not required)|\b(?:no|requires?) (?:a )?(?:crane|lifting)|(?:нужен|нужна|потребуется|не нужен) (?:грузовой )?кран|подъём груза\s*[—:]\s*(?:нужен|не нужен)/iu,
  longest: /最长(?:一)?捆[^\d]{0,12}\d|\blongest (?:packed )?bundle[^\d]{0,24}\d|сам\p{L}* длинн\p{L}* связк\p{L}*[^\d]{0,24}\d/iu,
  split: /(?:无需|不需要|不用|需要|须|要)分批(?:送达|交货)|分批(?:送达|交货)\s*[—:：]\s*(?:需要|不需要)|\b(?:split delivery|delivery in batches)\s*(?:[—:]\s*)?(?:needed|required|not required|yes|no)|\b(?:no|needs?) (?:a )?split delivery\b|доставка партиями\s*(?:[—:]\s*)?(?:нужна|не нужна)|(?:нужна|не нужна) доставка партиями/iu,
};

const translations = {
  changed: ['请在原询价中确认或修改已有信息。', 'Confirm or edit this detail in the enquiry.', 'Подтвердите или исправьте это значение в заявке.'],
  positive: ['请输入大于 0 的数字。可以用小数点或小数逗号。', 'Enter a number greater than zero. Use a decimal point or comma.', 'Введите число больше нуля. Дробную часть можно отделить запятой или точкой.'],
  whole: ['请输入大于 0 的整数。', 'Enter a whole number greater than zero.', 'Введите целое число больше нуля.'],
  unit: ['请选择公斤或吨。', 'Choose kilograms or tonnes.', 'Выберите килограммы или тонны.'],
  date: ['请输入有效的到达日期。', 'Enter a valid delivery date.', 'Укажите действительную дату доставки.'],
  dateOrder: ['到达日期不能早于备货日期。', 'Delivery cannot be before the cargo is ready.', 'Дата доставки не может быть раньше даты готовности груза.'],
  choice: ['请选择列表中的有效选项。', 'Choose a value from the list.', 'Выберите вариант из списка.'],
  row: ['每组规格须填写大于 0 的长、宽、高，件数可留空或填正整数。', 'Enter a positive length, width and height for each size. Package count is optional and must be a positive whole number.', 'Для каждого размера укажите длину, ширину и высоту больше нуля. Количество мест можно оставить пустым или указать целым числом больше нуля.'],
  rowCount: ['规格件数与整票件数不一致，请核对。', 'Check the package counts. The sizes and shipment total do not add up.', 'Сверьте количество мест по размерам с общим количеством мест в отправке.'],
  heaviest: ['最重单件不能超过整票毛重。', 'The heaviest package cannot weigh more than the entire shipment.', 'Самое тяжёлое место не может весить больше всего груза.'],
  length: ['合并后超过 500 字，请减少补充项或在询价单中修改。', 'These additions exceed 500 characters. Remove an entry or edit the enquiry.', 'Поле с дополнениями превышает 500 знаков. Уберите часть дополнений или исправьте текст в заявке.'],
  wood: ['木箱', 'Wooden crates', 'Деревянные ящики'],
  carton: ['纸箱', 'Cartons', 'Картонные коробки'],
  pallet: ['托盘', 'Pallets', 'Поддоны'],
  bare: ['裸装', 'Unpacked', 'Без упаковки'],
  other: ['其他包装', 'Other packaging', 'Другая упаковка'],
  packages: ['件', 'packages', 'груз. мест'],
  onePackage: ['件', 'package', 'грузовое место'],
  packaging: ['包装方式', 'Packaging', 'Упаковка'],
  maxWeight: ['最重单件', 'Heaviest package', 'Самое тяжёлое место'],
  lifting: ['吊装', 'Lifting', 'Подъём груза'],
  longest: ['最长一捆', 'Longest packed bundle', 'Самая длинная связка'],
  split: ['分批送达', 'Split delivery', 'Доставка партиями'],
  yes: ['需要', 'Needed', 'Нужен'],
  no: ['不需要', 'Not required', 'Не нужен'],
  splitYes: ['需要', 'Needed', 'Нужна'],
  splitNo: ['不需要', 'Not required', 'Не нужна'],
  pickup: ['上门提货', 'Collection', 'Забор груза'],
  export: ['出口报关', 'Export customs clearance', 'Экспортное оформление'],
  import: ['进口清关', 'Import customs clearance', 'Импортное оформление'],
  delivery: ['送货到门', 'Door delivery', 'Доставка до двери'],
};

const packChoices = ['wood', 'carton', 'pallet', 'bare', 'other'];
const serviceAliases = {
  pickup: /^(?:(?:上门|上厂|工厂|仓库)提货|提货|(?:cargo )?(?:pick[ -]?up|collection)(?: (?:from (?:the )?(?:factory|warehouse)|at origin))?|забор груза(?: со склада| с завода)?)$/iu,
  export: /^(?:(?:中国|起运地)?出口(?:报关|清关)|export (?:customs clearance|clearance|customs declaration)|экспортное (?:таможенное )?оформление|таможенное оформление экспорта)$/iu,
  import: /^(?:(?:哈国|哈萨克斯坦|目的地)?进口(?:报关|清关)|import (?:customs clearance|clearance|customs declaration)|импортное (?:таможенное )?оформление|таможенное оформление импорта)$/iu,
  delivery: /^(?:送货到门|送货上门|到门配送|送到门|门到门(?:配送|送货)|door(?:-to-door)? delivery|delivery to (?:the )?door|доставка до двери)$/iu,
};
const serviceChoices = Object.keys(serviceAliases);
const direct = {weight:'weight', pieces:'pieces', window:'window', rows:'dimensions'};
const extras = {equipment:['packaging', 'maxWeight', 'lifting'], racks:['longest', 'split'], general:[]};

const getFields = data => Object.fromEntries(fieldKeys.map(key =>
  [key, typeof data?.fields?.[key] === 'string' ? data.fields[key] : '']
));
const conflictKeys = data => new Set(data?.conflicts?.map(conflict => conflict.key));
const present = value => value !== undefined && value !== null && !(typeof value === 'string' && !value.trim());
const numeric = value => typeof value === 'string' ? value.trim() : '';
const decimal = value => /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value) && Number.isFinite(Number(value.replace(',', '.'))) && Number(value.replace(',', '.')) > 0;
const integer = value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
const isoDate = value => typeof value === 'string' && /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value) &&
  new Date(value).toJSON()?.slice(0, 10) === value;
const translator = lang => {
  const locale = lang?.toLowerCase().split('-')[0];
  const index = locale === 'zh' ? 0 : locale === 'ru' ? 2 : 1;
  return key => translations[key][index];
};

export function knownServices(data) {
  if (conflictKeys(data).has('service')) return [];
  const clauses = (data?.fields?.service || '').split(/[、,，;；。\n+]+/u);
  const explicit = new Set();
  for (const clause of clauses) {
    // A negated, conditional or uncertain clause cannot mark a service as confirmed.
    if (/不|无需|待定|可能|是否|如果|可选|\b(?:no|not|if|maybe|optional|unsure|depending)\b|(?:^|\s)(?:не|без|если|возможно)(?=\s|$)/iu.test(clause)) continue;
    const names = clause.split(/以及|并且|和|及|\s+(?:and|и|а также)\s+/iu);
    for (const name of names) {
      const value = name.trim().replace(/^(?:请(?:安排)?|需要|要求|(?:need|please arrange|we need)\s+|(?:нужны?|нужно|требуется|требуются)\s+)/iu, '')
        .replace(/[.!！]+$/u, '').trim();
      for (const key of serviceChoices) {
        if (serviceAliases[key].test(value)) explicit.add(key);
      }
    }
  }
  return [...explicit];
}

export function planGuide(data, lang) {
  const fields = getFields(data);
  const conflicts = conflictKeys(data);
  const cargo = conflicts.has('cargo') ? '' : fields.cargo;
  const kind = rack.test(cargo) ? 'racks' : equipment.test(cargo.replace(standaloneParts, '')) ? 'equipment' : 'general';
  const missing = ['weight', 'pieces', 'window'].filter(key => !fields[key].trim() && !conflicts.has(key));
  if (!conflicts.has('service') && knownServices(data).length < serviceChoices.length) missing.push('services');
  if (!fields.dimensions.trim() && !conflicts.has('dimensions')) missing.push('rows');
  if (!conflicts.has('notes')) {
    for (const key of extras[kind]) {
      if (key === 'packaging' && (conflicts.has('pieces') || packagingInPieces.test(fields.pieces))) continue;
      if (!knownInNotes[key].test(fields.notes)) missing.push(key);
    }
  }
  return {kind, missing};
}

function simplePackageCount(pieces) {
  // Ranges, mixed packages and cargo units such as machines or rolls are not totals.
  const match = pieces.trim().match(/^([1-9]\d*)\s*(?:件|个?(?:木箱|纸箱|箱|木?托盘|包|捆|袋|桶)|packages?|pcs?\.?|pieces?|(?:wooden )?crates?|boxes|box|pallets?|cartons?|bags?|bundles?|drums?|(?:грузовых |груз\. )?мест(?:о|а)?|(?:деревянных )?ящик(?:а|ов)?|короб(?:ка|ки|ок)|поддон(?:а|ов)?|паллет(?:а|ы)?|связ(?:ка|ки|ок))?$/iu);
  return match && integer(match[1]) ? BigInt(match[1]) : null;
}

function grossWeight(weight) {
  const match = weight.trim().match(/^(?:(?:整票毛重|总毛重|总重量?|毛重|total(?: gross)? weight|gross weight|общий вес|вес брутто)\s*[:：—]?\s*)?(\d+(?:[.,]\d+)?|[.,]\d+)\s*(kg|kgs|kilograms?|公斤|千克|кг|t|metric tons?|tonnes?|吨|т|тонн[аы]?)$/iu);
  if (!match || !decimal(match[1])) return null;
  const tonnes = !/^(?:kgs?|kilograms?|公斤|千克|кг)$/iu.test(match[2]);
  return {text:match[1], tonnes};
}

function exceedsGross(maxWeight, gross) {
  // Compare decimal quantities without rounding across the kg / t conversion.
  const parts = text => text.split(/[.,]/);
  const [maxInteger, maxFraction = ''] = parts(maxWeight);
  const [totalInteger, totalFraction = ''] = parts(gross.text);
  const scale = Math.max(maxFraction.length, totalFraction.length);
  const max = BigInt(maxInteger + maxFraction.padEnd(scale, '0'));
  const total = BigInt(totalInteger + totalFraction.padEnd(scale, '0'));
  return max > total * (gross.tonnes ? 1000n : 1n);
}

function formatRows(rows, pieces, t) {
  if (!Array.isArray(rows)) return {error:t('row')};
  const rendered = [];
  let allCounted = true;
  let count = 0n;
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return {error:t('row')};
    const sizes = ['length', 'width', 'height'].map(key => numeric(row[key]));
    const countText = numeric(row.count);
    if (!['length', 'width', 'height', 'count'].some(key => present(row[key]))) continue;
    if (!sizes.every(decimal) || (present(row.count) && !integer(countText))) return {error:t('row')};
    if (countText) count += BigInt(countText);
    else allCounted = false;
    const suffix = countText ? ' (' + countText + ' ' + t(Number(countText) === 1 ? 'onePackage' : 'packages') + ')' : '';
    rendered.push(sizes.join(' × ') + ' cm' + suffix);
  }
  const total = simplePackageCount(pieces);
  if (total !== null && rendered.length && (count > total || (allCounted && count !== total))) return {error:t('rowCount')};
  return {value:rendered.join(' / ')};
}

export function applyGuide(data, values = {}, lang) {
  const original = getFields(data);
  const fields = {...original};
  const errors = {};
  const conflicts = conflictKeys(data);
  const {missing} = planGuide(data, lang);
  const open = key => missing.includes(key);
  const t = translator(lang);
  const error = (key, text) => {errors[key] = t(text);};
  const write = (control, value) => {
    if (!open(control)) error(control, 'changed');
    else fields[direct[control]] = value;
  };
  const append = (key, text, divider) => {
    if (!text) return;
    const joined = [fields[key], text].filter(Boolean).join(divider);
    if (joined.length > 500) error(key, 'length');
    else fields[key] = joined;
  };

  if (present(values.weight)) {
    const value = numeric(values.weight);
    if (!decimal(value)) error('weight', 'positive');
    else if (!['kg', 't'].includes(values.unit)) error('unit', 'unit');
    else write('weight', value + ' ' + values.unit);
  }
  if (present(values.pieces)) {
    const value = numeric(values.pieces);
    if (!integer(value)) error('pieces', 'whole');
    else write('pieces', value + ' ' + t(Number(value) === 1 ? 'onePackage' : 'packages'));
  }
  if (present(values.window)) {
    if (!isoDate(values.window)) error('window', 'date');
    else if (!conflicts.has('ready') && isoDate(original.ready) && values.window < original.ready) error('window', 'dateOrder');
    else write('window', values.window);
  }
  if (present(values.rows)) {
    const {value, error:rowError} = formatRows(values.rows, conflicts.has('pieces') ? '' : fields.pieces, t);
    if (rowError) errors.rows = rowError;
    else if (value) write('rows', value);
  }
  if (present(values.services) && (!Array.isArray(values.services) || values.services.length)) {
    if (conflicts.has('service')) error('services', 'changed');
    else if (!Array.isArray(values.services) || !values.services.every(choice => serviceChoices.includes(choice))) error('services', 'choice');
    else {
      const existing = new Set(knownServices(data));
      const additions = [...new Set(values.services)].filter(choice => !existing.has(choice)).map(t);
      const divider = lang?.toLowerCase().split('-')[0] === 'zh' ? '、' : ', ';
      append('service', additions.join(divider), divider);
    }
  }

  const notes = [];
  for (const key of ['packaging', 'maxWeight', 'lifting', 'longest', 'split']) {
    if (!present(values[key])) continue;
    if (!open(key)) {
      error(key, 'changed');
      continue;
    }
    const value = numeric(values[key]);
    let text;
    if (key === 'maxWeight' || key === 'longest') {
      if (!decimal(value)) {
        error(key, 'positive');
        continue;
      }
      const gross = key === 'maxWeight' && !conflicts.has('weight') && grossWeight(fields.weight);
      if (gross && exceedsGross(value, gross)) {
        error(key, 'heaviest');
        continue;
      }
      text = value + (key === 'maxWeight' ? ' kg' : ' cm');
    } else {
      if (!(key === 'packaging' ? packChoices : ['yes', 'no']).includes(value)) {
        error(key, 'choice');
        continue;
      }
      text = t(key === 'split' ? (value === 'yes' ? 'splitYes' : 'splitNo') : value);
    }
    notes.push(t(key) + ' — ' + text);
  }
  append('notes', notes.join('\n'), '\n');

  for (const key of ['weight', 'pieces', 'dimensions', 'window']) {
    if (fields[key] !== original[key] && fields[key].length > 500) error(key, 'length');
  }
  return {fields:Object.keys(errors).length ? original : fields, errors};
}
