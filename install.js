'use strict';
const statusLine = document.querySelector('#status');
const prepare = document.querySelector('#prepare');
const save = document.querySelector('#save');
const invitation = location.hash.slice(1);
if (!/^[A-Za-z0-9_-]{43}$/.test(invitation)) {
  prepare.hidden = true;
  statusLine.textContent = 'Άνοιξε τον πλήρη σύνδεσμο πρόσκλησης που σου έστειλαν.';
}
prepare.addEventListener('click', async () => {
  prepare.disabled = true;
  statusLine.textContent = 'Προετοιμασία του APK…';
  try {
    const manifestResponse = await fetch('latest.json', {cache: 'no-store'});
    if (!manifestResponse.ok) throw Error();
    const meta = await manifestResponse.json();
    if (!Number.isSafeInteger(meta.versionCode) || meta.versionCode < 1) throw Error();
    const response = await fetch('Kompania-' + meta.versionCode + '.bin');
    if (!response.ok) throw Error();
    const encrypted = new Uint8Array(await response.arrayBuffer());
    if (encrypted.length !== meta.size || encrypted.length < 29) throw Error();
    const raw = Uint8Array.from(atob(invitation.replace(/-/g,'+').replace(/_/g,'/')), x => x.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
    const apk = await crypto.subtle.decrypt({name:'AES-GCM',iv:encrypted.slice(0,12)},key,encrypted.slice(12));
    save.href = URL.createObjectURL(new Blob([apk],{type:'application/vnd.android.package-archive'}));
    save.download = 'Synolo-' + meta.versionCode + '.apk';
    statusLine.textContent = 'Έκδοση ' + meta.version + ' · Άνοιξε το APK στο κινητό σου για εγκατάσταση.';
    prepare.hidden = true;
    save.hidden = false;
  } catch {
    statusLine.textContent = 'Η λήψη απέτυχε. Έλεγξε τη σύνδεση και άνοιξε ξανά την πλήρη πρόσκληση.';
    prepare.disabled = false;
  }
});