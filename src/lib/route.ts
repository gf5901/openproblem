import { useEffect, useState } from 'react'

// Hash routes (GitHub Pages has no server rewrites): #/  #/new  #/p/<id>
export function useRoute(): string {
  const [hash, setHash] = useState(location.hash.slice(1) || '/')
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1) || '/')
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}
