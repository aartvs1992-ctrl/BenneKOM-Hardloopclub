import { all, fileUrl } from './db';
import { profileMap } from './profiles';
import { handle } from './messages';

// Alle foto's, nieuwste eerst, met aantal duimpjes en of dit apparaat er een gaf
export async function listPhotos(device, limit = 200) {
  let photos, likes, tags, profiles;
  try {
    [photos, likes, tags, profiles] = await Promise.all([
      all('photos'), all('photo_likes'),
      all('photo_tags').catch(() => []), // tabel bestaat nog niet (034_foto_tags.sql)
      profileMap(),
    ]);
  } catch {
    return []; // tabel bestaat nog niet (002_fotowall.sql nog niet gedraaid)
  }
  return photos
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, limit)
    .map((p) => {
      const l = likes.filter((x) => x.photo_id === p.id);
      return {
        id: p.id,
        url: fileUrl(p.path),
        name: p.name,
        caption: p.caption,
        width: p.width,
        height: p.height,
        featured: !!p.featured,
        album: p.album || '',
        video: p.video_path ? fileUrl(p.video_path) : null,
        duration: p.duration || null,
        taken_on: p.taken_on || String(p.created_at || '').slice(0, 10),
        created_at: p.created_at,
        likes: l.length,
        liked: l.some((x) => x.device_id === device),
        mine: p.device_id === device,
        // Wie staat erop? Nooit apparaat-id's naar de app: anderen herken je aan hun handle
        tags: tags.filter((t) => t.photo_id === p.id && profiles[t.device_id]).map((t) => ({
          name: profiles[t.device_id].name, avatar: profiles[t.device_id].avatar,
          me: t.device_id === device, h: t.device_id === device ? null : handle(t.device_id),
          // weghalen mag: jijzelf, wie hem koppelde, of wie de foto plaatste
          canRemove: t.device_id === device || t.tagged_by === device || p.device_id === device,
        })),
      };
    });
}
