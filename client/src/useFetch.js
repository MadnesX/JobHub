import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from './api.js';

/** GET cu stări de încărcare și eroare; anulează cererile depășite. */
export function useFetch(url) {
  const [state, setState] = useState({ url: null, data: null, error: '' });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    api.get(url, { signal: controller.signal })
      .then(({ data }) => setState({ url, data, error: '' }))
      .catch((error) => {
        if (!controller.signal.aborted) setState({ url, data: null, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [url, version]);

  // cât timp adresa s-a schimbat, nu afișăm datele vechi
  const current = state.url === url;
  return { data: current ? state.data : null, error: current ? state.error : '', loading: !current, reload };
}
