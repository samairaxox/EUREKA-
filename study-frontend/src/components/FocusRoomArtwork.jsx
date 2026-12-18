import { useState } from 'react';
import curiosity from '../assets/focus/curiosity.webp';
import cafe from '../assets/focus/cafe.webp';
import FocusRoomScene from './FocusRoomScene';

const artwork = { curiosity, cafe };

/** Local room artwork with a lightweight fallback for missing or failed images. */
export default function FocusRoomArtwork({ room, className = '' }) {
  const [failed, setFailed] = useState(null);
  const src = artwork[room];
  return <div className={'cc-room-artwork cc-art-' + room + ' ' + className} aria-hidden="true">
    {src && failed !== room
      ? <img src={src} alt="" onError={() => setFailed(room)}/>
      : <FocusRoomScene room={room}/>}
  </div>;
}
