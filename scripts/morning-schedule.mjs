// The studio's morning script: today's classes, read with an API key that can only read the schedule.
//   STUDIO_KEY=ulak_... node scripts/morning-schedule.mjs
const API = process.env.VITE_API_URL ?? 'https://100fb3.ulabase.app';
const day = process.env.DAY ?? new Date().toLocaleDateString('en-US', { weekday: 'long' });

const res = await fetch(`${API}/classes`, { headers: { Authorization: `Bearer ${process.env.STUDIO_KEY}` } });
if (!res.ok) throw new Error(`The schedule could not be read: ${res.status}`);
const today = (await res.json()).filter(c => c.weekday === day);

console.log(`Good morning! Today, ${day}, at the studio:`);
for (const c of today) console.log(`  ${c.time}  ${c.title}, with ${c.teacher}`);
console.log(`For the teachers: ${[...new Set(today.map(c => c.teacher))].join(", ")}.`);
