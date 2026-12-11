/* Нейроцех — скрипты сайта
   1. Меню на мобильном
   2. Живой пример шлюза на первом экране
   3. Калькулятор экономии
   4. Форма заявки (без отправки — демо)
*/
{
  const $ = (id) => document.getElementById(id);
  const fmt = new Intl.NumberFormat('ru-RU');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. меню ---------- */
  const top = $('top');
  const burger = $('burger');
  burger.addEventListener('click', () => {
    const open = top.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  $('nav').addEventListener('click', (e) => {
    if (e.target.closest('a')) { top.classList.remove('open'); burger.setAttribute('aria-expanded', false); }
  });

  /* ---------- 2. шлюз ---------- */
  const pii = (t) => `<mark class="pii">${t}</mark>`;
  const tok = (t) => `<span class="tok">[${t}]</span>`;
  const MODELS = ['Claude', 'GPT', 'GigaChat', 'YandexGPT', 'Qwen, локально'];

  const SCENES = [
    {
      src: `<b>amoCRM, новая заявка.</b> Добрый день! Это ${pii('Марина Соколова')}, ${pii('ООО «Вектор»')}. Нужен счёт на 40 коробок и срок доставки в Казань. Телефон ${pii('+7 916 555-12-40')}.`,
      mask: `Добрый день! Это ${tok('ИМЯ_1')}, ${tok('КОМПАНИЯ_1')}. Нужен счёт на 40 коробок и срок доставки в Казань. Телефон ${tok('ТЕЛ_1')}.`,
      model: 'Claude',
      why: 'В облако уходит только обезличенный текст.',
      res: 'Черновик ответа и счёт в 1С готовы, имя и телефон подставлены обратно внутри контура. Менеджеру осталось нажать «Отправить».',
      log: [['14:02:11', 'найдено персональных данных: 3, заменены метками'], ['14:02:14', 'ответ модели получен, данные восстановлены'], ['14:02:14', 'за пределы компании ушло персональных данных: 0', 1]],
    },
    {
      src: `<b>Почта, скан договора.</b> Договор поставки № 118 с ${pii('ИП Ахмедов Р. Т.')}, ИНН ${pii('771255531040')}, сумма 1 240 000 ₽, отсрочка платежа 60 дней.`,
      mask: 'Маскирование не нужно: договор — коммерческая тайна, поэтому его читает модель на вашем сервере.',
      model: 'Qwen, локально',
      why: 'Модель работает на сервере компании, документ не покидает офис.',
      res: 'Реквизиты сверены с 1С. Найдено расхождение: отсрочка 60 дней вместо 30 по регламенту — юристу поставлена задача.',
      log: [['10:47:02', 'документ распознан, 4 страницы'], ['10:47:09', 'обработан локальной моделью'], ['10:47:09', 'внешних запросов: 0', 1]],
    },
    {
      src: `<b>Telegram, вопрос сотрудника.</b> Сколько дней отпуска у меня осталось и как перенести часть на сентябрь? — ${pii('Дмитрий Орлов')}, склад`,
      mask: `Сколько дней отпуска у меня осталось и как перенести часть на сентябрь? — ${tok('СОТРУДНИК_1')}, склад`,
      model: 'GigaChat',
      why: 'Кадровые данные обрабатываются в облаке в России.',
      res: 'Остаток — 9 дней, данные взяты из 1С:ЗУП. Порядок переноса — по пункту 4.2 положения об отпусках, заявление сформировано.',
      log: [['16:20:35', 'найдено персональных данных: 1, заменено меткой'], ['16:20:37', 'ответ со ссылкой на регламент'], ['16:20:37', 'за пределы РФ ушло данных: 0', 1]],
    },
  ];

  const gw = $('gw');
  const steps = [...gw.querySelectorAll('.gw-step')];
  const tabs = [...gw.querySelectorAll('.gw-tabs button')];
  let cur = 0;
  let timers = [];
  let auto = !reduce;

  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function render(i) {
    const s = SCENES[i];
    $('gw-src').innerHTML = s.src;
    $('gw-mask').innerHTML = s.mask;
    $('gw-chips').innerHTML = MODELS.map((m) => `<span${m === s.model ? ' class="sel"' : ''}>${m}</span>`).join('');
    $('gw-why').textContent = s.why;
    $('gw-res').textContent = s.res;
    $('gw-log').innerHTML = s.log.map(([t, txt, ok]) => `<div><time>${t}</time><span${ok ? ' class="ok"' : ''}>${txt}</span></div>`).join('');
    tabs.forEach((b, k) => b.setAttribute('aria-selected', k === i));
  }

  function play(i) {
    clear();
    cur = i;
    render(i);
    if (reduce) return;
    gw.classList.add('run');
    steps.forEach((el) => el.classList.remove('on'));
    steps.forEach((el, k) => later(() => el.classList.add('on'), 250 + k * 750));
    if (auto) later(() => play((cur + 1) % SCENES.length), 250 + steps.length * 750 + 4200);
  }

  tabs.forEach((b) => b.addEventListener('click', () => { auto = false; play(+b.dataset.i); }));

  // первая сцена уже в разметке целиком; анимация начинается через паузу
  if (!reduce) later(() => play(1), 5200);

  // не крутим анимацию, пока шлюз не на экране
  const gwObserver = new IntersectionObserver(([e]) => {
    if (!auto) return;
    if (!e.isIntersecting) clear();
    else if (!timers.length) later(() => play((cur + 1) % SCENES.length), 1200);
  });
  gwObserver.observe(gw);

  /* ---------- 3. калькулятор ---------- */
  const WEEKS = 4.33;      // недель в месяце
  const FTE_HOURS = 165;   // часов в полной ставке за месяц
  const ids = ['people', 'hours', 'rate', 'share'];
  const val = (k) => +$('c-' + k).value;

  function calc() {
    const people = val('people'), hours = val('hours'), rate = val('rate'), share = val('share') / 100;
    $('o-people').textContent = people;
    $('o-hours').textContent = hours;
    $('o-rate').textContent = fmt.format(rate) + ' ₽';
    $('o-share').textContent = val('share') + '%';

    const freed = people * hours * WEEKS * share;
    const money = Math.round(freed * rate / 1000) * 1000;
    const fte = freed / FTE_HOURS;

    $('r-money').textContent = fmt.format(money) + ' ₽';
    $('r-year').textContent = '≈ ' + fmt.format(Math.round(money * 12 / 10000) * 10000) + ' ₽ в год';
    $('r-hours').textContent = fmt.format(Math.round(freed));
    $('r-fte').textContent = (fte < 10 ? fte.toFixed(1).replace('.', ',') : Math.round(fte)) + ' ' + plural(fte, 'ставки', 'ставки', 'ставок');
    $('r-bar').style.setProperty('--w', (100 - share * 100) + '%');
  }
  function plural(n, one, few, many) {
    if (!Number.isInteger(n)) return few;
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
    return many;
  }
  ids.forEach((k) => $('c-' + k).addEventListener('input', calc));
  calc();

  /* ---------- 4. форма ---------- */
  const form = $('lead');
  const fail = (input, msg) => {
    const box = input.closest('.in');
    box.classList.toggle('bad', !!msg);
    box.querySelector('.err').textContent = msg || '';
    return !msg;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('f-name'), contact = $('f-contact'), agree = $('f-agree');
    let ok = fail(name, name.value.trim().length < 2 ? 'Напишите, как к вам обращаться' : '');
    const c = contact.value.trim();
    const okContact = c.replace(/\D/g, '').length >= 10 || /^@?[a-z0-9_]{4,}$/i.test(c);
    ok = fail(contact, okContact ? '' : 'Нужен телефон или ник в Telegram') && ok;
    $('f-agree-wrap').classList.toggle('bad', !agree.checked);
    ok = agree.checked && ok;
    if (!ok) { form.querySelector('.bad input, .bad textarea, .agree.bad input')?.focus(); return; }
    form.classList.add('sent');
  });
  form.addEventListener('input', (e) => {
    const box = e.target.closest('.in');
    if (box?.classList.contains('bad')) fail(e.target, '');
    if (e.target.id === 'f-agree') $('f-agree-wrap').classList.remove('bad');
  });

  $('year').textContent = new Date().getFullYear();
}
