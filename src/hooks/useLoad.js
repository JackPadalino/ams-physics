// Loads something from the database for a component. `key` says what it is: when the key changes, it loads again.
// Returns { data, failed, reload }. reload() keeps showing the old data while it works, and gives true if it went well.
import { useEffect, useRef, useState } from 'react';

export function useLoad(load, key = '') {
  const [state, setState] = useState({ key });
  const turn = useRef(0);                 // only the newest answer counts

  async function reload() {
    const mine = ++turn.current;
    try {
      const data = await load();
      if (mine === turn.current) setState({ key, data });
      return true;
    } catch (err) {
      console.warn(err);
      if (mine === turn.current) setState((now) => now.key === key && now.data !== undefined ? now : { key, failed: true });
      return false;
    }
  }
  useEffect(() => {
    reload();
    return () => { turn.current++; };
  }, [key]);

  const { data, failed } = state.key === key ? state : {};
  return { data, failed, reload };
}
