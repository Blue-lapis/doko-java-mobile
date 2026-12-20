import { useEffect, useState } from 'react';

/**
 * iOS Safari でソフトウェアキーボードが表示されているときの下端からの高さ(px)。
 * visualViewport を使い、キーボード直上に記号バーを固定するために使う。
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const h = window.innerHeight - vv.height - vv.offsetTop;
      setInset(h > 80 ? Math.round(h) : 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}
