// Content types and the text each one encodes.

export const TYPES = [
  { id: 'url', label: 'URL' },
  { id: 'text', label: 'Text' },
  { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Phone' },
  { id: 'sms', label: 'SMS' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'vcard', label: 'Contact' },
  { id: 'location', label: 'Location' },
  { id: 'event', label: 'Event' },
];

export const FORMS = {
  url: [{ k: 'url', label: 'Your URL', type: 'url', ph: 'https://qrco.co.za' }],
  text: [{ k: 'text', label: 'Your text', type: 'textarea', ph: 'Anything you like' }],
  email: [
    { k: 'to', label: 'Email address', type: 'email', ph: 'hello@qrco.co.za' },
    { k: 'subject', label: 'Subject' },
    { k: 'body', label: 'Message', type: 'textarea' },
  ],
  phone: [{ k: 'number', label: 'Phone number', type: 'tel', ph: '+27 82 123 4567' }],
  sms: [
    { k: 'number', label: 'Phone number', type: 'tel', ph: '+27 82 123 4567' },
    { k: 'message', label: 'Message', type: 'textarea' },
  ],
  whatsapp: [
    { k: 'number', label: 'WhatsApp number', type: 'tel', ph: '082 123 4567', hint: 'Numbers starting with 0 are treated as South African (+27).' },
    { k: 'message', label: 'Pre-filled message (optional)', type: 'textarea' },
  ],
  wifi: [
    { k: 'ssid', label: 'Network name', half: true },
    { k: 'password', label: 'Password', half: true },
    { k: 'security', label: 'Security', type: 'select', half: true, options: [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP'], ['nopass', 'No password']] },
    { k: 'hidden', label: 'Hidden network', type: 'checkbox', half: true },
  ],
  vcard: [
    { k: 'first', label: 'First name', half: true },
    { k: 'last', label: 'Last name', half: true },
    { k: 'mobile', label: 'Mobile', type: 'tel', half: true },
    { k: 'work', label: 'Work phone', type: 'tel', half: true },
    { k: 'email', label: 'Email', type: 'email', half: true },
    { k: 'website', label: 'Website', type: 'url', half: true },
    { k: 'org', label: 'Company', half: true },
    { k: 'title', label: 'Job title', half: true },
    { k: 'street', label: 'Street' },
    { k: 'city', label: 'City', half: true },
    { k: 'zip', label: 'Postal code', half: true },
    { k: 'country', label: 'Country' },
  ],
  location: [{ k: 'query', label: 'Address or coordinates', ph: 'Bree Street, Cape Town  or  -33.9189, 18.4233' }],
  event: [
    { k: 'title', label: 'Event name' },
    { k: 'location', label: 'Where' },
    { k: 'start', label: 'Starts', type: 'datetime-local', half: true },
    { k: 'end', label: 'Ends', type: 'datetime-local', half: true },
    { k: 'notes', label: 'Details', type: 'textarea' },
  ],
};

const enc = encodeURIComponent;
const tel = (s) => (s || '').replace(/[^\d+]/g, '');
const wifiEsc = (s) => s.replace(/([\\;,:"])/g, '\\$1');
const icsEsc = (s) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

function waNumber(s) {
  let d = (s || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '27' + d.slice(1);
  return d;
}

const pad = (v) => String(v).padStart(2, '0');
const icsDate = (dt) =>
  `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;

export function payload(type, all) {
  const d = all[type] || {};
  const v = (k) => (d[k] || '').trim();
  switch (type) {
    case 'url': {
      let u = v('url');
      if (!u) return '';
      if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
      return u;
    }
    case 'text':
      return d.text || '';
    case 'email': {
      if (!v('to')) return '';
      const q = [];
      if (v('subject')) q.push('subject=' + enc(v('subject')));
      if (v('body')) q.push('body=' + enc(d.body));
      return 'mailto:' + v('to') + (q.length ? '?' + q.join('&') : '');
    }
    case 'phone':
      return tel(d.number) ? 'tel:' + tel(d.number) : '';
    case 'sms':
      return tel(d.number) ? `SMSTO:${tel(d.number)}:${d.message || ''}` : '';
    case 'whatsapp': {
      const n = waNumber(d.number);
      return n ? `https://wa.me/${n}` + (v('message') ? '?text=' + enc(d.message) : '') : '';
    }
    case 'wifi': {
      if (!v('ssid')) return '';
      const sec = d.security || 'WPA';
      return `WIFI:T:${sec};S:${wifiEsc(d.ssid)};` + (sec !== 'nopass' ? `P:${wifiEsc(d.password || '')};` : '') + (d.hidden ? 'H:true;' : '') + ';';
    }
    case 'vcard': {
      if (!v('first') && !v('last') && !v('org') && !tel(d.mobile) && !v('email')) return '';
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${v('last')};${v('first')};;;`, `FN:${[v('first'), v('last')].filter(Boolean).join(' ') || v('org')}`];
      if (v('org')) lines.push('ORG:' + v('org'));
      if (v('title')) lines.push('TITLE:' + v('title'));
      if (tel(d.mobile)) lines.push('TEL;TYPE=CELL:' + tel(d.mobile));
      if (tel(d.work)) lines.push('TEL;TYPE=WORK,VOICE:' + tel(d.work));
      if (v('email')) lines.push('EMAIL:' + v('email'));
      if (v('website')) lines.push('URL:' + v('website'));
      if (v('street') || v('city') || v('zip') || v('country')) lines.push(`ADR;TYPE=WORK:;;${v('street')};${v('city')};;${v('zip')};${v('country')}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
    case 'location': {
      const q = v('query');
      if (!q) return '';
      const m = q.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
      return 'https://maps.google.com/?q=' + (m ? `${m[1]},${m[2]}` : enc(q));
    }
    case 'event': {
      if (!v('title') || !d.start) return '';
      const start = new Date(d.start);
      if (isNaN(start)) return '';
      let end = d.end ? new Date(d.end) : null;
      if (!end || isNaN(end) || end <= start) end = new Date(start.getTime() + 3600000);
      const lines = ['BEGIN:VEVENT', 'SUMMARY:' + icsEsc(v('title')), 'DTSTART:' + icsDate(start), 'DTEND:' + icsDate(end)];
      if (v('location')) lines.push('LOCATION:' + icsEsc(v('location')));
      if (v('notes')) lines.push('DESCRIPTION:' + icsEsc(d.notes.trim()));
      lines.push('END:VEVENT');
      return lines.join('\n');
    }
    default:
      return '';
  }
}
