/** Un seul accès pour les quatre buckets de fichiers ET celui des médias de campagne. */
import { createSupabaseMediaStorageFromEnv } from "./supabase-media-storage.js";

export const CAMPAIGN_BUCKET = "campaign-media"; // nom logique dans les clés ; le bucket réel vient de SUPABASE_CAMPAIGN_MEDIA_BUCKET

const campaignRef = (objectKey) => {
  const [, ownerId, campaignId] = objectKey.split("/");
  return { ownerId, campaignId, objectKey };
};

export function withCampaignMedia(fileStorage, mediaStorage) {
  if (!fileStorage) return null;
  const media = () => {
    if (!mediaStorage) throw new Error("Stockage des médias de campagne non configuré.");
    return mediaStorage;
  };
  return {
    upload: (input) => fileStorage.upload(input),
    download: async (ref) => (ref.bucket === CAMPAIGN_BUCKET ? media().download(campaignRef(ref.objectKey)) : fileStorage.download(ref)),
    remove: async (ref) => (ref.bucket === CAMPAIGN_BUCKET ? media().remove(campaignRef(ref.objectKey)) : fileStorage.remove(ref)),
  };
}

export const campaignMediaFromEnv = () => createSupabaseMediaStorageFromEnv();

/** Médias de campagne cités par une campagne ou son historique de modération. */
export const CAMPAIGN_KEYS_SQL = `
  select distinct 'supabase:campaign-media/campaigns/' || m[1] || '/' || m[2] || '/' || m[3] as storage_key,
         case lower(split_part(m[3], '.', 2)) when 'jpg' then 'image/jpeg' when 'png' then 'image/png' when 'webp' then 'image/webp'
              when 'mp4' then 'video/mp4' else 'video/webm' end as mime_type
    from (select image_url as t from ika_campaigns union all select details::text from ika_campaign_moderation_events) s,
         lateral regexp_matches(s.t, '/api/campaign-media/([A-Za-z0-9_-]+)/([A-Za-z0-9_-]+)/([0-9a-fA-F-]{36}\\.[a-z0-9]{3,4})', 'g') m
   order by 1`;
