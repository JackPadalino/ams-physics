// Sets the browser tab's title.
import { useEffect } from 'react';

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} · AMS Physics` : 'AMS Physics'; }, [title]);
}
