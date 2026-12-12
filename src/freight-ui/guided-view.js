import { applyGuide, knownServices, planGuide } from './guided-model.js';

const actionCopy = {
  hint: ['不确定的项目可留空。', 'Leave any details you’re unsure about blank.', 'Если чего-то не знаете, оставьте поле пустым.'],
  rowTitle: ['包装规格', 'Package dimensions', 'Габариты мест'],
  rowHint: ['按包装后的尺寸填写。不同规格请分开添加，件数可留空。', 'Enter the packed dimensions. Add a row for each size. Package counts are optional.', 'Укажите габариты в упаковке. Для каждого размера добавьте строку. Число мест можно оставить пустым.'],
  row: ['规格', 'Size', 'Типоразмер'],
  add: ['添加规格', 'Add a size', 'Добавить размер'],
  remove: ['移除', 'Remove', 'Удалить'],
  apply: ['核对询价单', 'Review enquiry', 'Проверить заявку'],
  cancel: ['返回', 'Back', 'Назад'],
  unset: ['待确认', 'To be confirmed', 'Пока неизвестно'],
  yes: ['需要', 'Yes', 'Да'],
  no: ['不需要', 'No', 'Нет'],
};

const fieldCopy = {
  weight: ['整票毛重', 'Total gross weight', 'Общий вес брутто'],
  unit: ['重量单位', 'Weight unit', 'Единица веса'],
  pieces: ['包装总件数', 'Total packages', 'Всего грузовых мест'],
  window: ['期望到货日期', 'Requested delivery date', 'Желаемая дата доставки'],
  packaging: ['包装方式', 'Packaging', 'Упаковка'],
  maxWeight: ['最重单件毛重', 'Heaviest package', 'Вес самого тяжёлого места'],
  lifting: ['需要吊装吗？', 'Lifting equipment needed?', 'Нужен кран для погрузки или разгрузки?'],
  longest: ['最长一捆的长度', 'Longest bundle length', 'Длина самой длинной связки'],
  split: ['需要分批送达吗？', 'Staggered delivery needed?', 'Доставить несколькими партиями?'],
  services: ['还需要哪些服务？', 'Additional services', 'Дополнительные услуги'],
  length: ['长', 'Length', 'Длина'],
  width: ['宽', 'Width', 'Ширина'],
  height: ['高', 'Height', 'Высота'],
  count: ['件数', 'Packages', 'Мест'],
};

const packagingCopy = {
  wood: ['木箱', 'Wooden crates', 'Деревянные ящики'],
  carton: ['纸箱', 'Cartons', 'Картонные коробки'],
  pallet: ['托盘', 'Pallets', 'Палеты'],
  bare: ['裸装', 'Unpacked', 'Без упаковки'],
  other: ['其他', 'Other', 'Другое'],
};

const serviceCopy = {
  pickup: ['提货', 'Pickup', 'Забор груза'],
  export: ['出口报关', 'Export clearance', 'Оформление экспорта'],
  import: ['进口清关', 'Import clearance', 'Оформление импорта'],
  delivery: ['送货到门', 'Final delivery', 'Доставка до адреса'],
};

const units = {
  kg: ['kg', 'kg', 'кг'],
  t: ['t', 't', 'т'],
  cm: ['cm', 'cm', 'см'],
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function mountGuide(container, { data, lang, values, onApply, onCancel }) {
  const { missing } = planGuide(data, lang);
  const locale = lang?.toLowerCase().split('-')[0];
  const language = locale === 'zh' ? 0 : locale === 'ru' ? 2 : 1;
  const tr = translations => translations[language];
  const shown = new Set(missing);
  const guide = element('div', 'freight-guide');
  const fields = element('div', 'guide-fields');
  const errors = element('div', 'guide-errors');
  errors.tabIndex = -1;
  const alert = element('p', 'guide-announce');
  alert.setAttribute('role', 'alert');
  const controls = new Map();
  const fieldErrors = new Map();
  const errorKey = key => ({ unit: 'weight', dimensions: 'rows', service: 'services' })[key] ?? key;

  function clearError(key) {
    const name = errorKey(key);
    fieldErrors.get(name)?.replaceChildren();
    controls.get(name)?.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
    alert.replaceChildren();
  }

  function attachError(key, section) {
    const feedback = element('p', 'guide-error');
    feedback.id = 'freight-guide-error-' + key;
    section.append(feedback);
    controls.set(key, section);
    fieldErrors.set(key, feedback);
  }

  function associateError(control, key) {
    control.setAttribute('aria-describedby', 'freight-guide-error-' + errorKey(key));
  }

  function button(action, label, className) {
    const control = element('button', className, label);
    control.type = 'button';
    control.dataset.guide = action;
    return control;
  }

  function inputField(key, { source = values, type = 'text', mode = 'decimal', unit, onInput, row } = {}) {
    const field = element('label', 'guide-field');
    const label = element('span', 'guide-label', tr(fieldCopy[key]));
    const wrap = element('span', 'guide-input-wrap');
    const input = element('input', 'guide-input');
    input.name = key;
    input.type = type;
    input.autocomplete = 'off';
    if (type === 'text') input.inputMode = mode;
    input.value = source[key] ?? '';
    associateError(input, row ? 'rows' : key);
    input.addEventListener('input', () => {
      source[key] = input.value;
      onInput?.();
      clearError(row ? 'rows' : key);
    });
    wrap.append(input);
    if (unit) {
      const unitLabel = element('span', 'guide-unit', tr(units[unit]));
      wrap.classList.add('guide-with-unit');
      wrap.append(unitLabel);
    }
    field.append(label, wrap);
    return { field, input, wrap };
  }

  function weightField() {
    const unit = element('select', 'guide-input');
    unit.name = 'unit';
    unit.setAttribute('aria-label', tr(fieldCopy.unit));
    associateError(unit, 'unit');
    for (const key of ['kg', 't']) unit.add(new Option(tr(units[key]), key));
    unit.value = values.unit || 'kg';
    unit.addEventListener('change', () => {
      values.unit = unit.value;
      clearError('weight');
    });
    const { input, wrap } = inputField('weight', { onInput: () => { values.unit = unit.value; } });
    const field = element('div', 'guide-field');
    const label = element('label', 'guide-label', tr(fieldCopy.weight));
    input.id = 'freight-guide-weight';
    label.htmlFor = input.id;
    wrap.classList.add('guide-weight');
    wrap.append(unit);
    field.append(label, wrap);
    return field;
  }

  function yesNo(key) {
    const field = element('label', 'guide-field');
    const select = element('select', 'guide-input');
    select.name = key;
    associateError(select, key);
    select.add(new Option(tr(actionCopy.unset), ''));
    for (const value of ['yes', 'no']) select.add(new Option(tr(actionCopy[value]), value));
    select.value = values[key] ?? '';
    select.addEventListener('change', () => {
      values[key] = select.value;
      clearError(key);
    });
    field.append(element('span', 'guide-label', tr(fieldCopy[key])), select);
    return field;
  }

  function choices(key, items, multiple = false) {
    const group = element('fieldset', 'guide-choices');
    group.append(element('legend', 'guide-label', tr(fieldCopy[key])));
    const list = element('div', 'guide-pills');
    const options = Object.entries(items);
    if (!multiple) options.push(['', actionCopy.unset]);
    for (const [value, copy] of options) {
      const label = element('label', 'guide-pill');
      const input = element('input');
      input.type = multiple ? 'checkbox' : 'radio';
      input.name = key;
      input.value = value;
      input.checked = multiple ? values[key]?.includes(value) : (values[key] ?? '') === value;
      associateError(input, key);
      input.addEventListener('change', () => {
        values[key] = multiple
          ? Array.from(list.querySelectorAll('input:checked'), option => option.value)
          : input.value;
        clearError(key);
      });
      label.append(input, element('span', '', tr(copy)));
      list.append(label);
    }
    group.append(list);
    return group;
  }

  function specifications() {
    const details = element('details', 'guide-spec');
    const rows = Array.isArray(values.rows) && values.rows.length ? values.rows : [{}];
    const summary = element('summary', 'guide-label', tr(actionCopy.rowTitle));
    summary.dataset.guide = 'dimensions';
    const list = element('div', 'guide-spec-list');
    const add = button('add', tr(actionCopy.add), 'guide-add');
    details.open = rows.some(row => Object.values(row).some(Boolean));
    details.append(summary, element('p', 'guide-spec-hint', tr(actionCopy.rowHint)), list, add);

    function renderRows() {
      list.replaceChildren();
      rows.forEach((row, index) => {
        const entry = element('div', 'guide-spec-row');
        entry.dataset.guideRow = '';
        const rowTitle = tr(actionCopy.row) + ' ' + (index + 1);
        const head = element('div', 'guide-spec-head');
        const remove = button('remove', tr(actionCopy.remove), 'fe-link');
        remove.setAttribute('aria-label', tr(actionCopy.remove) + ' — ' + rowTitle);
        remove.addEventListener('click', () => {
          rows.splice(index, 1);
          values.rows = rows;
          clearError('rows');
          renderRows();
          const removeButtons = list.querySelectorAll('[data-guide="remove"]');
          (removeButtons[Math.min(index, removeButtons.length - 1)] || add).focus();
        });
        head.append(element('span', '', rowTitle), remove);
        const sizes = element('div', 'guide-size-fields');
        for (const name of ['length', 'width', 'height', 'count']) {
          const { field, input } = inputField(name, {
            source: row,
            row: true,
            mode: name === 'count' ? 'numeric' : 'decimal',
            unit: name === 'count' ? undefined : 'cm',
            onInput: () => { values.rows = rows; },
          });
          input.setAttribute('aria-label', tr(fieldCopy[name]) + (name === 'count' ? '' : ' (' + tr(units.cm) + ')') + ' — ' + rowTitle);
          sizes.append(field);
        }
        entry.append(head, sizes);
        list.append(entry);
      });
    }

    add.addEventListener('click', () => {
      rows.push({});
      values.rows = rows;
      clearError('rows');
      renderRows();
      list.lastElementChild.querySelector('input').focus();
    });
    renderRows();
    attachError('rows', details);
    guide.append(details);
  }

  function addField(key, create, target = fields) {
    if (!shown.has(key)) return;
    const block = element('div', 'guide-block');
    block.append(create());
    attachError(key, block);
    target.append(block);
  }

  guide.append(element('p', 'guide-hint', tr(actionCopy.hint)), fields);
  addField('weight', weightField);
  addField('pieces', () => inputField('pieces', { mode: 'numeric' }).field);
  addField('window', () => inputField('window', { type: 'date' }).field);
  addField('maxWeight', () => inputField('maxWeight', { unit: 'kg' }).field);
  addField('longest', () => inputField('longest', { unit: 'cm' }).field);
  addField('lifting', () => yesNo('lifting'));
  addField('split', () => yesNo('split'));
  if (shown.has('rows')) specifications();

  const options = element('div', 'guide-additional');
  addField('packaging', () => choices('packaging', packagingCopy), options);
  addField('services', () => {
    const known = new Set(knownServices(data));
    const remaining = Object.fromEntries(Object.entries(serviceCopy).filter(([key]) => !known.has(key)));
    return choices('services', remaining, true);
  }, options);
  if (options.childElementCount) guide.append(options);

  const footer = element('div', 'fe-row fe-actions guide-footer');
  const cancel = button('cancel', tr(actionCopy.cancel), 'fe-link');
  const apply = button('apply', tr(actionCopy.apply), 'fe-primary');
  cancel.addEventListener('click', () => onCancel());
  apply.addEventListener('click', () => {
    for (const key of fieldErrors.keys()) clearError(key);
    errors.replaceChildren();
    const result = applyGuide(data, values, lang);
    const messages = Object.entries(result.errors);
    if (!messages.length) {
      onApply(result.fields);
      return;
    }
    let first;
    for (const [key, message] of messages) {
      const name = errorKey(key);
      const feedback = fieldErrors.get(name);
      const block = controls.get(name);
      if (!block) {
        errors.append(element('p', 'guide-error', message));
        continue;
      }
      if (name === 'rows') block.open = true;
      feedback.append(element('span', '', message));
      const inputs = block.querySelectorAll('input, select');
      for (const input of inputs) input.setAttribute('aria-invalid', 'true');
      first ??= block.querySelector(name === 'rows' ? 'summary' : 'input, select');
    }
    alert.textContent = messages.map(([, message]) => message).join(' ');
    (first || errors).focus();
  });
  footer.append(cancel, apply);
  guide.append(errors, alert, footer);
  container.replaceChildren(guide);
}
