// Keep every string with its corresponding shipment step in each language.
export const language = document.documentElement.lang.split('-')[0];
export const say = (zh,en,ru) => language === 'zh' ? zh : language === 'ru' ? ru : en;
export const labels = {
  from:say('起运地','Origin','Откуда'),
  to:say('目的地','Destination','Куда'),
  cargo:say('货物名称','Goods','Груз'),
  weight:say('总重','Total weight','Общий вес'),
  pieces:say('件数','Packages','Мест'),
  more:say('补充说明','Notes','Примечания')
};
export const title = say('运输方案','Freight enquiry','Заявка на перевозку');
export const closeLabel = say('关闭','Close','Закрыть');
export const fileTitle = say('上传装箱单','Add packing list','Загрузить упаковочный лист');
export const privateNote = say('填写联系方式并在下一页确认提交后，业务团队才会收到询价。','Your enquiry only reaches our team when you submit the contact form.','Менеджер получит заявку, только когда вы отправите форму с контактами.');
export const unsupported = say('暂时无法识别，请稍后重试或直接输入。','We couldn’t read this file. Try again or type the details.','Не удалось распознать файл. Попробуйте ещё раз или введите данные вручную.');
