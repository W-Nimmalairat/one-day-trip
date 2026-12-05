'use client';
import { safeUrl } from '../lib/api';
export default function PlaceCard({ place, onOpen, action }) {
  const image = safeUrl(place.images?.[0]?.imageUrl);
  return <article className="place-card">{image ? <img src={image} alt={place.images[0].altText || place.nameTh} loading="lazy"/> : <div className="image-placeholder">◈</div>}<div className="place-body"><p className="eyebrow">{place.province?.nameTh} · {place.category?.nameTh}</p><h3>{place.nameTh}</h3><p className="clamp">{place.description || 'รอเพิ่มเติมรายละเอียด'}</p><div className="row"><button className="secondary" onClick={() => onOpen(place)}>ดูรายละเอียด</button>{action}</div></div></article>;
}
