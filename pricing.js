'use strict';
const tariffs = (() => {
  const plans = [
    {months:1, title:'1 месяц', price:170},
    {months:3, title:'3 месяца', price:460},
    {months:6, title:'6 месяцев', price:870},
    {months:12, title:'1 год', price:1600}
  ];
  function quote(months, devices) {
    const plan = plans.find(p => p.months === months);
    if (!plan || !Number.isInteger(devices) || devices < 1 || devices > 10) throw Error('Invalid tariff');
    const extra = (devices-1)*50*months;
    return {...plan, devices, extra, total:plan.price+extra, saving:170*months-plan.price};
  }
  return {plans, quote};
})();
if (typeof module !== 'undefined') module.exports = tariffs;
