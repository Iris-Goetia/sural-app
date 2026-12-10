import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptStudySnapshot, decryptStudySnapshot } from '../src/backup-crypto.js';

test('encrypted backup can be restored with the same passphrase', async () => {
  const snapshot = { app:'Sural', state:{ materials:[{id:'m1', text:'Монгол лекц'}], cards:[] } };
  const encrypted = await encryptStudySnapshot(snapshot, 'a-long-backup-passphrase');
  assert.equal(JSON.stringify(encrypted).includes('Монгол лекц'), false);
  assert.deepEqual(await decryptStudySnapshot(encrypted, 'a-long-backup-passphrase'), snapshot);
});

test('encrypted backup rejects a wrong passphrase', async () => {
  const encrypted = await encryptStudySnapshot({ state:{ tasks:[] } }, 'correct-backup-passphrase');
  await assert.rejects(() => decryptStudySnapshot(encrypted, 'incorrect-backup-passphrase'), /Нууц үг буруу/);
});

test('encryption requires a strong backup passphrase', async () => {
  await assert.rejects(() => encryptStudySnapshot({}, 'short'), /дор хаяж 12/);
});
