export function isHolidaySeason(now = Date.now()) {
  return now >= Date.parse("2026-12-04T00:00:00+05:00") && now < Date.parse("2027-01-08T00:00:00+05:00");
}
export const holidayGreeting = {
  zh: "圣诞快乐，新年平安",
  en: "Merry Christmas & Happy New Year",
  ru: "С Новым годом и Рождеством!",
  kk: "Жаңа жыл және Рождество құтты болсын!",
};
