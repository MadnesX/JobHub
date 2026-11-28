import { useState } from 'react';
import { api, errorMessage } from '../api.js';
import { useFetch } from '../useFetch.js';

const MAX_BYTES = 1024 * 1024;

export default function PhotoUpload({ name }) {
  const { data, loading, reload } = useFetch('/candidate/photo');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(request) {
    setError('');
    setBusy(true);
    try {
      await request();
      reload();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  function choose(event) {
    const file = event.target.files[0];
    event.target.value = ''; // permite alegerea aceluiași fișier din nou
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) return setError('Alegeți o poză JPG sau PNG.');
    if (file.size > MAX_BYTES) return setError('Poza depășește limita de 1 MB.');
    const body = new FormData();
    body.append('photo', file);
    return run(() => api.put('/candidate/photo', body));
  }
  return (
    <section className="card narrow photo">
      {data?.photo ? (
        <img src={data.photo} alt="Poza de profil" />
      ) : (
        <span className="avatar" aria-hidden="true">{name[0]}</span>
      )}
      <div>
        <label htmlFor="photo">Poza de profil (JPG sau PNG, maximum 1 MB)</label>
        <input id="photo" type="file" accept="image/jpeg,image/png" disabled={busy || loading} onChange={choose} />
        {error && <p className="field-error" role="alert">{error}</p>}
        {data?.photo && (
          <button type="button" className="danger" disabled={busy} onClick={() => run(() => api.delete('/candidate/photo'))}>
            Șterge poza
          </button>
        )}
      </div>
    </section>
  );
}