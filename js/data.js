/* Shared demo data for the website, admin panel and member app.
   Everything lives in this browser's localStorage. There is no server.
   GYM holds real public details. Members, payments and prices are SAMPLE data. */
(function () {
  const KEY = 'sgfit.v2';
  const GYM = {
    name: 'SG Fitness Gym',
    phones: ['9286335622', '9720487777'],
    whatsapp: '919286335622',
    address: ['2nd Floor, DC Nand Plaza', 'Above Domino’s, opp. Punjab National Bank', 'Sadar Bazar, Agra 282001'],
    map: 'https://www.google.com/maps/search/?api=1&query=SG+Fitness+Gym+DC+Nand+Plaza+Sadar+Bazar+Agra',
    instagram: 'https://www.instagram.com/sg_fitness_gym_official/'
  };

  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const day = (n = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (s, m) => {
    const d = new Date(s + 'T12:00'), date = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + m);
    d.setDate(Math.min(date, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return iso(d);
  };
  const daysTo = s => Math.round((new Date(s + 'T12:00') - new Date(day() + 'T12:00')) / 864e5);

  function seed() {
    let s = 7; // fixed seed, so every demo starts the same
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const names = ['Aarav Sharma', 'Priya Verma', 'Rohit Yadav', 'Neha Agarwal', 'Vikas Chauhan', 'Simran Kaur', 'Aman Gupta', 'Kajal Rathore',
      'Imran Khan', 'Shreya Jain', 'Deepak Solanki', 'Anjali Singh', 'Mohit Bansal', 'Pooja Tomar', 'Karan Malhotra', 'Ritika Saxena',
      'Sandeep Kushwaha', 'Nidhi Goyal', 'Arjun Parmar', 'Tanya Mittal', 'Faizan Ali', 'Megha Dixit'];
    const goals = ['Weight loss', 'Weight gain', 'Strength', 'General fitness'];
    const prices = { 1: 1200, 3: 3000, 6: 5400, 12: 9000 };
    const terms = [1, 3, 1, 6, 3, 1, 12, 3, 1, 1, 6, 3, 1, 3, 12, 1, 3, 1, 6, 1, 3, 1];
    const left = [3, 41, -2, 128, 5, 12, 310, 22, 1, 19, 131, 60, -6, 35, 318, 25, 6, 8, 140, 15, 48, 27];
    const payments = [];
    const members = names.map((name, i) => {
      const end = day(left[i]), start = addMonths(end, -terms[i]);
      const visits = [];
      for (let k = 42; k >= 0; k--) {
        const on = i === 0 ? ![0, 6, 13, 17, 20, 27, 34].includes(k) : rnd() < 0.3 + (i % 5) * 0.11;
        if (on && k <= 0 - daysTo(start)) visits.push(day(-k));
      }
      if (left[i] < 0) while (visits.length && daysTo(visits[visits.length - 1]) > left[i]) visits.pop();
      const m = { id: 'SG-' + (1001 + i), name, phone: '00000 ' + String(10001 + i * 37), term: terms[i], start, end, goal: goals[i % 4], batch: i % 2 && i % 3 ? 'Women’s batch' : i % 3 ? 'Evening' : 'Morning', visits };
      payments.push({ id: 'P' + i, member: m.id, amount: prices[terms[i]], date: day(-Math.min(55, Math.floor(rnd() * 52))), mode: ['UPI', 'Cash', 'UPI', 'Card'][i % 4] });
      return m;
    });
    members[1].custom = { 3: 2700 };
    payments.push({ id: 'P90', member: 'SG-1005', amount: prices[3], term: 3, date: day(), mode: 'UPI', ref: 'DEMO-12891', status: 'pending' });
    const hours = [6, 6, 7, 7, 7, 8, 9, 17, 18, 18, 19];
    const today = members.filter(m => m.visits.includes(day())).map((m, i) => ({ member: m.id, hour: hours[i % hours.length] }));
    return {
      prices, open: '06:00', close: '21:30',
      members, payments: payments.sort((a, b) => b.date.localeCompare(a.date)), today: { date: day(), list: today },
      leads: [
        { id: 'L1', name: 'Harsh Vardhan', phone: '00000 20011', goal: 'Weight gain', note: 'Asked about evening slot', status: 'new', date: day() },
        { id: 'L2', name: 'Sakshi Pal', phone: '00000 20012', goal: 'Zumba', note: 'Wants the women’s batch', status: 'new', date: day(-1) },
        { id: 'L3', name: 'Rahul Nigam', phone: '00000 20013', goal: 'Personal training', note: '', status: 'called', date: day(-2) },
        { id: 'L4', name: 'Divya Kohli', phone: '00000 20014', goal: 'Weight loss', note: 'Trial done, liked it', status: 'trial', date: day(-4) }
      ],
      classes: [
        { id: 'c1', name: 'Aerobics', time: '07:00', days: [1, 3, 5], cap: 15, img: 'aerobics' },
        { id: 'c2', name: 'Women’s batch', time: '10:00', days: [1, 2, 3, 4, 5, 6], cap: 20, img: 'women2' },
        { id: 'c3', name: 'Yoga', time: '17:00', days: [1, 2, 3, 4, 5, 6], cap: 18, img: 'yoga' },
        { id: 'c4', name: 'Zumba', time: '18:30', days: [2, 4, 6], cap: 20, img: 'zumba' }
      ],
      expenses: [{ id: 'E1', name: 'Equipment maintenance', amount: 4500, date: day(-9) }, { id: 'E2', name: 'Electricity', amount: 7200, date: day(-16) }],
      auto: { welcome: true, reminder: true, receipt: true, expiry: false },
      bookings: [], workouts: {}, weights: { 'SG-1001': [84.2, 83.6, 83.1, 82.7, 81.9, 81.2, 80.6].map((kg, i) => ({ date: day((i - 6) * 7), kg })) }
    };
  }

  let mem = null;
  const load = () => {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage blocked: run in memory */ }
    if (!mem || !mem.members) { mem = seed(); save(); }
    if (mem.today.date !== day()) { mem.today = { date: day(), list: [] }; save(); }
    return mem;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* in-memory only */ } };
  window.addEventListener('storage', e => { if (e.key === KEY) { mem = null; window.dispatchEvent(new Event('sg:change')); } });

  const t12 = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

  window.SG = {
    GYM, load, day, daysTo, addMonths, t12,
    update(fn) { load(); const r = fn(mem); save(); return r; },
    reset() { mem = seed(); save(); },
    uid: p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    inr: n => '₹' + Number(n).toLocaleString('en-IN'),
    date: (s, o = { day: 'numeric', month: 'short' }) => new Date(s + 'T12:00').toLocaleDateString('en-IN', o),
    esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    // A member's own price wins over the standard one.
    price: (m, t) => m?.custom?.[t] ?? window.SG.load().prices[t],
    paid: d => d.payments.filter(p => !p.status),
    pending: d => d.payments.filter(p => p.status === 'pending'),
    renew(m, term) {
      if (daysTo(m.end) < 0) { m.start = day(); m.end = day(); }
      m.end = addMonths(m.end, +term); m.term = +term;
    },
    download(name, text, type = 'text/plain') {
      const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
      a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    receipt(p) {
      const m = window.SG.load().members.find(x => x.id === p.member);
      this.download(`SG-receipt-${p.id}.txt`, ['SG FITNESS GYM', ...GYM.address, '', 'DEMO RECEIPT, not valid for tax or proof of payment', '', `Receipt   ${p.id}`, `Member    ${m ? m.name : ''} (${p.member})`, `Date      ${p.date}`, `Paid by   ${p.mode}${p.ref ? ' ' + p.ref : ''}`, `Amount    Rs ${Number(p.amount).toLocaleString('en-IN')}`].join('\r\n'));
    },
    checkIn(id) {
      return this.update(d => {
        const m = d.members.find(x => x.id === id);
        if (!m) return 'missing';
        if (daysTo(m.end) < 0) return 'expired';
        if (d.today.list.some(x => x.member === id)) return 'already';
        d.today.list.push({ member: id, hour: new Date().getHours() });
        if (!m.visits.includes(day())) m.visits.push(day());
        return 'ok';
      });
    }
  };
})();
