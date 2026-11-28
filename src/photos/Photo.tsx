import { photoFor } from './photos';

/** A fish or bait photo, or a dark placeholder with the name when there's no licensed photo. */
export function Photo({ subject, name, size }: { subject: string; name: string; size: 'card' | 'thumb' | 'hero' }) {
  const p = photoFor(subject);
  if (!p) return <div className={`photo photo-${size} photo-ph`}><span>{name}</span></div>;
  return <img className={`photo photo-${size}`} src={p.src} alt={name} loading="lazy" decoding="async" />;
}
