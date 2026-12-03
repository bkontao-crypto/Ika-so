-- TASK-019 : type réel du compte (décision du propriétaire du 03/12/2026).
-- ADDITIVE : une colonne sur ika_profiles. CLIENT par défaut ; OWNER ou AGENCY seulement après approbation de la demande « Devenir annonceur ».
-- Reprise : un compte prend le type de sa demande approuvée la plus récente (AGENCE -> AGENCY, sinon OWNER). Aucun autre compte n'est modifié ;
-- en particulier un simple libellé « Agence immobilière » dans display_role, sans demande approuvée, ne donne plus le type AGENCY.
-- Retour arrière : scripts/rollback/118_type_compte_down.sql (supprime la colonne).
alter table ika_profiles add column if not exists account_type text not null default 'CLIENT'
  check (account_type in ('CLIENT', 'OWNER', 'AGENCY'));

update ika_profiles p
   set account_type = case when a.type = 'AGENCE' then 'AGENCY' else 'OWNER' end
  from (select distinct on (user_id) user_id, type
          from ika_advertiser_applications
         where status = 'APPROVED'
         order by user_id, reviewed_at desc nulls last, created_at desc) a
 where a.user_id = p.user_id and p.account_type = 'CLIENT';
