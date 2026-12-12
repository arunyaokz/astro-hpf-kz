import assert from 'node:assert/strict';
import test from 'node:test';
import {applyGuide, knownServices, planGuide} from '../src/freight-ui/guided-model.js';

const keys = ['from', 'to', 'cargo', 'weight', 'pieces', 'volume', 'dimensions', 'ready', 'window', 'service', 'notes'];
const data = (fields = {}, conflicts = []) => ({
  fields:{...Object.fromEntries(keys.map(key => [key, ''])), ...fields},
  conflicts,
  questions:[],
});
const size = (count = '') => ({length:'120', width:'80', height:'60', count});

test('chooses branch from explicit cargo in all three languages', () => {
  for (const [lang, equipment, racks, general] of [
    ['zh', '数控机床', '仓储货架', '机械配件'],
    ['en', 'Industrial equipment', 'Pallet racks', 'Forklift parts'],
    ['ru', 'Промышленное оборудование', 'Складские стеллажи', 'Запчасти для станков'],
  ]) {
    const common = ['weight', 'pieces', 'window', 'services', 'rows'];
    assert.deepEqual(planGuide(data({cargo:equipment}), lang), {kind:'equipment', missing:[...common, 'packaging', 'maxWeight', 'lifting']});
    assert.deepEqual(planGuide(data({cargo:racks}), lang), {kind:'racks', missing:[...common, 'longest', 'split']});
    assert.deepEqual(planGuide(data({cargo:general, notes:'Also mentions equipment and racks'}), lang), {kind:'general', missing:common});
  }
  assert.equal(planGuide(data({cargo:'Stainless steel brackets'}), 'en').kind, 'general');
  assert.equal(planGuide(data({cargo:'货架'}, [{key:'cargo', values:['机械', '货架']}]), 'zh').kind, 'general');
});

test('recognizes machine tools and keeps their standalone spare parts in general cargo', () => {
  for (const [lang, machines, parts] of [
    ['zh', ['数控车床', '立式铣床', '五轴加工中心'], ['数控车床配件', '机械设备的备件']],
    ['en', ['CNC lathe', 'Vertical milling machine', 'Machining centre'], ['Lathe spare parts', 'Parts for CNC lathes']],
    ['ru', ['Токарный станок с ЧПУ', 'Фрезерный станок', 'Обрабатывающий центр'], ['Запчасти для токарного станка', 'Комплектующие для обрабатывающего центра']],
  ]) {
    for (const cargo of machines) assert.equal(planGuide(data({cargo}), lang).kind, 'equipment', cargo);
    for (const cargo of parts) assert.equal(planGuide(data({cargo}), lang).kind, 'general', cargo);
  }
  assert.equal(planGuide(data({cargo:'Machinery and lathe spare parts'}), 'en').kind, 'equipment');
  assert.equal(planGuide(data({cargo:'Warehouse racking'}), 'en').kind, 'racks');
});

test('does not ask for known or disputed values', () => {
  const enquiry = data({
    cargo:'机械设备', pieces:'8 个木箱', window:'月底前', notes:'最重单件 350 kg，装车需要吊装',
  }, [{key:'weight', values:['5 t', '6 t']}, {key:'dimensions', values:['1 m', '2 m']}]);
  assert.deepEqual(planGuide(enquiry, 'zh'), {kind:'equipment', missing:['services']});
  const result = applyGuide(enquiry, {weight:'5', unit:'t', pieces:'9', rows:[size('8')], packaging:'paper', maxWeight:'500', lifting:'no'}, 'zh');
  assert.deepEqual(Object.keys(result.errors).sort(), ['lifting', 'maxWeight', 'packaging', 'pieces', 'rows', 'weight']);
  assert.deepEqual(result.fields, enquiry.fields);
  assert.equal(result.fields.weight, '');
});

test('leaves all eleven original strings alone when inputs are empty', () => {
  const enquiry = data({from:'Suzhou', to:'Almaty', cargo:'Machinery', weight:'3 t', notes:'Stacking not allowed\n'}, [{key:'window', values:['Feb', 'Mar']}]);
  Object.freeze(enquiry.fields);
  const result = applyGuide(enquiry, {weight:' ', unit:'kg', rows:[{}], services:[]}, 'en');
  assert.deepEqual(result, {fields:enquiry.fields, errors:{}});
  assert.deepEqual(Object.keys(result.fields), keys);
});

test('preserves explicit weight, decimal dimensions, two sizes and original notes', () => {
  const enquiry = data({cargo:'机器设备', service:'车运', notes:'不可堆叠'});
  const values = {
    weight:'1.500', unit:'t', pieces:'3', window:'2028-02-29', packaging:'wood',
    rows:[{length:'120,50', width:'60.0', height:'40', count:'2'}, size('1')],
    maxWeight:'750.20', lifting:'yes', services:['pickup', 'import', 'pickup'],
  };
  const result = applyGuide(enquiry, values, 'zh');
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.fields, {
    ...enquiry.fields, weight:'1.500 t', pieces:'3 件', window:'2028-02-29',
    dimensions:'120,50 × 60.0 × 40 cm (2 件) / 120 × 80 × 60 cm (1 件)',
    service:'车运、上门提货、进口清关', notes:'不可堆叠\n包装方式 — 木箱\n最重单件 — 750.20 kg\n吊装 — 需要',
  });
  assert.deepEqual(applyGuide(enquiry, values, 'zh'), result);
});

test('adds a packaging type without replacing a known generic package count', () => {
  const enquiry = data({cargo:'Equipment', pieces:'8 packages', service:'Collection'});
  const result = applyGuide(enquiry, {packaging:'carton', services:['pickup', 'delivery']}, 'en');
  assert.deepEqual(result.errors, {});
  assert.equal(result.fields.pieces, '8 packages');
  assert.equal(result.fields.notes, 'Packaging — Cartons');
  assert.equal(result.fields.service, 'Collection, Door delivery');
});

test('recognizes only explicit services and preserves the original phrases', () => {
  for (const [lang, service] of [
    ['zh', '需要进口报关和送货到门、无需上门提货'],
    ['en', 'We need import clearance and door-to-door delivery, no pickup'],
    ['ru', 'Нужно импортное таможенное оформление и доставка до двери, без забора груза'],
  ]) {
    const enquiry = data({service});
    assert.deepEqual(knownServices(enquiry), ['import', 'delivery']);
    assert.deepEqual(applyGuide(enquiry, {services:['import', 'delivery']}, lang), {fields:enquiry.fields, errors:{}});
    assert.ok(applyGuide(enquiry, {services:['export']}, lang).fields.service.startsWith(service));
  }
  const complete = data({service:'工厂提货、出口报关、进口清关、送货到门'});
  assert.deepEqual(knownServices(complete), ['pickup', 'export', 'import', 'delivery']);
  assert.ok(!planGuide(complete, 'zh').missing.includes('services'));
  assert.deepEqual(knownServices(data({service:'报关，可能需要送货到门'})), []);
});

test('validates absolute dates, numbers, locales and enum values', () => {
  const enquiry = data({cargo:'Excavator', ready:'2027-02-10'});
  for (const lang of ['zh', 'en', 'ru']) {
    const result = applyGuide(enquiry, {
      weight:'-5', unit:'kg', pieces:'2.5', window:'2027-02-30', rows:[{length:'Infinity', width:'80', height:'1'}],
      packaging:'pallets', maxWeight:'0', lifting:'true', services:['unknown'],
    }, lang);
    assert.deepEqual(Object.keys(result.errors).sort(), ['lifting', 'maxWeight', 'packaging', 'pieces', 'rows', 'services', 'weight', 'window']);
    assert.deepEqual(result.fields, enquiry.fields);
  }
  assert.match(applyGuide(enquiry, {weight:'1', unit:'lb'}, 'en').errors.unit, /kilograms/);
  assert.match(applyGuide(enquiry, {window:'2027-02-09'}, 'en').errors.window, /before/);
  for (const weight of ['NaN', '2e3', '123,456.7', '1 kg', '0', '+8']) {
    assert.ok(applyGuide(enquiry, {weight, unit:'kg'}, 'en').errors.weight, weight);
  }
});

test('compares precise comparable gross weight without inferring a total', () => {
  const enquiry = data({cargo:'Станок', weight:'1,0011 т'});
  assert.ok(applyGuide(enquiry, {maxWeight:'1001.10000000001'}, 'ru').errors.maxWeight);
  assert.equal(applyGuide(enquiry, {maxWeight:'1001.1000'}, 'ru').fields.notes, 'Самое тяжёлое место — 1001.1000 kg');
  assert.ok(applyGuide(data({cargo:'机械设备', weight:'总重：5 千克'}), {maxWeight:'5.1'}, 'zh').errors.maxWeight);
  assert.equal(applyGuide(data({cargo:'Machinery'}), {maxWeight:'2'}, 'en').fields.weight, '');
  assert.equal(applyGuide(data({cargo:'Machinery', weight:'8 to 10 tonnes'}), {maxWeight:'8001'}, 'en').fields.weight, '8 to 10 tonnes');
});

test('checks comparable package counts and accepts sizes without a count', () => {
  for (const [lang, pieces] of [['zh','4 个木箱'], ['en','4 wooden crates'], ['ru','4 грузовых места'], ['ru', '4 связки']]) {
    const enquiry = data({cargo:'Racks', pieces});
    assert.ok(applyGuide(enquiry, {rows:[size('3')]}, lang).errors.rows);
    assert.ok(applyGuide(enquiry, {rows:[size('5'), size()]}, lang).errors.rows);
    assert.deepEqual(applyGuide(enquiry, {rows:[size('2'), size('2')]}, lang).errors, {});
    assert.deepEqual(applyGuide(enquiry, {rows:[size('2'), size()]}, lang).errors, {});
  }
  assert.deepEqual(applyGuide(data({cargo:'Racks', pieces:'2 pallets and 1 bag'}), {rows:[size('2')]}, 'en').errors, {});
  assert.ok(applyGuide(data(), {pieces:'4', rows:[size('3')]}, 'ru').errors.rows);
  assert.ok(applyGuide(data(), {rows:[{count:'1'}]}, 'en').errors.rows);
});

test('keeps rack-specific information and excludes equipment-only fields', () => {
  const enquiry = data({cargo:'Складские стеллажи', notes:'Доставить на склад №2'});
  const result = applyGuide(enquiry, {longest:'310,5', split:'no'}, 'ru');
  assert.deepEqual(result.errors, {});
  assert.equal(result.fields.notes, 'Доставить на склад №2\nСамая длинная связка — 310,5 cm\nДоставка партиями — Не нужна');
  assert.ok(applyGuide(enquiry, {lifting:'yes'}, 'ru').errors.lifting);
});

test('errors on length overflow without truncating any data or applying part of it', () => {
  const enquiry = data({cargo:'Industrial machinery', notes:'n'.repeat(500), service:'s'.repeat(500)});
  const result = applyGuide(enquiry, {
    weight:'12', unit:'kg', lifting:'no', services:['delivery'], rows:Array.from({length:50}, () => size()),
  }, 'en');
  assert.deepEqual(Object.keys(result.errors).sort(), ['dimensions', 'notes', 'service']);
  assert.deepEqual(result.fields, enquiry.fields);
});
